import { useMemo, useState } from 'react';
import { CheckCircle2, Search, X } from 'lucide-react';
import {
  ETAT_ENGIN_LABELS,
  TYPE_MAINTENANCE_LABELS,
  TYPE_SAISIE_LABELS,
  type Engin,
  type HistoriqueEtat,
  type Maintenance,
  type Profil,
  type SaisieQuotidienne,
} from '../types/domain';
import { formatDateFr } from '../components/ui/StateLabel';

interface HistoriqueViewProps {
  currentUser: Profil;
  engins: Engin[];
  saisies: SaisieQuotidienne[];
  maintenances: Maintenance[];
  historiqueEtats: HistoriqueEtat[];
  profils: Profil[];
  onValidateSaisie: (saisie: SaisieQuotidienne) => Promise<void>;
  onOpenEngin: (enginId: string) => void;
}

export function HistoriqueView({
  currentUser,
  engins,
  saisies,
  maintenances,
  historiqueEtats,
  profils,
  onValidateSaisie,
  onOpenEngin,
}: HistoriqueViewProps) {
  const [enginFilter, setEnginFilter] = useState('tous');
  const [kindFilter, setKindFilter] = useState<'tous' | 'saisie' | 'maintenance' | 'etat'>('tous');
  const [search, setSearch] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);

  const enginMap = useMemo(() => new Map(engins.map((e) => [e.id, e])), [engins]);
  const profilMap = useMemo(() => new Map(profils.map((p) => [p.id, p.nomComplet])), [profils]);

  const canValidate = currentUser.role === 'admin' || currentUser.role === 'superviseur';

  const events = useMemo(() => {
    const list = [
      ...saisies.map((s) => ({
        id: `s-${s.id}`,
        kind: 'saisie' as const,
        enginId: s.enginId,
        date: s.dateHeure,
        title: `${TYPE_SAISIE_LABELS[s.type]}${s.probleme ? ` — ${s.probleme}` : ''}`,
        detail: s.observation,
        auteur: profilMap.get(s.agentId) ?? 'Agent',
        index: `${s.indexHoraire.toFixed(1)} h`,
        photoUrl: s.photoUrl,
        saisieRef: s,
      })),
      ...maintenances.map((m) => ({
        id: `m-${m.id}`,
        kind: 'maintenance' as const,
        enginId: m.enginId,
        date: m.dateIntervention,
        title: `Maintenance ${TYPE_MAINTENANCE_LABELS[m.type].toLowerCase()} — ${m.travaux}`,
        detail: m.piecesUtilisees ? `Pièces : ${m.piecesUtilisees}` : m.observation,
        auteur: profilMap.get(m.responsableId) ?? 'Atelier',
        index: `${m.indexHoraire.toFixed(1)} h`,
        photoUrl: m.photoUrl,
        saisieRef: undefined,
      })),
      ...historiqueEtats.map((h) => ({
        id: `h-${h.id}`,
        kind: 'etat' as const,
        enginId: h.enginId,
        date: h.creeLe,
        title: `Changement d'état : ${h.ancienEtat ? `${ETAT_ENGIN_LABELS[h.ancienEtat]} → ` : ''}${ETAT_ENGIN_LABELS[h.nouvelEtat]}`,
        detail: h.motif,
        auteur: h.auteurId ? (profilMap.get(h.auteurId) ?? 'Système') : 'Système',
        index: h.indexHoraire ? `${h.indexHoraire.toFixed(1)} h` : '—',
        photoUrl: undefined,
        saisieRef: undefined,
      })),
    ];

    const q = search.trim().toLowerCase();
    return list
      .filter((ev) => {
        if (enginFilter !== 'tous' && ev.enginId !== enginFilter) return false;
        if (kindFilter !== 'tous' && ev.kind !== kindFilter) return false;
        if (!q) return true;
        const engNum = enginMap.get(ev.enginId)?.numero.toLowerCase() ?? '';
        return (
          engNum.includes(q) ||
          ev.title.toLowerCase().includes(q) ||
          (ev.detail ?? '').toLowerCase().includes(q) ||
          ev.auteur.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [saisies, maintenances, historiqueEtats, enginFilter, kindFilter, search, enginMap, profilMap]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par mot-clé, engin ou agent..."
            className="h-11 w-full rounded-xl border border-[#D8DEE6] bg-white pl-10 pr-3 text-sm focus:border-[#B45309] focus:outline-none"
          />
        </div>
        <select
          aria-label="Filtrer par engin"
          value={enginFilter}
          onChange={(e) => setEnginFilter(e.target.value)}
          className="h-11 rounded-xl border border-[#D8DEE6] bg-white px-3 text-xs font-semibold"
        >
          <option value="tous">Tous les engins</option>
          {engins.map((e) => (
            <option key={e.id} value={e.id}>{e.numero}</option>
          ))}
        </select>
        <select
          aria-label="Filtrer par événement"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as 'tous' | 'saisie' | 'maintenance' | 'etat')}
          className="h-11 rounded-xl border border-[#D8DEE6] bg-white px-3 text-xs font-semibold"
        >
          <option value="tous">Tous les événements</option>
          <option value="saisie">Saisies quotidiennes</option>
          <option value="maintenance">Maintenances</option>
          <option value="etat">Changements d'état</option>
        </select>
      </div>

      <div className="rounded-2xl border border-[#D8DEE6] bg-white divide-y divide-[#E5E7EB]">
        {events.map((ev) => {
          const engin = enginMap.get(ev.enginId);
          return (
            <div key={ev.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                  <button
                    type="button"
                    onClick={() => onOpenEngin(ev.enginId)}
                    className="font-mono font-bold text-[#111827] hover:text-[#B45309] tabular-nums"
                  >
                    {engin?.numero ?? 'Engin'}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span>{ev.kind === 'saisie' ? 'Saisie' : ev.kind === 'maintenance' ? 'Maintenance' : 'Changement d\'état'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatDateFr(ev.date)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{ev.index}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ev.auteur}</span>
                </div>
                <div className="mt-1 text-sm font-semibold text-[#111827]">{ev.title}</div>
                {ev.detail && <p className="mt-1 text-xs text-[#374151]">{ev.detail}</p>}
                {ev.photoUrl && (
                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(ev.photoUrl ?? null)}
                    className="mt-2 block overflow-hidden rounded-lg border border-[#D8DEE6]"
                  >
                    <img
                      src={ev.photoUrl}
                      alt={`Photo ${engin?.numero ?? ''}`}
                      referrerPolicy="no-referrer"
                      className="h-24 w-36 object-cover"
                    />
                  </button>
                )}
              </div>

              {ev.saisieRef && (
                <div className="shrink-0">
                  {ev.saisieRef.validePar ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Validé
                    </span>
                  ) : canValidate ? (
                    <button
                      type="button"
                      onClick={() => void onValidateSaisie(ev.saisieRef!)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#15803D] px-3 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]"
                    >
                      Valider le contrôle
                    </button>
                  ) : (
                    <span className="text-xs text-[#6B7280]">En attente validation</span>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {events.length === 0 && (
          <div className="p-10 text-center text-sm text-[#4B5563]">
            Aucun événement ne correspond aux critères sélectionnés.
          </div>
        )}
      </div>

      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <button
            type="button"
            aria-label="Fermer la photo"
            onClick={() => setLightboxPhoto(null)}
            className="absolute top-4 right-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#111827]"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxPhoto}
            alt="Photo terrain agrandie"
            referrerPolicy="no-referrer"
            className="max-h-[85vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
