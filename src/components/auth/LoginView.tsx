import { useState } from 'react';
import { QrCode, ShieldCheck, Upload } from 'lucide-react';
import { ROLE_LABELS, type Profil, type RoleUtilisateur } from '../../types/domain';
import { hashPassword, verifyPassword } from '../../lib/crypto';
import { compressImageFile } from '../../lib/imageUtils';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { BrandLogo } from '../ui/BrandLogo';

interface LoginViewProps {
  profils: Profil[];
  pendingQrToken: string | null;
  customLogoUrl?: string | null;
  onUpdateLogo: (dataUrl: string) => Promise<void>;
  onLoginSuccess: (profil: Profil) => void;
  onRegisterLocal: (profil: Profil) => Promise<void>;
}

export function LoginView({
  profils,
  pendingQrToken,
  customLogoUrl,
  onUpdateLogo,
  onLoginSuccess,
  onRegisterLocal,
}: LoginViewProps) {
  const activeProfils = profils.filter((p) => p.actif);
  const isFirstAccountSetup = !isSupabaseConfigured && activeProfils.length === 0;

  const [mode, setMode] = useState<'login' | 'signup'>(() =>
    isFirstAccountSetup ? 'signup' : 'login'
  );
  const [nomComplet, setNomComplet] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<RoleUtilisateur>('admin');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleUploadLogo = async (file?: File) => {
    if (!file) return;
    try {
      setError(null);
      const res = await compressImageFile(file, 512, 0.85);
      await onUpdateLogo(res.dataUrl);
      setInfo('Votre logo TATA TC a été mis à jour sur cet appareil.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Format de logo invalide.');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setError('Veuillez saisir votre adresse e-mail.');
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        if (!password) {
          setError('Veuillez saisir votre mot de passe.');
          return;
        }
        const { data, error: authErr } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (authErr || !data.user) {
          setError('Identifiants invalides. Vérifiez votre e-mail et votre mot de passe.');
          return;
        }
        const { data: dbProfil } = await supabase
          .from('profils')
          .select('*')
          .eq('id', data.user.id)
          .single();
        if (!dbProfil) {
          setError('Profil introuvable dans la base. Contactez l\'administrateur TATA TC.');
          return;
        }
        onLoginSuccess({
          id: dbProfil.id,
          nomComplet: dbProfil.nom_complet,
          email: dbProfil.email,
          telephone: dbProfil.telephone ?? undefined,
          role: dbProfil.role,
          actif: dbProfil.actif,
          creeLe: dbProfil.cree_le,
        });
        return;
      }

      const match = activeProfils.find((p) => p.email.toLowerCase() === trimmedEmail);
      if (!match) {
        setError('Aucun compte trouvé avec cet e-mail. Cliquez sur « Créer un compte » pour vous inscrire.');
        return;
      }
      if (match.passwordHash) {
        if (!password) {
          setError('Veuillez saisir le mot de passe défini pour ce compte.');
          return;
        }
        const ok = await verifyPassword(password, match.passwordHash);
        if (!ok) {
          setError('Mot de passe incorrect pour ce compte.');
          return;
        }
      }
      onLoginSuccess(match);
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedName = nomComplet.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      setError('Veuillez saisir votre nom complet.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Veuillez saisir une adresse e-mail valide.');
      return;
    }
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: { data: { nom_complet: trimmedName } },
        });
        if (signUpErr || !data.user) {
          setError(signUpErr?.message || 'Impossible de créer le compte sur Supabase.');
          return;
        }
        if (!data.session) {
          setInfo('Compte créé. Vérifiez votre boîte e-mail pour confirmer votre adresse avant de vous connecter.');
          setMode('login');
          return;
        }
        const { data: existingProfil } = await supabase
          .from('profils')
          .select('*')
          .eq('id', data.user.id)
          .maybeSingle();

        if (existingProfil) {
          onLoginSuccess({
            id: existingProfil.id,
            nomComplet: existingProfil.nom_complet,
            email: existingProfil.email,
            telephone: existingProfil.telephone ?? undefined,
            role: existingProfil.role,
            actif: existingProfil.actif,
            creeLe: existingProfil.cree_le,
          });
          return;
        }

        const { error: insertErr } = await supabase.from('profils').insert({
          id: data.user.id,
          nom_complet: trimmedName,
          email: trimmedEmail,
          role: 'operateur',
          actif: true,
        });
        if (insertErr) {
          setError('Compte créé, mais le profil n\'a pas pu être initialisé. Vérifiez que les scripts SQL ont été exécutés sur Supabase.');
          return;
        }
        onLoginSuccess({
          id: data.user.id,
          nomComplet: trimmedName,
          email: trimmedEmail,
          role: 'operateur',
          actif: true,
          creeLe: new Date().toISOString(),
        });
        return;
      }

      if (profils.some((p) => p.email.toLowerCase() === trimmedEmail)) {
        setError('Un compte existe déjà avec cette adresse e-mail. Passez à l\'onglet « Se connecter ».');
        return;
      }

      const passwordHash = await hashPassword(password);
      const newProfil: Profil = {
        id: crypto.randomUUID(),
        nomComplet: trimmedName,
        email: trimmedEmail,
        role: isFirstAccountSetup ? 'admin' : role,
        actif: true,
        passwordHash,
        creeLe: new Date().toISOString(),
      };
      await onRegisterLocal(newProfil);
      onLoginSuccess(newProfil);
    } catch {
      setError('Une erreur est survenue lors de la création du compte. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A2454] via-[#0F172A] to-[#111827] flex flex-col justify-between px-4 py-6 sm:p-8 relative overflow-hidden">
      {/* Barre supérieure épurée */}
      <div className="relative z-10 flex items-center justify-between gap-4 max-w-5xl w-full mx-auto">
        <div className="flex items-center gap-2.5 text-white">
          <BrandLogo customLogoUrl={customLogoUrl} sizeClass="h-10 w-10" roundedClass="rounded-full" />
          <div className="leading-tight">
            <div className="font-display text-base font-bold tracking-tight whitespace-nowrap">TATA TC</div>
            <div className="text-[10px] text-[#BFDBFE] tracking-wide whitespace-nowrap">STTMS-SARL</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap">
            <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Changer logo</span>
            <span className="sm:hidden">Logo</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => void handleUploadLogo(e.target.files?.[0])}
            />
          </label>
          <PWAInstallButton compact />
        </div>
      </div>

      {/* Carte centrale centrée sur le logo officiel TTC / TATA TC */}
      <div className="relative z-10 my-8 flex flex-1 items-center justify-center">
        <div className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-[#E5E7EB]">
          <div className="flex flex-col items-center text-center">
            <BrandLogo
              customLogoUrl={customLogoUrl}
              sizeClass="h-24 w-24 shadow-md border-2 border-[#0B3B8C]/15"
              roundedClass="rounded-full"
              alt="Logo officiel Société TTC Multiservice SARL – TATA TC"
            />
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#111827]">TATA TC</h1>
            <p className="mt-0.5 text-xs font-semibold text-[#0B3B8C]">
              Société TTC Multiservice SARL
            </p>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              Gestion intelligente des engins miniers
            </p>
          </div>

          {/* Onglets Connexion / Créer un compte */}
          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-[#F3F4F6] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfo(null);
              }}
              className={`h-10 rounded-lg text-xs font-semibold transition ${
                mode === 'login' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              Se connecter
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
                setInfo(null);
              }}
              className={`h-10 rounded-lg text-xs font-semibold transition ${
                mode === 'signup' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              Créer un compte
            </button>
          </div>

          {isFirstAccountSetup && mode === 'signup' && (
            <div className="mt-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-3.5 py-2.5 text-xs text-[#1E3A8A]">
              Créez votre premier compte <strong>Administrateur</strong> pour commencer à enregistrer vos engins.
            </div>
          )}

          {pendingQrToken && (
            <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-[#FEF3C7] px-3.5 py-2.5 text-xs font-semibold text-[#92400E]">
              <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>QR code détecté : la fiche s'ouvrira après connexion.</span>
            </div>
          )}

          {info && (
            <p className="mt-4 rounded-xl bg-[#DCFCE7] px-3.5 py-2.5 text-xs font-medium text-[#166534]">
              {info}
            </p>
          )}

          <form
            onSubmit={(e) => void (mode === 'login' ? handleLogin(e) : handleSignup(e))}
            className="mt-5 space-y-3.5"
          >
            {mode === 'signup' && (
              <div>
                <label htmlFor="signup-name" className="block text-xs font-semibold text-[#374151] mb-1">
                  Nom complet
                </label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={nomComplet}
                  onChange={(e) => setNomComplet(e.target.value)}
                  placeholder="Ex. Namory Keita"
                  className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-4 text-sm text-[#111827] focus:border-[#B45309] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#374151] mb-1">
                Adresse e-mail
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="votre.email@domaine.com"
                className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-4 text-sm text-[#111827] focus:border-[#B45309] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-[#374151] mb-1">
                {mode === 'signup' ? 'Mot de passe (6 caractères min.)' : 'Mot de passe'}
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Choisissez un mot de passe' : 'Votre mot de passe'}
                className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-4 text-sm text-[#111827] focus:border-[#B45309] focus:bg-white focus:outline-none"
              />
            </div>

            {mode === 'signup' && !isSupabaseConfigured && !isFirstAccountSetup && (
              <div>
                <label htmlFor="signup-role" className="block text-xs font-semibold text-[#374151] mb-1">
                  Rôle
                </label>
                <select
                  id="signup-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as RoleUtilisateur)}
                  className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-4 text-sm font-medium text-[#111827] focus:border-[#B45309] focus:bg-white focus:outline-none"
                >
                  {(Object.keys(ROLE_LABELS) as RoleUtilisateur[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {error && (
              <p className="rounded-xl bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-[#B45309] text-sm font-semibold text-white transition hover:bg-[#92400E] disabled:opacity-60"
            >
              {loading
                ? 'Traitement...'
                : mode === 'login'
                  ? 'Se connecter'
                  : isFirstAccountSetup
                    ? 'Créer mon compte Administrateur'
                    : 'Créer mon compte et entrer'}
            </button>
          </form>
        </div>
      </div>

      {/* Pied de page discret */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 text-[11px] text-[#BFDBFE]/80">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
          {isSupabaseConfigured ? 'Connecté à Supabase' : 'Mode local hors connexion'}
        </span>
        <span aria-hidden="true">·</span>
        <span>PWA installable</span>
        <span aria-hidden="true">·</span>
        <span>STTMS-SARL</span>
      </div>
    </div>
  );
}
