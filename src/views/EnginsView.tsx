import { useMemo, useState } from 'react';
import { Camera, Plus, QrCode, Search, X } from 'lucide-react';
import {
  ETAT_ENGIN_LABELS,
  TYPE_ENGIN_LABELS,
  type Engin,
  type EtatEngin,
  type Profil,
  type TypeEngin,
} from '../types/domain';
import { compressImageFile } from '../lib/imageUtils';
import { EnginPhoto } from '../components/ui/EnginPhoto';
import { EnginEtatText } from '../components/ui/StateLabel';

interface EnginsViewProps {
  currentUser: Profil;
  engins: Engin[];
  profils: Profil[];
  onOpenEngin: (enginId: string) => void;
  onShowQr: (engin: Engin) => void;
  onSaveEngin: (engin: Omit<Engin, 'id' | 'qrToken' | 'creeLe' | 'modifieLe'> & { id?: string }) => Promise<void>;
}

const ALL_TYPES = Object.keys(TYPE_ENGIN_LABELS) as TypeEngin[];

export function EnginsView({ currentUser, engins, profils, onOpenEngin, onShowQr, onSaveEngin }: EnginsViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeEngin | 'tous'>('tous');
  const [etatFilter, setEtatFilter] = useState<EtatEngin | 'tous'>('tous');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<{
    id?: string;
    numero: string;
    type: TypeEngin;
    marque: string;
    modele: string;
    immatriculation: string;
    numeroChassis: string;
    dateMiseEnService: string;
    affectation: string;
    responsableId: string;
    etat: EtatEngin;
    indexHoraireActuel: string;
    photoUrl: string;
  }>({
    numero: '',
    type: 'camion',
    marque: '',
    modele: '',
    immatriculation: '',
    numeroChassis: '',
    dateMiseEnService: new Date().toISOString().slice(0, 10),
    affectation: 'Carrière Principale',
    responsableId: profils[0]?.id ?? '',
    etat: 'en_marche',
    indexHoraireActuel: '0',
    photoUrl: '',
  });

  const canCreate = currentUser.role === 'admin' || currentUser.role === 'superviseur';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return engins.filter((e) => {
      if (typeFilter !== 'tous' && e.type !== typeFilter) return false;
      if (etatFilter !== 'tous' && e.etat !== etatFilter) return false;
      if (!q) return true;
      return (
        e.numero.toLowerCase().includes(q) ||
        e.marque.toLowerCase().includes(q) ||
        e.modele.toLowerCase().includes(q) ||
        (e.immatriculation ?? '').toLowerCase().includes(q) ||
        e.affectation.toLowerCase().includes(q)
      );
    });
  }, [engins, search, typeFilter, etatFilter]);

  const handlePhotoChange = async (file?: File) => {
    if (!file) return;
    try {
      setError(null);
      const compressed = await compressImageFile(file);
      setForm((prev) => ({ ...prev, photoUrl: compressed.dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de lecture photo.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.numero.trim() || !form.marque.trim() || !form.modele.trim()) {
      setError('Numéro, marque et modèle sont obligatoires.');
      return;
    }
    const indexVal = Number(form.indexHoraireActuel);
    if (Number.isNaN(indexVal) || indexVal < 0) {
      setError('L\'index horaire doit être un nombre positif.');
      return;
    }
    setSaving(true);
    try {
      await onSaveEngin({
        id: form.id,
        numero: form.numero.trim().toUpperCase(),
        type: form.type,
        marque: form.marque.trim(),
        modele: form.modele.trim(),
        immatriculation: form.immatriculation.trim() || undefined,
        numeroChassis: form.numeroChassis.trim() || undefined,
        dateMiseEnService: form.dateMiseEnService || undefined,
        affectation: form.affectation.trim() || 'Carrière Principale',
        responsableId: form.responsableId || undefined,
        etat: form.etat,
        indexHoraireActuel: indexVal,
        photoUrl: form.photoUrl || undefined,
        actif: true,
      });
      setModalOpen(false);
      setForm({
        numero: '',
        type: 'camion',
        marque: '',
        modele: '',
        immatriculation: '',
        numeroChassis: '',
        dateMiseEnService: new Date().toISOString().slice(0, 10),
        affectation: 'Carrière Principale',
        responsableId: profils[0]?.id ?? '',
        etat: 'en_marche',
        indexHoraireActuel: '0',
        photoUrl: '',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Barre de recherche et filtres */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher numéro, marque, immatriculation..."
            className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-white pl-10 pr-4 text-sm text-[#111827] focus:border-[#B45309] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrer par type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TypeEngin | 'tous')}
            className="h-11 rounded-xl border border-[#D8DEE6] bg-white px-3 text-xs font-semibold text-[#111827] focus:border-[#B45309] focus:outline-none"
          >
            <option value="tous">Tous les types</option>
            {ALL_TYPES.map((t) => (
              <option key={t} value={t}>{TYPE_ENGIN_LABELS[t]}</option>
            ))}
          </select>

          <select
            aria-label="Filtrer par état"
            value={etatFilter}
            onChange={(e) => setEtatFilter(e.target.value as EtatEngin | 'tous')}
            className="h-11 rounded-xl border border-[#D8DEE6] bg-white px-3 text-xs font-semibold text-[#111827] focus:border-[#B45309] focus:outline-none"
          >
            <option value="tous">Tous les états</option>
            {(Object.keys(ETAT_ENGIN_LABELS) as EtatEngin[]).map((et) => (
              <option key={et} value={et}>{ETAT_ENGIN_LABELS[et]}</option>
            ))}
          </select>

          {canCreate && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#B45309] px-4 text-xs font-semibold text-white hover:bg-[#92400E] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Ajouter un engin
            </button>
          )}
        </div>
      </div>

      {/* Grille des engins */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((engin) => (
          <article
            key={engin.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-[#D8DEE6] bg-white transition hover:border-[#111827]"
          >
            <button
              type="button"
              onClick={() => onOpenEngin(engin.id)}
              className="text-left focus:outline-none"
            >
              <EnginPhoto
                src={engin.photoUrl}
                alt={`${engin.numero} ${engin.marque} ${engin.modele}`}
                type={engin.type}
                numero={engin.numero}
                className="aspect-[4/3] w-full"
              />
            </button>
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenEngin(engin.id)}
                  className="font-mono text-base font-bold text-[#111827] hover:text-[#B45309] tabular-nums text-left"
                >
                  {engin.numero}
                </button>
                <EnginEtatText etat={engin.etat} />
              </div>

              <div className="mt-1 text-sm font-medium text-[#374151]">
                {engin.marque} {engin.modele}
              </div>
              <div className="mt-0.5 text-xs text-[#4B5563]">
                {TYPE_ENGIN_LABELS[engin.type]} · {engin.immatriculation || 'Sans immat.'}
              </div>
              <div className="mt-1 text-xs text-[#6B7280] truncate">{engin.affectation}</div>

              <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-[#F3F4F6]">
                <span className="font-mono text-xs font-semibold text-[#111827] tabular-nums">
                  {engin.indexHoraireActuel.toFixed(1)} h
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onShowQr(engin)}
                    aria-label={`QR code ${engin.numero}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8DEE6] text-[#374151] hover:bg-[#F3F4F6]"
                  >
                    <QrCode className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEngin(engin.id)}
                    className="inline-flex h-9 items-center rounded-lg bg-[#111827] px-3 text-xs font-semibold text-white hover:bg-[#1F2937] whitespace-nowrap"
                  >
                    Ouvrir
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-[#D8DEE6] bg-white p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[#111827]">
            {engins.length === 0
              ? 'Aucun engin enregistré pour le moment.'
              : 'Aucun engin ne correspond à votre recherche.'}
          </p>
          <p className="text-xs text-[#4B5563]">
            {engins.length === 0
              ? 'Ajoutez vos engins réels pour générer leurs fiches et leurs QR codes.'
              : 'Modifiez les filtres ou ajoutez un nouvel engin au parc.'}
          </p>
          {engins.length === 0 && canCreate && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#B45309] px-5 text-xs font-semibold text-white hover:bg-[#92400E]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Ajouter mon premier engin
            </button>
          )}
        </div>
      )}

      {/* Modale d'ajout d'engin */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-6 border border-[#D8DEE6]">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <h2 className="text-lg font-bold text-[#111827]">Nouvel engin TATA TC</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fermer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#4B5563] hover:bg-[#F3F4F6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Numéro *</label>
                  <input
                    required
                    value={form.numero}
                    onChange={(e) => setForm({ ...form, numero: e.target.value })}
                    placeholder="Ex. TTC-CAM-09"
                    className="h-11 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm font-mono uppercase focus:border-[#B45309] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Type *</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as TypeEngin })}
                    className="h-11 w-full rounded-xl border border-[#D8DEE6] bg-white px-3 text-sm focus:border-[#B45309] focus:outline-none"
                  >
                    {ALL_TYPES.map((t) => (
                      <option key={t} value={t}>{TYPE_ENGIN_LABELS[t]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Marque *</label>
                  <input
                    required
                    value={form.marque}
                    onChange={(e) => setForm({ ...form, marque: e.target.value })}
                    placeholder="Caterpillar, Komatsu..."
                    className="h-11 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm focus:border-[#B45309] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Modèle *</label>
                  <input
                    required
                    value={form.modele}
                    onChange={(e) => setForm({ ...form, modele: e.target.value })}
                    placeholder="777G, PC8000..."
                    className="h-11 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm focus:border-[#B45309] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Immatriculation</label>
                  <input
                    value={form.immatriculation}
                    onChange={(e) => setForm({ ...form, immatriculation: e.target.value })}
                    placeholder="RC-0000-GN"
                    className="h-11 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm focus:border-[#B45309] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">N° de châssis</label>
                  <input
                    value={form.numeroChassis}
                    onChange={(e) => setForm({ ...form, numeroChassis: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm font-mono focus:border-[#B45309] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Mise en service</label>
                  <input
                    type="date"
                    value={form.dateMiseEnService}
                    onChange={(e) => setForm({ ...form, dateMiseEnService: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm focus:border-[#B45309] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Index horaire (h)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.indexHoraireActuel}
                    onChange={(e) => setForm({ ...form, indexHoraireActuel: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm font-mono tabular-nums focus:border-[#B45309] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Affectation</label>
                  <input
                    value={form.affectation}
                    onChange={(e) => setForm({ ...form, affectation: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#D8DEE6] px-3 text-sm focus:border-[#B45309] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Responsable</label>
                  <select
                    value={form.responsableId}
                    onChange={(e) => setForm({ ...form, responsableId: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#D8DEE6] bg-white px-3 text-sm focus:border-[#B45309] focus:outline-none"
                  >
                    {profils.map((p) => (
                      <option key={p.id} value={p.id}>{p.nomComplet}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">Photo (compressée automatiquement)</label>
                <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#9CA3AF] bg-[#F9FAFB] px-4 text-xs font-semibold text-[#374151] hover:border-[#B45309]">
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>{form.photoUrl ? 'Photo chargée — cliquer pour remplacer' : 'Prendre ou choisir une photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => void handlePhotoChange(e.target.files?.[0])}
                  />
                </label>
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
                  {saving ? 'Enregistrement...' : 'Enregistrer l\'engin'}
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-12 rounded-xl border border-[#D8DEE6] px-5 text-sm font-semibold text-[#111827]"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
