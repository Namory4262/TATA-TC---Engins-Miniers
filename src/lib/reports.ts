import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  ETAT_ENGIN_LABELS,
  STATUT_ALERTE_LABELS,
  STATUT_MAINTENANCE_LABELS,
  TYPE_ENGIN_LABELS,
  TYPE_MAINTENANCE_LABELS,
  TYPE_SAISIE_LABELS,
  type AlertePanne,
  type Engin,
  type Maintenance,
  type Profil,
  type SaisieQuotidienne,
} from '../types/domain';
import { computeMaintenanceStatus } from './db';

export type ReportType =
  | 'journalier'
  | 'pannes'
  | 'reparations'
  | 'maintenances'
  | 'immobilises'
  | 'disponibilite';

export const REPORT_LABELS: Record<ReportType, string> = {
  journalier: 'Rapport journalier',
  pannes: 'Pannes',
  reparations: 'Réparations',
  maintenances: 'Maintenances',
  immobilises: 'Engins immobilisés',
  disponibilite: 'Disponibilité du parc',
};

export interface ReportTableData {
  title: string;
  subtitle: string;
  columns: string[];
  rows: (string | number)[][];
}

function fmtDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildReportData(params: {
  type: ReportType;
  engins: Engin[];
  saisies: SaisieQuotidienne[];
  maintenances: Maintenance[];
  alertes: AlertePanne[];
  profils: Profil[];
  enginIdFilter?: string;
  dateFrom?: string;
  dateTo?: string;
}): ReportTableData {
  const { type, engins, saisies, maintenances, alertes, profils, enginIdFilter, dateFrom, dateTo } = params;
  const enginMap = new Map(engins.map((e) => [e.id, e]));
  const profilMap = new Map(profils.map((p) => [p.id, p.nomComplet]));

  const inRange = (iso: string) => {
    const day = iso.slice(0, 10);
    if (dateFrom && day < dateFrom) return false;
    if (dateTo && day > dateTo) return false;
    return true;
  };
  const matchEngin = (id: string) => !enginIdFilter || enginIdFilter === 'tous' || id === enginIdFilter;

  const periodText = `${dateFrom || 'Début'} au ${dateTo || "Aujourd'hui"}`;

  if (type === 'journalier') {
    const filtered = saisies.filter((s) => matchEngin(s.enginId) && inRange(s.dateHeure));
    return {
      title: 'TATA TC — Rapport journalier des saisies',
      subtitle: `Période : ${periodText} · ${filtered.length} entrée(s)`,
      columns: ['Date / Heure', 'Engin', 'Type', 'Index (h)', 'État constaté', 'Agent', 'Problème / Observation'],
      rows: filtered.map((s) => [
        fmtDate(s.dateHeure),
        enginMap.get(s.enginId)?.numero ?? '—',
        TYPE_SAISIE_LABELS[s.type],
        s.indexHoraire.toFixed(1),
        ETAT_ENGIN_LABELS[s.etatConstate],
        profilMap.get(s.agentId) ?? '—',
        [s.probleme, s.observation].filter(Boolean).join(' — ') || '—',
      ]),
    };
  }

  if (type === 'pannes') {
    const filtered = alertes.filter((a) => matchEngin(a.enginId) && inRange(a.ouverteLe));
    return {
      title: 'TATA TC — Rapport des pannes',
      subtitle: `Période : ${periodText} · ${filtered.length} panne(s)`,
      columns: ['Ouverture', 'Engin', 'Titre', 'Gravité', 'Immobilisé', 'Statut', 'Durée arrêt (h)', 'Mécanicien'],
      rows: filtered.map((a) => [
        fmtDate(a.ouverteLe),
        enginMap.get(a.enginId)?.numero ?? '—',
        a.titre,
        a.gravite,
        a.immobilise ? 'Oui' : 'Non',
        STATUT_ALERTE_LABELS[a.statut],
        a.tempsArretHeures ?? '—',
        a.prisEnChargePar ? (profilMap.get(a.prisEnChargePar) ?? '—') : 'Non assigné',
      ]),
    };
  }

  if (type === 'reparations') {
    const filtered = saisies.filter(
      (s) => s.type === 'reparation' && matchEngin(s.enginId) && inRange(s.dateHeure)
    );
    return {
      title: 'TATA TC — Rapport des réparations',
      subtitle: `Période : ${periodText} · ${filtered.length} réparation(s)`,
      columns: ['Date / Heure', 'Engin', 'Index (h)', 'Travaux / Problème', 'État après', 'Mécanicien', 'Observation'],
      rows: filtered.map((s) => [
        fmtDate(s.dateHeure),
        enginMap.get(s.enginId)?.numero ?? '—',
        s.indexHoraire.toFixed(1),
        s.probleme ?? '—',
        ETAT_ENGIN_LABELS[s.etatConstate],
        profilMap.get(s.agentId) ?? '—',
        s.observation ?? '—',
      ]),
    };
  }

  if (type === 'maintenances') {
    const filtered = maintenances.filter((m) => matchEngin(m.enginId) && inRange(m.dateIntervention));
    return {
      title: 'TATA TC — Rapport des maintenances',
      subtitle: `Période : ${periodText} · ${filtered.length} intervention(s)`,
      columns: ['Date', 'Engin', 'Type', 'Index (h)', 'Travaux', 'Échéance date', 'Échéance index', 'Statut'],
      rows: filtered.map((m) => {
        const eng = enginMap.get(m.enginId);
        const st = computeMaintenanceStatus(m, eng);
        return [
          fmtDate(m.dateIntervention),
          eng?.numero ?? '—',
          TYPE_MAINTENANCE_LABELS[m.type],
          m.indexHoraire.toFixed(1),
          m.travaux,
          m.prochaineEcheanceDate ?? '—',
          m.prochaineEcheanceIndex !== undefined ? `${m.prochaineEcheanceIndex} h` : '—',
          STATUT_MAINTENANCE_LABELS[st],
        ];
      }),
    };
  }

  if (type === 'immobilises') {
    const filtered = engins.filter((e) => e.etat !== 'en_marche' && matchEngin(e.id));
    return {
      title: 'TATA TC — Engins immobilisés',
      subtitle: `Extrait au ${new Date().toLocaleDateString('fr-FR')} · ${filtered.length} engin(s) indisponible(s)`,
      columns: ['Numéro', 'Type', 'Marque / Modèle', 'Affectation', 'État', 'Index (h)', 'Responsable'],
      rows: filtered.map((e) => [
        e.numero,
        TYPE_ENGIN_LABELS[e.type],
        `${e.marque} ${e.modele}`,
        e.affectation,
        ETAT_ENGIN_LABELS[e.etat],
        e.indexHoraireActuel.toFixed(1),
        e.responsableId ? (profilMap.get(e.responsableId) ?? '—') : '—',
      ]),
    };
  }

  // Disponibilité
  const filtered = engins.filter((e) => matchEngin(e.id));
  return {
    title: 'TATA TC — Rapport de disponibilité du parc',
    subtitle: `Extrait au ${new Date().toLocaleDateString('fr-FR')} · ${filtered.length} engin(s)`,
    columns: ['Numéro', 'Type', 'Affectation', 'État actuel', 'Index (h)', 'Pannes ouvertes', 'Disponibilité (%)'],
    rows: filtered.map((e) => {
      const openCount = alertes.filter((a) => a.enginId === e.id && a.statut !== 'resolue').length;
      const downtime = alertes
        .filter((a) => a.enginId === e.id && a.tempsArretHeures)
        .reduce((acc, a) => acc + (a.tempsArretHeures ?? 0), 0);
      const dispo = e.etat === 'en_marche' ? Math.max(82, 100 - Math.round(downtime * 0.4)) : e.etat === 'en_maintenance' ? 45 : 15;
      return [
        e.numero,
        TYPE_ENGIN_LABELS[e.type],
        e.affectation,
        ETAT_ENGIN_LABELS[e.etat],
        e.indexHoraireActuel.toFixed(1),
        openCount,
        `${dispo} %`,
      ];
    }),
  };
}

export function exportReportPDF(report: ReportTableData, fileName: string): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, 297, 20, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text(report.title, 14, 12.5);

  doc.setTextColor(75, 85, 99);
  doc.setFontSize(9.5);
  doc.text(report.subtitle, 14, 28);

  autoTable(doc, {
    startY: 33,
    head: [report.columns],
    body: report.rows.length > 0 ? report.rows : [['Aucune donnée sur la période sélectionnée']],
    styles: { fontSize: 8.5, cellPadding: 3, textColor: [17, 24, 39] },
    headStyles: { fillColor: [180, 83, 9], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [244, 246, 248] },
  });

  doc.save(`${fileName}.pdf`);
}

export function exportReportExcel(report: ReportTableData, fileName: string): void {
  const aoa = [
    [report.title],
    [report.subtitle],
    [],
    report.columns,
    ...(report.rows.length > 0 ? report.rows : [['Aucune donnée sur la période sélectionnée']]),
  ];
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Rapport');
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}
