import { useState } from 'react';
import { Lock, QrCode, ShieldCheck, Truck, UserPlus } from 'lucide-react';
import { ROLE_LABELS, type Profil, type RoleUtilisateur } from '../../types/domain';
import { hashPassword, verifyPassword } from '../../lib/crypto';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface LoginViewProps {
  profils: Profil[];
  pendingQrToken: string | null;
  onLoginSuccess: (profil: Profil) => void;
  onRegisterLocal: (profil: Profil) => Promise<void>;
}

export function LoginView({ profils, pendingQrToken, onLoginSuccess, onRegisterLocal }: LoginViewProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [nomComplet, setNomComplet] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<RoleUtilisateur>('admin');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const activeProfils = profils.filter((p) => p.actif);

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

      // Mode local hors connexion (IndexedDB)
      const match = activeProfils.find((p) => p.email.toLowerCase() === trimmedEmail);
      if (!match) {
        setError('Ce compte n\'existe pas encore. Cliquez sur l\'onglet « Créer un compte » ci-dessus pour vous inscrire, ou utilisez un accès rapide ci-dessous.');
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
        await supabase.from('profils').upsert({
          id: data.user.id,
          nom_complet: trimmedName,
          email: trimmedEmail,
          role: 'operateur',
          actif: true,
        });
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

      // Mode local (IndexedDB) : création de compte avec mot de passe haché PBKDF2
      if (profils.some((p) => p.email.toLowerCase() === trimmedEmail)) {
        setError('Un compte existe déjà avec cette adresse e-mail. Passez à l\'onglet « Se connecter ».');
        return;
      }

      const passwordHash = await hashPassword(password);
      const newProfil: Profil = {
        id: crypto.randomUUID(),
        nomComplet: trimmedName,
        email: trimmedEmail,
        role,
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
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col lg:flex-row">
      <div className="relative lg:w-1/2 bg-[#111827] text-white flex flex-col justify-between p-6 sm:p-10 overflow-hidden">
        <div className="flex items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D97706] text-[#111827]">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight">TATA TC</span>
          </div>
          <PWAInstallButton compact />
        </div>

        <div className="relative z-10 my-10 lg:my-0 max-w-lg">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
            Gestion intelligente des engins miniers
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#D1D5DB] leading-relaxed">
            Suivez votre parc, enregistrez les contrôles et pannes même sans réseau, scannez les étiquettes QR et exportez vos rapports PDF et Excel en un geste.
          </p>

          <div className="mt-8 overflow-hidden rounded-2xl border border-white/10">
            <img
              src="/src/assets/images/mining_dump_truck_1798310139390.jpg"
              alt="Camion minier TATA TC sur piste de carrière"
              referrerPolicy="no-referrer"
              className="aspect-[16/9] w-full object-cover"
            />
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-4 text-xs text-[#9CA3AF]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
            Droits par rôle (RLS)
          </span>
          <span aria-hidden="true">·</span>
          <span>Mode hors connexion IndexedDB</span>
          <span aria-hidden="true">·</span>
          <span>PWA installable</span>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-2xl border border-[#D8DEE6] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B45309]">
            {mode === 'login' ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{isSupabaseConfigured ? 'Espace sécurisé Supabase' : 'Mode local hors connexion'}</span>
          </div>

          {/* Sélecteur Connexion / Créer un compte */}
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#F3F4F6] p-1">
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

          <h2 className="mt-5 text-2xl font-bold text-[#111827]">
            {mode === 'login' ? 'Accéder à votre espace' : 'Créer votre compte'}
          </h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            {mode === 'login'
              ? isSupabaseConfigured
                ? 'Connectez-vous avec votre e-mail et votre mot de passe Supabase.'
                : 'Connectez-vous avec votre compte, ou cliquez sur un rôle d\'essai ci-dessous.'
              : isSupabaseConfigured
                ? 'Inscrivez-vous avec votre adresse e-mail professionnelle.'
                : 'Votre compte est enregistré dans cet appareil avec un mot de passe protégé.'}
          </p>

          {pendingQrToken && (
            <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-[#FEF3C7] px-3.5 py-3 text-xs font-semibold text-[#92400E]">
              <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>QR code détecté : la fiche de l'engin s'ouvrira automatiquement après connexion.</span>
            </div>
          )}

          {info && (
            <p className="mt-4 rounded-xl bg-[#DCFCE7] px-3.5 py-2.5 text-xs font-medium text-[#166534]">
              {info}
            </p>
          )}

          <form
            onSubmit={(e) => void (mode === 'login' ? handleLogin(e) : handleSignup(e))}
            className="mt-5 space-y-4"
          >
            {mode === 'signup' && (
              <div>
                <label htmlFor="signup-name" className="block text-xs font-semibold text-[#374151] mb-1.5">
                  Nom complet
                </label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={nomComplet}
                  onChange={(e) => setNomComplet(e.target.value)}
                  placeholder="Ex. Mamadou Keita"
                  className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-4 text-sm text-[#111827] focus:border-[#B45309] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#374151] mb-1.5">
                Adresse e-mail
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-4 text-sm text-[#111827] focus:border-[#B45309] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-[#374151] mb-1.5">
                {mode === 'signup'
                  ? 'Mot de passe (6 caractères minimum)'
                  : isSupabaseConfigured
                    ? 'Mot de passe'
                    : 'Mot de passe (requis si compte créé)'}
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required={mode === 'signup' || isSupabaseConfigured}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Choisissez un mot de passe' : 'Votre mot de passe'}
                className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-4 text-sm text-[#111827] focus:border-[#B45309] focus:bg-white focus:outline-none"
              />
            </div>

            {mode === 'signup' && !isSupabaseConfigured && (
              <div>
                <label htmlFor="signup-role" className="block text-xs font-semibold text-[#374151] mb-1.5">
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
                  : 'Créer mon compte et entrer'}
            </button>
          </form>

          {!isSupabaseConfigured && mode === 'login' && (
            <div className="mt-6 pt-5 border-t border-[#E5E7EB]">
              <div className="text-xs font-semibold text-[#4B5563] mb-3">
                Ou entrer directement en mode test (sans mot de passe)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {activeProfils.slice(0, 4).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onLoginSuccess(p)}
                    className="min-h-[52px] rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-3 py-2 text-left transition hover:border-[#B45309] hover:bg-white"
                  >
                    <div className="text-xs font-bold text-[#111827] truncate">{ROLE_LABELS[p.role]}</div>
                    <div className="text-[11px] text-[#4B5563] truncate">{p.nomComplet}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
