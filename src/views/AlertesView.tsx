import { useMemo, useState } from 'react';
import { CheckCircle2, Wrench } from 'lucide-react';
import {
  GRAVITE_LABELS,
  STATUT_ALERTE_LABELS,
  type AlertePanne,
  type Engin,
  type Profil,
  type StatutAlerte,
} from '../types/domain';
import { AlerteStatutText, formatDateFr } from '../components/ui/StateLabel';

interface AlertesViewProps {
  currentUser: Profil;
  engins: Engin[];
  alertes: AlertePanne[];
  profils: Profil[];
  onUpdateAlerte: (alerte: AlertePanne, nextStatus: StatutAlerte, noteResolution?: string) => Promise<void>;
  onOpenEngin: (enginId: string) => void;
}

export function AlertesView({
  currentUser,
  engins,
  alertes,
  profils,
  onUpdateAlerte,
  onOpenEngin,
}: AlertesViewProps) {
  const [filter, setFilter] = useState<'actives' | 'resolue' | 'toutes'>('actives');
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});

  const enginMap = useMemo(() => new Map(engins.map((e) => [e.id, e])), [engins]);
  const profilMap = useMemo(() => new Map(profils.map((p) => [p.id, p.nomComplet])), [profils]);

  const filtered = alertes.filter((a) => {
    if (filter === 'actives') return a.statut !== 'resolue';
    if (filter === 'resolue') return a.statut === 'resolue';
    return true;
  });

  const canHandle = currentUser.role !== 'operateur';

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-1 p-1 bg-[#E5E7EB]/70 rounded-xl w-fit">
        {[
          { id: 'actives' as const, label: `Actives (${alertes.filter((a) => a.statut !== 'resolue').length})` },
          { id: 'resolue' as const, label: `Résolues (${alertes.filter((a) => a.statut === 'resolue').length})` },
          { id: 'toutes' as const, label: 'Toutes' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition whitespace-nowrap ${
              filter === tab.id ? 'bg-white text-[#111827] shadow-sm' : 'text-[#4B5563]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((a) => {
          const engin = enginMap.get(a.enginId);
          return (
            <article key={a.id} className="rounded-2xl border border-[#D8DEE6] bg-white p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                    <button
                      type="button"
                      onClick={() => onOpenEngin(a.enginId)}
                      className="font-mono font-bold text-[#111827] hover:text-[#B45309] tabular-nums"
                    >
                      {engin?.numero ?? 'Engin'}
                    </button>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#B91C1C]">Gravité {GRAVITE_LABELS[a.gravite].toLowerCase()}</span>
                    {a.immobilise && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#B91C1C]">Immobilisé</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDateFr(a.ouverteLe)}</span>
                  </div>

                  <h3 className="mt-1 text-base font-bold text-[#111827]">{a.titre}</h3>
                  {a.description && <p className="mt-1 text-sm text-[#374151]">{a.description}</p>}

                  <div className="mt-2 text-xs text-[#4B5563]">
                    Déclaré par {profilMap.get(a.declarePar) ?? '—'}
                    {a.prisEnChargePar ? ` · Pris en charge par ${profilMap.get(a.prisEnChargePar) ?? '—'}` : ''}
                    {a.tempsArretHeures !== undefined ? ` · Durée d'arrêt : ${a.tempsArretHeures} h` : ''}
                  </div>
                  {a.noteResolution && (
                    <p className="mt-2 rounded-lg bg-[#DCFCE7] px-3 py-2 text-xs font-medium text-[#166534]">
                      Résolution : {a.noteResolution}
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  <AlerteStatutText statut={a.statut} />
                </div>
              </div>

              {canHandle && a.statut !== 'resolue' && (
                <div className="mt-4 pt-4 border-t border-[#E5E7EB] flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={resolutionNotes[a.id] ?? ''}
                    onChange={(e) => setResolutionNotes({ ...resolutionNotes, [a.id]: e.target.value })}
                    placeholder="Note d'intervention ou de remise en service..."
                    className="h-11 flex-1 rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-3 text-xs focus:border-[#B45309] focus:bg-white focus:outline-none"
                  />
                  {a.statut === 'ouverte' && (
                    <button
                      type="button"
                      onClick={() => void onUpdateAlerte(a, 'en_cours', resolutionNotes[a.id])}
                      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#B45309] px-4 text-xs font-semibold text-white hover:bg-[#92400E] whitespace-nowrap"
                    >
                      <Wrench className="h-4 w-4" aria-hidden="true" />
                      Prendre en charge
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void onUpdateAlerte(a, 'resolue', resolutionNotes[a.id])}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-4 text-xs font-semibold text-white hover:bg-[#166534] whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Clôturer et remettre en marche
                  </button>
                </div>
              )}
              {!canHandle && a.statut !== 'resolue' && (
                <div className="mt-3 text-xs text-[#6B7280]">
                  Statut : {STATUT_ALERTE_LABELS[a.statut]} — en attente de l'atelier mécanique.
                </div>
              )}
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-2xl border border-[#D8DEE6] bg-white p-10 text-center text-sm text-[#4B5563]">
            Aucune alerte dans cette vue.
          </div>
        )}
      </div>
    </div>
  );
}
