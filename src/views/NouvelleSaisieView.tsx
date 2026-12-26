import { useEffect, useState } from 'react';
import { Camera, CheckCircle2, Trash2, WifiOff } from 'lucide-react';
import {
  ETAT_ENGIN_LABELS,
  TYPE_SAISIE_LABELS,
  type Engin,
  type EtatEngin,
  type Profil,
  type TypeSaisie,
} from '../types/domain';
import { compressImageFile, formatBytes } from '../lib/imageUtils';
import { useOnlineStatus } from '../lib/pwa';

interface NouvelleSaisieViewProps {
  currentUser: Profil;
  engins: Engin[];
  prefillEnginId?: string;
  prefillType?: TypeSaisie;
  onSubmitSaisie: (payload: {
    enginId: string;
    dateHeure: string;
    type: TypeSaisie;
    indexHoraire: number;
    probleme?: string;
    etatConstate: EtatEngin;
    observation?: string;
    photoUrl?: string;
    creeHorsLigne: boolean;
  }) => Promise<void>;
  onCancel: () => void;
}

function getLocalDatetimeInputValue(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function parseDecimalFr(raw: string): number {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!cleaned) return Number.NaN;
  return Number(cleaned);
}

function safeIsoDate(input: string): string {
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString();
  }
  return parsed.toISOString();
}

export function NouvelleSaisieView({
  currentUser,
  engins,
  prefillEnginId,
  prefillType,
  onSubmitSaisie,
  onCancel,
}: NouvelleSaisieViewProps) {
  const isOnline = useOnlineStatus();
  const initialEngin = engins.find((e) => e.id === prefillEnginId) ?? engins[0];

  const [enginId, setEnginId] = useState(initialEngin?.id ?? '');
  const [type, setType] = useState<TypeSaisie>(prefillType ?? 'controle');
  const [dateHeure, setDateHeure] = useState(getLocalDatetimeInputValue);
  const [indexHoraire, setIndexHoraire] = useState(
    initialEngin ? String(initialEngin.indexHoraireActuel) : '0'
  );
  const [etatConstate, setEtatConstate] = useState<EtatEngin>(
    prefillType === 'panne' ? 'a_l_arret' : (initialEngin?.etat ?? 'en_marche')
  );
  const [probleme, setProbleme] = useState('');
  const [observation, setObservation] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>();
  const [photoSize, setPhotoSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Synchronise le formulaire si l'utilisateur arrive depuis une fiche engin / QR code
  useEffect(() => {
    const target = engins.find((e) => e.id === prefillEnginId) ?? engins[0];
    if (target) {
      setEnginId(target.id);
      setIndexHoraire(String(target.indexHoraireActuel));
      setEtatConstate(prefillType === 'panne' ? 'a_l_arret' : target.etat);
    }
    if (prefillType) {
      setType(prefillType);
    }
  }, [prefillEnginId, prefillType, engins]);

  const allowedTypes: TypeSaisie[] =
    currentUser.role === 'operateur'
      ? ['controle', 'panne']
      : ['controle', 'panne', 'reparation', 'vidange'];

  const handlePhoto = async (file?: File) => {
    if (!file) return;
    try {
      setError(null);
      const res = await compressImageFile(file);
      setPhotoUrl(res.dataUrl);
      setPhotoSize(res.sizeBytes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de lire cette photo.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!enginId) {
      setError('Veuillez sélectionner un engin.');
      return;
    }
    const idx = parseDecimalFr(indexHoraire);
    if (Number.isNaN(idx) || idx < 0) {
      setError('L\'index horaire doit être un nombre positif (ex. 6420.5).');
      return;
    }
    if (type === 'panne' && !probleme.trim()) {
      setError('Décrivez brièvement le problème constaté pour la panne.');
      return;
    }

    setSaving(true);
    try {
      await onSubmitSaisie({
        enginId,
        dateHeure: safeIsoDate(dateHeure),
        type,
        indexHoraire: idx,
        probleme: probleme.trim() || undefined,
        etatConstate,
        observation: observation.trim() || undefined,
        photoUrl,
        creeHorsLigne: !isOnline,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? `Échec d'enregistrement local : ${err.message}`
          : 'Impossible d\'enregistrer la saisie dans le stockage de l\'appareil. Libérez un peu d\'espace ou essayez sans photo.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="rounded-2xl border border-[#D8DEE6] bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">
              {type === 'panne' ? 'Déclarer une panne' : 'Nouvelle saisie quotidienne'}
            </h2>
            <p className="text-xs text-[#4B5563]">
              Agent : {currentUser.nomComplet} ·{' '}
              {isOnline ? 'En ligne (sauvegarde locale + file sync)' : 'Hors connexion (enregistrée dans l\'appareil)'}
            </p>
          </div>
          {!isOnline && <WifiOff className="h-5 w-5 text-[#B45309] shrink-0" aria-hidden="true" />}
        </div>

        {engins.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-semibold text-[#111827]">
              {currentUser.role === 'operateur'
                ? 'Aucun engin disponible pour ce compte.'
                : 'Aucun engin enregistré.'}
            </p>
            <p className="text-xs text-[#4B5563]">
              {currentUser.role === 'operateur'
                ? 'Demandez à un administrateur de vous affecter un engin dans « Utilisateurs & Sync ».'
                : 'Ajoutez d\'abord vos engins dans l\'onglet « Engins » pour enregistrer une saisie.'}
            </p>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-5">
            {!isOnline && (
              <div className="rounded-xl bg-[#FEF3C7] px-3.5 py-2.5 text-xs font-medium text-[#92400E]">
                Vous êtes hors ligne. La saisie et la photo seront conservées dans la mémoire de cet appareil et envoyées automatiquement au retour du réseau.
              </div>
            )}

            {/* Type de saisie */}
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-2">Type d'intervention</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {allowedTypes.map((t) => {
                  const active = type === t;
                  const activeClass =
                    t === 'panne'
                      ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                      : 'bg-[#111827] text-white border-[#111827]';
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setType(t);
                        if (t === 'panne') setEtatConstate('a_l_arret');
                        if (t === 'reparation') setEtatConstate('en_maintenance');
                      }}
                      className={`h-12 rounded-xl border text-sm font-semibold transition ${
                        active ? activeClass : 'border-[#D8DEE6] bg-[#F9FAFB] text-[#111827] hover:bg-white'
                      }`}
                    >
                      {TYPE_SAISIE_LABELS[t]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="saisie-engin" className="block text-xs font-semibold text-[#374151] mb-1.5">
                  Engin *
                </label>
                <select
                  id="saisie-engin"
                  required
                  value={enginId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setEnginId(id);
                    const found = engins.find((x) => x.id === id);
                    if (found) setIndexHoraire(String(found.indexHoraireActuel));
                  }}
                  className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-white px-3 text-sm font-semibold text-[#111827] focus:border-[#B45309] focus:outline-none"
                >
                  {engins.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.numero} — {e.marque} {e.modele}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="saisie-date" className="block text-xs font-semibold text-[#374151] mb-1.5">
                  Date et heure *
                </label>
                <input
                  id="saisie-date"
                  type="datetime-local"
                  required
                  value={dateHeure}
                  onChange={(e) => setDateHeure(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-white px-3 text-sm tabular-nums focus:border-[#B45309] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="saisie-index" className="block text-xs font-semibold text-[#374151] mb-1.5">
                  Index horaire (h) *
                </label>
                <input
                  id="saisie-index"
                  type="text"
                  inputMode="decimal"
                  required
                  value={indexHoraire}
                  onChange={(e) => setIndexHoraire(e.target.value)}
                  placeholder="Ex. 6420,5"
                  className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-white px-3 text-base font-mono font-bold tabular-nums focus:border-[#B45309] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="saisie-etat" className="block text-xs font-semibold text-[#374151] mb-1.5">
                  État constaté *
                </label>
                <select
                  id="saisie-etat"
                  value={etatConstate}
                  onChange={(e) => setEtatConstate(e.target.value as EtatEngin)}
                  className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-white px-3 text-sm font-semibold text-[#111827] focus:border-[#B45309] focus:outline-none"
                >
                  {(Object.keys(ETAT_ENGIN_LABELS) as EtatEngin[]).map((et) => (
                    <option key={et} value={et}>{ETAT_ENGIN_LABELS[et]}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="saisie-probleme" className="block text-xs font-semibold text-[#374151] mb-1.5">
                {type === 'panne' ? 'Problème constaté *' : 'Problème / travaux effectués'}
              </label>
              <input
                id="saisie-probleme"
                type="text"
                required={type === 'panne'}
                value={probleme}
                onChange={(e) => setProbleme(e.target.value)}
                placeholder={type === 'panne' ? 'Ex. Fuite hydraulique, bruit moteur...' : 'Ex. Contrôle quotidien RAS'}
                className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-white px-4 text-sm focus:border-[#B45309] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="saisie-obs" className="block text-xs font-semibold text-[#374151] mb-1.5">
                Observation
              </label>
              <textarea
                id="saisie-obs"
                rows={3}
                value={observation}
                onChange={(e) => setObservation(e.target.value)}
                placeholder="Détails utiles pour l'atelier ou la relève..."
                className="w-full rounded-xl border border-[#D8DEE6] bg-white p-3 text-sm focus:border-[#B45309] focus:outline-none"
              />
            </div>

            {/* Photo compressée */}
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1.5">Photo terrain</label>
              {!photoUrl ? (
                <label className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#9CA3AF] bg-[#F9FAFB] px-4 text-sm font-semibold text-[#111827] hover:border-[#B45309]">
                  <Camera className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
                  <span>Prendre une photo ou choisir un fichier</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => void handlePhoto(e.target.files?.[0])}
                  />
                </label>
              ) : (
                <div className="flex items-center gap-4 rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] p-3">
                  <img
                    src={photoUrl}
                    alt="Aperçu photo terrain"
                    referrerPolicy="no-referrer"
                    className="h-20 w-28 rounded-lg object-cover border border-[#D8DEE6]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Photo prête ({formatBytes(photoSize)})
                    </div>
                    <p className="text-[11px] text-[#4B5563]">Compressée pour stockage rapide hors connexion.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoUrl(undefined);
                      setPhotoSize(0);
                    }}
                    aria-label="Retirer la photo"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#B91C1C] hover:bg-[#FEE2E2]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {error && (
              <p className="rounded-xl bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className={`h-12 flex-1 rounded-xl text-sm font-semibold text-white transition disabled:opacity-60 ${
                  type === 'panne' ? 'bg-[#B91C1C] hover:bg-[#991B1B]' : 'bg-[#B45309] hover:bg-[#92400E]'
                }`}
              >
                {saving
                  ? 'Enregistrement...'
                  : type === 'panne'
                    ? 'Enregistrer et alerter l\'atelier'
                    : 'Enregistrer la saisie'}
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="h-12 rounded-xl border border-[#D8DEE6] bg-white px-6 text-sm font-semibold text-[#111827] hover:bg-[#F9FAFB]"
              >
                Annuler
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
