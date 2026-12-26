import { useMemo, useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import {
  STATUT_MAINTENANCE_LABELS,
  TYPE_MAINTENANCE_LABELS,
  type Engin,
  type Maintenance,
  type Profil,
  type StatutMaintenanceCalcule,
} from '../types/domain';
import { computeMaintenanceStatus } from '../lib/db';
import { formatDateFr, MaintenanceStatutText } from '../components/ui/StateLabel';

interface MaintenancesViewProps {
  currentUser: Profil;
  engins: Engin[];
  maintenances: Maintenance[];
  profils: Profil[];
  onNewMaintenance: () => void;
  onCompleteMaintenance: (maintenance: Maintenance) => Promise<void>;
  onOpenEngin: (enginId: string) => void;
}

export function MaintenancesView({
  currentUser,
  engins,
  maintenances,
  profils,
  onNewMaintenance,
  onCompleteMaintenance,
  onOpenEngin,
}: MaintenancesViewProps) {
  const [filter, setFilter] = useState<'toutes' | StatutMaintenanceCalcule>('toutes');
  const enginMap = useMemo(() => new Map(engins.map((e) => [e.id, e])), [engins]);
  const profilMap = useMemo(() => new Map(profils.map((p) => [p.id, p.nomComplet])), [profils]);

  const enriched = useMemo(
    () =>
      maintenances.map((m) => {
        const engin = enginMap.get(m.enginId);
        return { m, engin, statutCalcule: computeMaintenanceStatus(m, engin) };
      }),
    [maintenances, enginMap]
  );

  const filtered = enriched.filter((item) => filter === 'toutes' || item.statutCalcule === filter);
  const canEdit = currentUser.role !== 'operateur';

  const tabs: { id: 'toutes' | StatutMaintenanceCalcule; label: string }[] = [
    { id: 'toutes', label: `Toutes (${enriched.length})` },
    { id: 'en_retard', label: `En retard (${enriched.filter((i) => i.statutCalcule === 'en_retard').length})` },
    { id: 'a_venir', label: `À venir (${enriched.filter((i) => i.statutCalcule === 'a_venir').length})` },
    { id: 'en_cours', label: 'En cours' },
    { id: 'terminee', label: 'Terminées' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto p-1 bg-[#E5E7EB]/70 rounded-xl">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                filter === tab.id ? 'bg-white text-[#111827] shadow-sm' : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={onNewMaintenance}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#B45309] px-4 text-xs font-semibold text-white hover:bg-[#92400E] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nouvelle maintenance
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#D8DEE6] bg-white">
        <div className="hidden md:grid grid-cols-12 gap-3 border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3 text-xs font-semibold text-[#4B5563]">
          <div className="col-span-2">Engin / Type</div>
          <div className="col-span-4">Travaux</div>
          <div className="col-span-2">Échéance suivante</div>
          <div className="col-span-2">Statut</div>
          <div className="col-span-2 text-right">Action</div>
        </div>

        <div className="divide-y divide-[#E5E7EB]">
          {filtered.map(({ m, engin, statutCalcule }) => (
            <div key={m.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 px-4 sm:px-5 py-4 items-center">
              <div className="md:col-span-2">
                <button
                  type="button"
                  onClick={() => onOpenEngin(m.enginId)}
                  className="font-mono text-sm font-bold text-[#111827] hover:text-[#B45309] tabular-nums"
                >
                  {engin?.numero ?? 'Engin'}
                </button>
                <div className="text-xs text-[#4B5563]">
                  {TYPE_MAINTENANCE_LABELS[m.type]} · {formatDateFr(m.dateIntervention, false)}
                </div>
              </div>

              <div className="md:col-span-4 min-w-0">
                <div className="text-sm font-semibold text-[#111827]">{m.travaux}</div>
                <div className="text-xs text-[#4B5563] truncate">
                  {profilMap.get(m.responsableId) ?? 'Atelier'} · {m.indexHoraire.toFixed(1)} h
                  {m.piecesUtilisees ? ` · ${m.piecesUtilisees}` : ''}
                </div>
              </div>

              <div className="md:col-span-2 text-xs text-[#374151] tabular-nums">
                <div>{m.prochaineEcheanceDate ? formatDateFr(m.prochaineEcheanceDate, false) : '—'}</div>
                <div className="font-mono text-[#6B7280]">
                  {m.prochaineEcheanceIndex !== undefined ? `${m.prochaineEcheanceIndex.toFixed(1)} h` : '—'}
                </div>
              </div>

              <div className="md:col-span-2">
                <MaintenanceStatutText statut={statutCalcule} />
              </div>

              <div className="md:col-span-2 flex md:justify-end">
                {canEdit && m.statut !== 'terminee' && m.statut !== 'annulee' ? (
                  <button
                    type="button"
                    onClick={() => void onCompleteMaintenance(m)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#15803D] px-3 text-xs font-semibold text-white hover:bg-[#166534] whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Terminer
                  </button>
                ) : (
                  <span className="text-xs text-[#6B7280]">{STATUT_MAINTENANCE_LABELS[statutCalcule]}</span>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="p-10 text-center text-sm text-[#4B5563]">
              Aucune maintenance trouvée pour ce filtre.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
