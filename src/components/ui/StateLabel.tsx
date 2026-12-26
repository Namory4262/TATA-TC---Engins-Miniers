import { AlertOctagon, CheckCircle2, Clock, Wrench } from 'lucide-react';
import {
  ETAT_ENGIN_LABELS,
  STATUT_ALERTE_LABELS,
  STATUT_MAINTENANCE_LABELS,
  type EtatEngin,
  type StatutAlerte,
  type StatutMaintenanceCalcule,
} from '../../types/domain';

export function EnginEtatText({ etat }: { etat: EtatEngin }) {
  if (etat === 'en_marche') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        {ETAT_ENGIN_LABELS[etat]}
      </span>
    );
  }
  if (etat === 'en_maintenance') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] whitespace-nowrap shrink-0">
        <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
        {ETAT_ENGIN_LABELS[etat]}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] whitespace-nowrap shrink-0">
      <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
      {ETAT_ENGIN_LABELS[etat]}
    </span>
  );
}

export function MaintenanceStatutText({ statut }: { statut: StatutMaintenanceCalcule }) {
  if (statut === 'en_retard') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] whitespace-nowrap shrink-0">
        <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
        {STATUT_MAINTENANCE_LABELS[statut]}
      </span>
    );
  }
  if (statut === 'a_venir' || statut === 'en_cours') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] whitespace-nowrap shrink-0">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        {STATUT_MAINTENANCE_LABELS[statut]}
      </span>
    );
  }
  if (statut === 'terminee') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        {STATUT_MAINTENANCE_LABELS[statut]}
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-[#4B5563] whitespace-nowrap shrink-0">
      {STATUT_MAINTENANCE_LABELS[statut]}
    </span>
  );
}

export function AlerteStatutText({ statut }: { statut: StatutAlerte }) {
  if (statut === 'ouverte') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] whitespace-nowrap shrink-0">
        <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
        {STATUT_ALERTE_LABELS[statut]}
      </span>
    );
  }
  if (statut === 'en_cours') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] whitespace-nowrap shrink-0">
        <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
        {STATUT_ALERTE_LABELS[statut]}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] whitespace-nowrap shrink-0">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      {STATUT_ALERTE_LABELS[statut]}
    </span>
  );
}

export function formatDateFr(iso?: string, withTime = true): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(
    'fr-FR',
    withTime
      ? { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { day: '2-digit', month: '2-digit', year: 'numeric' }
  );
}
