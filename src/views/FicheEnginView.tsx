import { QRCodeSVG } from 'qrcode.react';
import { AlertTriangle, ArrowLeft, ClipboardPlus, Printer, Wrench } from 'lucide-react';
import {
  ETAT_ENGIN_LABELS,
  TYPE_ENGIN_LABELS,
  TYPE_MAINTENANCE_LABELS,
  TYPE_SAISIE_LABELS,
  type Engin,
  type HistoriqueEtat,
  type Maintenance,
  type Profil,
  type SaisieQuotidienne,
} from '../types/domain';
import { computeMaintenanceStatus } from '../lib/db';
import { EnginPhoto } from '../components/ui/EnginPhoto';
import { EnginEtatText, formatDateFr, MaintenanceStatutText } from '../components/ui/StateLabel';

interface FicheEnginViewProps {
  engin: Engin;
  profils: Profil[];
  saisies: SaisieQuotidienne[];
  maintenances: Maintenance[];
  historiqueEtats: HistoriqueEtat[];
  onBack: () => void;
  onQuickSaisie: (enginId: string, type: 'controle' | 'panne') => void;
  onNewMaintenance: (enginId: string) => void;
  onShowQr: (engin: Engin) => void;
}

export function FicheEnginView({
  engin,
  profils,
  saisies,
  maintenances,
  historiqueEtats,
  onBack,
  onQuickSaisie,
  onNewMaintenance,
  onShowQr,
}: FicheEnginViewProps) {
  const profilMap = new Map(profils.map((p) => [p.id, p.nomComplet]));
  const scanUrl = `${window.location.origin}/scan/${engin.qrToken}`;

  const enginSaisies = saisies.filter((s) => s.enginId === engin.id);
  const enginMaint = maintenances.filter((m) => m.enginId === engin.id);
  const enginEtats = historiqueEtats.filter((h) => h.enginId === engin.id);

  type TimelineEvent = {
    id: string;
    date: string;
    kind: 'saisie' | 'maintenance' | 'etat';
    title: string;
    meta: string;
    detail?: string;
    photoUrl?: string;
    statutNode?: React.ReactNode;
  };

  const timeline: TimelineEvent[] = [
    ...enginSaisies.map((s) => ({
      id: `s-${s.id}`,
      date: s.dateHeure,
      kind: 'saisie' as const,
      title: `${TYPE_SAISIE_LABELS[s.type]}${s.probleme ? ` — ${s.probleme}` : ''}`,
      meta: `${formatDateFr(s.dateHeure)} · ${s.indexHoraire.toFixed(1)} h · ${profilMap.get(s.agentId) ?? 'Agent'}${s.syncStatut === 'en_attente' ? ' · En attente de sync' : ''}`,
      detail: s.observation,
      photoUrl: s.photoUrl,
      statutNode: <EnginEtatText etat={s.etatConstate} />,
    })),
    ...enginMaint.map((m) => ({
      id: `m-${m.id}`,
      date: m.dateIntervention,
      kind: 'maintenance' as const,
      title: `Maintenance ${TYPE_MAINTENANCE_LABELS[m.type].toLowerCase()} — ${m.travaux}`,
      meta: `${formatDateFr(m.dateIntervention)} · ${m.indexHoraire.toFixed(1)} h · ${profilMap.get(m.responsableId) ?? 'Atelier'}`,
      detail: m.piecesUtilisees ? `Pièces : ${m.piecesUtilisees}` : m.observation,
      photoUrl: m.photoUrl,
      statutNode: <MaintenanceStatutText statut={computeMaintenanceStatus(m, engin)} />,
    })),
    ...enginEtats.map((h) => ({
      id: `h-${h.id}`,
      date: h.creeLe,
      kind: 'etat' as const,
      title: `Changement d'état : ${h.ancienEtat ? `${ETAT_ENGIN_LABELS[h.ancienEtat]} → ` : ''}${ETAT_ENGIN_LABELS[h.nouvelEtat]}`,
      meta: `${formatDateFr(h.creeLe)}${h.indexHoraire ? ` · ${h.indexHoraire.toFixed(1)} h` : ''}${h.auteurId ? ` · ${profilMap.get(h.auteurId) ?? ''}` : ''}`,
      detail: h.motif,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D8DEE6] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour aux engins
        </button>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onQuickSaisie(engin.id, 'controle')}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#111827] px-4 text-sm font-semibold text-white hover:bg-[#1F2937]"
          >
            <ClipboardPlus className="h-4 w-4" aria-hidden="true" />
            Nouvelle saisie
          </button>
          <button
            type="button"
            onClick={() => onQuickSaisie(engin.id, 'panne')}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#B91C1C] px-4 text-sm font-semibold text-white hover:bg-[#991B1B]"
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            Déclarer une panne
          </button>
          <button
            type="button"
            onClick={() => onNewMaintenance(engin.id)}
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#D8DEE6] bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-[#F9FAFB]"
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            Maintenance
          </button>
        </div>
      </div>

      {/* En-tête fiche + QR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2 overflow-hidden rounded-2xl border border-[#D8DEE6] bg-white flex flex-col md:flex-row">
          <EnginPhoto
            src={engin.photoUrl}
            alt={`${engin.numero} ${engin.marque} ${engin.modele}`}
            type={engin.type}
            numero={engin.numero}
            className="aspect-[4/3] md:aspect-auto md:w-72 shrink-0"
          />
          <div className="flex-1 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-2xl font-bold text-[#111827] tabular-nums">{engin.numero}</span>
              <EnginEtatText etat={engin.etat} />
            </div>
            <p className="mt-1 text-base font-medium text-[#374151]">
              {TYPE_ENGIN_LABELS[engin.type]} · {engin.marque} {engin.modele}
            </p>

            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div>
                <dt className="text-[#6B7280]">Index horaire actuel</dt>
                <dd className="font-mono text-sm font-bold text-[#111827] tabular-nums">
                  {engin.indexHoraireActuel.toFixed(1)} h
                </dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Immatriculation</dt>
                <dd className="font-mono font-semibold text-[#111827]">{engin.immatriculation || '—'}</dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">N° de châssis</dt>
                <dd className="font-mono font-semibold text-[#111827] break-all">{engin.numeroChassis || '—'}</dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Mise en service</dt>
                <dd className="font-semibold text-[#111827] tabular-nums">
                  {engin.dateMiseEnService ? formatDateFr(engin.dateMiseEnService, false) : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Affectation</dt>
                <dd className="font-semibold text-[#111827]">{engin.affectation}</dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Responsable</dt>
                <dd className="font-semibold text-[#111827]">
                  {engin.responsableId ? (profilMap.get(engin.responsableId) ?? '—') : '—'}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Carte QR unique */}
        <div className="rounded-2xl border border-[#D8DEE6] bg-white p-5 flex flex-col items-center justify-between text-center">
          <div>
            <h3 className="text-sm font-bold text-[#111827]">QR code unique</h3>
            <p className="text-xs text-[#4B5563]">À fixer sur la cabine ou le châssis</p>
          </div>
          <div className="my-4 rounded-xl border border-[#E5E7EB] p-3 bg-white">
            <QRCodeSVG value={scanUrl} size={132} level="H" />
          </div>
          <button
            type="button"
            onClick={() => onShowQr(engin)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#B45309] px-4 text-xs font-semibold text-white hover:bg-[#92400E]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Imprimer l'étiquette
          </button>
        </div>
      </div>

      {/* Historique chronologique permanent */}
      <section className="rounded-2xl border border-[#D8DEE6] bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E5E7EB]">
          <div>
            <h3 className="text-base font-bold text-[#111827]">Historique complet de l'engin</h3>
            <p className="text-xs text-[#4B5563]">
              Conservation permanente — aucune suppression automatique ({timeline.length} événement(s))
            </p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-[#E5E7EB]">
          {timeline.map((ev) => (
            <div key={ev.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                  <span className="font-semibold text-[#111827]">
                    {ev.kind === 'saisie' ? 'Saisie' : ev.kind === 'maintenance' ? 'Maintenance' : 'État'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{ev.meta}</span>
                </div>
                <div className="mt-1 text-sm font-semibold text-[#111827]">{ev.title}</div>
                {ev.detail && <p className="mt-1 text-xs text-[#374151] leading-relaxed">{ev.detail}</p>}
                {ev.photoUrl && (
                  <img
                    src={ev.photoUrl}
                    alt={`Photo jointe — ${ev.title}`}
                    referrerPolicy="no-referrer"
                    className="mt-2 h-28 w-40 rounded-lg border border-[#D8DEE6] object-cover"
                  />
                )}
              </div>
              {ev.statutNode && <div className="shrink-0">{ev.statutNode}</div>}
            </div>
          ))}
          {timeline.length === 0 && (
            <p className="py-8 text-center text-sm text-[#4B5563]">Aucun événement enregistré pour cet engin.</p>
          )}
        </div>
      </section>
    </div>
  );
}
