import { useState } from 'react';
import { CheckCircle2, Mail, RefreshCw, RotateCcw, Shield, UserPlus } from 'lucide-react';
import {
  EVENEMENT_EMAIL_LABELS,
  ROLE_LABELS,
  type Engin,
  type EnginAffectation,
  type JournalEmail,
  type Profil,
  type RegleAlerteEmail,
  type RoleUtilisateur,
  type SyncQueueItem,
} from '../types/domain';
import { isSupabaseConfigured } from '../lib/supabase';
import { formatDateFr } from '../components/ui/StateLabel';

interface UtilisateursViewProps {
  profils: Profil[];
  engins: Engin[];
  affectations: EnginAffectation[];
  reglesEmail: RegleAlerteEmail[];
  journauxEmail: JournalEmail[];
  syncQueue: SyncQueueItem[];
  onAddUser: (payload: { nomComplet: string; email: string; role: RoleUtilisateur; telephone?: string }) => Promise<void>;
  onChangeRole: (profil: Profil, role: RoleUtilisateur) => Promise<void>;
  onToggleAffectation: (enginId: string, utilisateurId: string) => Promise<void>;
  onUpdateRegleEmail: (regle: RegleAlerteEmail) => Promise<void>;
  onSyncNow: () => Promise<void>;
  onResolveConflict: (item: SyncQueueItem, choice: 'local' | 'serveur') => Promise<void>;
  onResetLocalData: () => Promise<void>;
}

export function UtilisateursView({
  profils,
  engins,
  affectations,
  reglesEmail,
  journauxEmail,
  syncQueue,
  onAddUser,
  onChangeRole,
  onToggleAffectation,
  onUpdateRegleEmail,
  onSyncNow,
  onResolveConflict,
  onResetLocalData,
}: UtilisateursViewProps) {
  const [tab, setTab] = useState<'users' | 'emails' | 'sync' | 'config'>('users');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<RoleUtilisateur>('operateur');
  const [telephone, setTelephone] = useState('');

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom.trim() || !email.trim()) return;
    await onAddUser({
      nomComplet: nom.trim(),
      email: email.trim().toLowerCase(),
      role,
      telephone: telephone.trim() || undefined,
    });
    setNom('');
    setEmail('');
    setTelephone('');
  };

  const pendingSync = syncQueue.filter((q) => q.statut !== 'synchronise');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5 p-1 bg-[#E5E7EB]/70 rounded-xl w-fit">
        {[
          { id: 'users' as const, label: 'Utilisateurs & rôles' },
          { id: 'emails' as const, label: 'Alertes e-mail' },
          { id: 'sync' as const, label: `File hors ligne (${pendingSync.length})` },
          { id: 'config' as const, label: 'Supabase & limites' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition whitespace-nowrap ${
              tab === t.id ? 'bg-white text-[#111827] shadow-sm' : 'text-[#4B5563]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Utilisateurs & rôles */}
      {tab === 'users' && (
        <div className="space-y-6">
          <form onSubmit={(e) => void handleCreateUser(e)} className="rounded-2xl border border-[#D8DEE6] bg-white p-5">
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
              Ajouter un utilisateur
            </h3>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="Nom complet"
                className="h-11 rounded-xl border border-[#D8DEE6] px-3 text-sm"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="E-mail professionnel"
                className="h-11 rounded-xl border border-[#D8DEE6] px-3 text-sm"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as RoleUtilisateur)}
                className="h-11 rounded-xl border border-[#D8DEE6] bg-white px-3 text-sm"
              >
                {(Object.keys(ROLE_LABELS) as RoleUtilisateur[]).map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
              <button
                type="submit"
                className="h-11 rounded-xl bg-[#B45309] px-4 text-sm font-semibold text-white hover:bg-[#92400E]"
              >
                Ajouter
              </button>
            </div>
          </form>

          <div className="rounded-2xl border border-[#D8DEE6] bg-white divide-y divide-[#E5E7EB]">
            {profils.map((p) => {
              const userEngins = affectations
                .filter((a) => a.utilisateurId === p.id && !a.dateFin)
                .map((a) => a.enginId);
              return (
                <div key={p.id} className="p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-[#111827]">{p.nomComplet}</div>
                      <div className="text-xs text-[#4B5563]">
                        {p.email}{p.telephone ? ` · ${p.telephone}` : ''}
                      </div>
                    </div>
                    <select
                      aria-label={`Rôle de ${p.nomComplet}`}
                      value={p.role}
                      onChange={(e) => void onChangeRole(p, e.target.value as RoleUtilisateur)}
                      className="h-10 rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-3 text-xs font-semibold text-[#111827]"
                    >
                      {(Object.keys(ROLE_LABELS) as RoleUtilisateur[]).map((r) => (
                        <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                      ))}
                    </select>
                  </div>

                  {p.role === 'operateur' && (
                    <div className="pt-2 border-t border-[#F3F4F6]">
                      <div className="text-[11px] font-semibold text-[#4B5563] mb-2">
                        Engins affectés à cet opérateur (droit d'accès RLS)
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {engins.map((e) => {
                          const assigned = userEngins.includes(e.id);
                          return (
                            <button
                              key={e.id}
                              type="button"
                              onClick={() => void onToggleAffectation(e.id, p.id)}
                              className={`min-h-[34px] rounded-lg border px-2.5 font-mono text-xs font-semibold transition ${
                                assigned
                                  ? 'border-[#B45309] bg-[#FEF3C7] text-[#92400E]'
                                  : 'border-[#D8DEE6] bg-white text-[#4B5563]'
                              }`}
                            >
                              {e.numero}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Alertes e-mail */}
      {tab === 'emails' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#D8DEE6] bg-white divide-y divide-[#E5E7EB]">
            {reglesEmail.map((regle) => (
              <div key={regle.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                    <span className="text-sm font-bold text-[#111827]">
                      {EVENEMENT_EMAIL_LABELS[regle.evenement]}
                    </span>
                  </div>
                  <input
                    type="text"
                    defaultValue={regle.destinataires.join(', ')}
                    onBlur={(e) => {
                      const list = e.target.value
                        .split(',')
                        .map((x) => x.trim())
                        .filter(Boolean);
                      void onUpdateRegleEmail({ ...regle, destinataires: list, modifieLe: new Date().toISOString() });
                    }}
                    placeholder="emails séparés par des virgules"
                    className="mt-2 h-10 w-full max-w-lg rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] px-3 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void onUpdateRegleEmail({ ...regle, actif: !regle.actif, modifieLe: new Date().toISOString() })
                  }
                  className={`h-10 rounded-xl px-4 text-xs font-semibold whitespace-nowrap ${
                    regle.actif ? 'bg-[#15803D] text-white' : 'bg-[#E5E7EB] text-[#374151]'
                  }`}
                >
                  {regle.actif ? 'Actif' : 'Désactivé'}
                </button>
              </div>
            ))}
          </div>

          <section className="rounded-2xl border border-[#D8DEE6] bg-white p-5">
            <h3 className="text-sm font-bold text-[#111827] mb-3">Journal des envois récents</h3>
            <div className="divide-y divide-[#E5E7EB]">
              {journauxEmail.map((j) => (
                <div key={j.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-[#111827]">{j.sujet}</div>
                    <div className="text-[#4B5563]">
                      {j.destinataires.join(', ')} · {formatDateFr(j.creeLe)}
                    </div>
                  </div>
                  <span className="font-semibold text-[#B45309]">
                    {j.statut === 'envoye' ? 'Envoyé' : j.statut === 'simulation' ? 'Prêt (Edge Function)' : j.statut}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* File hors ligne */}
      {tab === 'sync' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#D8DEE6] bg-white p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#111827]">Synchronisation et conflits</h3>
              <p className="text-xs text-[#4B5563]">
                Chaque saisie possède une clé unique client empêchant tout doublon lors du retour réseau.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onSyncNow()}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#B45309] px-4 text-xs font-semibold text-white hover:bg-[#92400E]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Lancer la synchronisation
            </button>
          </div>

          <div className="rounded-2xl border border-[#D8DEE6] bg-white divide-y divide-[#E5E7EB]">
            {syncQueue.map((item) => (
              <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#4B5563]">
                    <span className="font-mono font-bold text-[#111827]">{item.enginNumero}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateFr(item.creeLe)}</span>
                    {item.aPhoto && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Photo jointe</span>
                      </>
                    )}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#111827]">{item.resume}</div>
                  {item.messageErreur && (
                    <div className="mt-1 text-xs text-[#B91C1C]">{item.messageErreur}</div>
                  )}
                </div>

                {item.statut === 'conflit' ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void onResolveConflict(item, 'local')}
                      className="h-9 rounded-lg bg-[#B45309] px-3 text-xs font-semibold text-white"
                    >
                      Garder version terrain
                    </button>
                    <button
                      type="button"
                      onClick={() => void onResolveConflict(item, 'serveur')}
                      className="h-9 rounded-lg border border-[#D8DEE6] px-3 text-xs font-semibold text-[#111827]"
                    >
                      Garder serveur
                    </button>
                  </div>
                ) : (
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold ${item.statut === 'synchronise' ? 'text-[#15803D]' : 'text-[#B45309]'}`}>
                    {item.statut === 'synchronise' && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                    {item.statut === 'synchronise' ? 'Synchronisé' : 'En attente d\'envoi'}
                  </span>
                )}
              </div>
            ))}
            {syncQueue.length === 0 && (
              <div className="p-10 text-center text-sm text-[#4B5563]">
                Aucune opération en attente. Tout est synchronisé.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Supabase & offres gratuites */}
      {tab === 'config' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#D8DEE6] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#111827]">État de la connexion Supabase</h3>
            </div>
            <p className="text-sm text-[#374151]">
              {isSupabaseConfigured
                ? 'Connecté à votre projet Supabase via VITE_SUPABASE_URL.'
                : 'Mode local IndexedDB actif. Pour relier Supabase, définissez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY puis exécutez supabase/schema.sql et supabase/rls_policies.sql.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[#D8DEE6] bg-white p-5">
              <h4 className="text-sm font-bold text-[#111827]">Supabase Free</h4>
              <p className="mt-2 text-xs text-[#4B5563] leading-relaxed">
                500 Mo PostgreSQL, 1 Go stockage photos. Mise en pause automatique après 7 jours d'inactivité. La compression photo client est activée (~200 Ko/photo).
              </p>
            </div>
            <div className="rounded-2xl border border-[#D8DEE6] bg-white p-5">
              <h4 className="text-sm font-bold text-[#111827]">Cloudflare Pages Free</h4>
              <p className="mt-2 text-xs text-[#4B5563] leading-relaxed">
                Bande passante illimitée, HTTPS automatique requis pour la PWA et la caméra QR. Limite : 500 builds/mois.
              </p>
            </div>
            <div className="rounded-2xl border border-[#D8DEE6] bg-white p-5">
              <h4 className="text-sm font-bold text-[#111827]">Resend Free (e-mails)</h4>
              <p className="mt-2 text-xs text-[#4B5563] leading-relaxed">
                3 000 e-mails/mois et 100 e-mails/jour. Clé API placée exclusivement dans les secrets Edge Function Supabase.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#D8DEE6] bg-white p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-[#111827]">Réinitialiser la base locale de démonstration</h4>
              <p className="text-xs text-[#4B5563]">Recharge les 8 engins, saisies et maintenances d'exemple dans IndexedDB.</p>
            </div>
            <button
              type="button"
              onClick={() => void onResetLocalData()}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D8DEE6] px-4 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Réinitialiser
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
