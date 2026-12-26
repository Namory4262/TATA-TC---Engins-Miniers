import { useState } from 'react';
import { Lock, QrCode, ShieldCheck, Truck } from 'lucide-react';
import { ROLE_LABELS, type Profil } from '../../types/domain';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface LoginViewProps {
  profils: Profil[];
  pendingQrToken: string | null;
  onLoginSuccess: (profil: Profil) => void;
}

export function LoginView({ profils, pendingQrToken, onLoginSuccess }: LoginViewProps) {
  const [email, setEmail] = useState(profils[0]?.email ?? 'admin@tata-tc.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const activeProfils = profils.filter((p) => p.actif);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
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

      // Mode local hors connexion (IndexedDB) lorsque Supabase n'est pas encore configuré
      const match = activeProfils.find((p) => p.email.toLowerCase() === trimmedEmail);
      if (!match) {
        setError('Aucun compte actif trouvé pour cet e-mail. Choisissez un rôle ci-dessous ou contactez l\'administrateur.');
        return;
      }
      onLoginSuccess(match);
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
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Connexion obligatoire</span>
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#111827]">Accéder à votre espace</h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            {isSupabaseConfigured
              ? 'Connectez-vous avec vos identifiants Supabase TATA TC.'
              : 'Mode local actif (Supabase non relié) — sélectionnez un compte ou saisissez son e-mail.'}
          </p>

          {pendingQrToken && (
            <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-[#FEF3C7] px-3.5 py-3 text-xs font-semibold text-[#92400E]">
              <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>QR code détecté : la fiche de l'engin s'ouvrira automatiquement après connexion.</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#374151] mb-1.5">
                Adresse e-mail
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@tata-tc.com"
                className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-4 text-sm text-[#111827] focus:border-[#B45309] focus:bg-white focus:outline-none"
              />
            </div>

            {isSupabaseConfigured && (
              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#374151] mb-1.5">
                  Mot de passe
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Votre mot de passe"
                  className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-4 text-sm text-[#111827] focus:border-[#B45309] focus:bg-white focus:outline-none"
                />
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
              {loading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          {!isSupabaseConfigured && (
            <div className="mt-6 pt-5 border-t border-[#E5E7EB]">
              <div className="text-xs font-semibold text-[#4B5563] mb-3">
                Accès rapide par rôle (test local hors ligne)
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
