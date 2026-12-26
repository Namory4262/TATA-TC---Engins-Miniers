import { useState } from 'react';
import {
  STATUT_MAINTENANCE_LABELS,
  TYPE_MAINTENANCE_LABELS,
  type Engin,
  type Profil,
  type StatutMaintenance,
  type TypeMaintenance,
} from '../types/domain';

interface NouvelleMaintenanceViewProps {
  currentUser: Profil;
  engins: Engin[];
  profils: Profil[];
  prefillEnginId?: string;
  onSubmitMaintenance: (payload: {
    enginId: string;
    type: TypeMaintenance;
    dateIntervention: string;
    indexHoraire: number;
    travaux: string;
    piecesUtilisees?: string;
    responsableId: string;
    prochaineEcheanceDate?: string;
    prochaineEcheanceIndex?: number;
    statut: StatutMaintenance;
    observation?: string;
  }) => Promise<void>;
  onCancel: () => void;
}

export function NouvelleMaintenanceView({
  currentUser,
  engins,
  profils,
  prefillEnginId,
  onSubmitMaintenance,
  onCancel,
}: NouvelleMaintenanceViewProps) {
  const initialEngin = engins.find((e) => e.id === prefillEnginId) ?? engins[0];

  const [enginId, setEnginId] = useState(initialEngin?.id ?? '');
  const [type, setType] = useState<TypeMaintenance>('preventive');
  const [dateIntervention, setDateIntervention] = useState(() => new Date().toISOString().slice(0, 16));
  const [indexHoraire, setIndexHoraire] = useState(String(initialEngin?.indexHoraireActuel ?? 0));
  const [travaux, setTravaux] = useState('');
  const [piecesUtilisees, setPiecesUtilisees] = useState('');
  const [responsableId, setResponsableId] = useState(
    profils.find((p) => p.role === 'mecanicien')?.id ?? currentUser.id
  );
  const [prochaineEcheanceDate, setProchaineEcheanceDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [prochaineEcheanceIndex, setProchaineEcheanceIndex] = useState(
    String((initialEngin?.indexHoraireActuel ?? 0) + 250)
  );
  const [statut, setStatut] = useState<StatutMaintenance>('planifiee');
  const [observation, setObservation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!enginId || !travaux.trim()) {
      setError('Sélectionnez un engin et décrivez les travaux.');
      return;
    }
    const idx = Number(indexHoraire);
    const nextIdx = prochaineEcheanceIndex.trim() ? Number(prochaineEcheanceIndex) : undefined;
    if (Number.isNaN(idx) || idx < 0) {
      setError('Index horaire invalide.');
      return;
    }
    if (nextIdx !== undefined && (Number.isNaN(nextIdx) || nextIdx < 0)) {
      setError('Prochaine échéance horaire invalide.');
      return;
    }
    setSaving(true);
    try {
      await onSubmitMaintenance({
        enginId,
        type,
        dateIntervention: new Date(dateIntervention).toISOString(),
        indexHoraire: idx,
        travaux: travaux.trim(),
        piecesUtilisees: piecesUtilisees.trim() || undefined,
        responsableId,
        prochaineEcheanceDate: prochaineEcheanceDate || undefined,
        prochaineEcheanceIndex: nextIdx,
        statut,
        observation: observation.trim() || undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto rounded-2xl border border-[#D8DEE6] bg-white p-5 sm:p-6">
      <div className="pb-4 border-b border-[#E5E7EB]">
        <h2 className="text-lg font-bold text-[#111827]">Planifier ou enregistrer une maintenance</h2>
        <p className="text-xs text-[#4B5563]">
          Suivi préventif et correctif avec alerte automatique sur échéance date ou index horaire.
        </p>
      </div>

      {engins.length === 0 ? (
        <div className="py-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[#111827]">Aucun engin enregistré.</p>
          <p className="text-xs text-[#4B5563]">
            Ajoutez d'abord vos engins dans l'onglet « Engins » avant de planifier une maintenance.
          </p>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-11 items-center rounded-xl border border-[#D8DEE6] px-5 text-xs font-semibold text-[#111827]"
          >
            Retour
          </button>
        </div>
      ) : (
      <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(['preventive', 'corrective'] as TypeMaintenance[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`h-12 rounded-xl border text-sm font-semibold ${
                type === t
                  ? 'border-[#111827] bg-[#111827] text-white'
                  : 'border-[#D8DEE6] bg-[#F9FAFB] text-[#111827]'
              }`}
            >
              {TYPE_MAINTENANCE_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Engin *</label>
            <select
              required
              value={enginId}
              onChange={(e) => {
                setEnginId(e.target.value);
                const found = engins.find((x) => x.id === e.target.value);
                if (found) {
                  setIndexHoraire(String(found.indexHoraireActuel));
                  setProchaineEcheanceIndex(String(found.indexHoraireActuel + 250));
                }
              }}
              className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-white px-3 text-sm font-semibold focus:border-[#B45309] focus:outline-none"
            >
              {engins.map((e) => (
                <option key={e.id} value={e.id}>{e.numero} — {e.marque} {e.modele}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Date d'intervention *</label>
            <input
              type="datetime-local"
              required
              value={dateIntervention}
              onChange={(e) => setDateIntervention(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm tabular-nums focus:border-[#B45309] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Index horaire (h)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={indexHoraire}
              onChange={(e) => setIndexHoraire(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm font-mono tabular-nums focus:border-[#B45309] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Responsable</label>
            <select
              value={responsableId}
              onChange={(e) => setResponsableId(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-white px-3 text-sm focus:border-[#B45309] focus:outline-none"
            >
              {profils.map((p) => (
                <option key={p.id} value={p.id}>{p.nomComplet}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#374151] mb-1">Travaux prévus ou réalisés *</label>
          <textarea
            rows={2}
            required
            value={travaux}
            onChange={(e) => setTravaux(e.target.value)}
            placeholder="Ex. Vidange 500 h, remplacement filtres huile et gasoil..."
            className="w-full rounded-xl border border-[#D8DEE6] p-3 text-sm focus:border-[#B45309] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#374151] mb-1">Pièces / consommables</label>
          <input
            value={piecesUtilisees}
            onChange={(e) => setPiecesUtilisees(e.target.value)}
            placeholder="Ex. 2 filtres CAT, 40L huile 15W40"
            className="h-12 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm focus:border-[#B45309] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Prochaine échéance (date)</label>
            <input
              type="date"
              value={prochaineEcheanceDate}
              onChange={(e) => setProchaineEcheanceDate(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm focus:border-[#B45309] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Prochaine échéance (h)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={prochaineEcheanceIndex}
              onChange={(e) => setProchaineEcheanceIndex(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm font-mono tabular-nums focus:border-[#B45309] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Statut</label>
            <select
              value={statut}
              onChange={(e) => setStatut(e.target.value as StatutMaintenance)}
              className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-white px-3 text-sm focus:border-[#B45309] focus:outline-none"
            >
              {(['planifiee', 'en_cours', 'terminee', 'annulee'] as StatutMaintenance[]).map((s) => (
                <option key={s} value={s}>{STATUT_MAINTENANCE_LABELS[s]}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#374151] mb-1">Observation</label>
          <input
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            className="h-12 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm focus:border-[#B45309] focus:outline-none"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#991B1B]">{error}</p>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="h-12 flex-1 rounded-xl bg-[#B45309] text-sm font-semibold text-white hover:bg-[#92400E] disabled:opacity-60"
          >
            {saving ? 'Enregistrement...' : 'Enregistrer la maintenance'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="h-12 rounded-xl border border-[#D8DEE6] px-5 text-sm font-semibold text-[#111827]"
          >
            Annuler
          </button>
        </div>
      </form>
      )}
    </div>
  );
}
