import { AlertTriangle, ChevronRight, ClipboardPlus, QrCode, RefreshCw, Wrench } from 'lucide-react';
import {
  ROLE_LABELS,
  TYPE_ENGIN_LABELS,
  type AlertePanne,
  type Engin,
  type Maintenance,
  type PageId,
  type Profil,
  type SyncQueueItem,
} from '../types/domain';
import { computeMaintenanceStatus } from '../lib/db';
import { EnginPhoto } from '../components/ui/EnginPhoto';
import { EnginEtatText, formatDateFr } from '../components/ui/StateLabel';

interface AccueilViewProps {
  currentUser: Profil;
  engins: Engin[];
  alertes: AlertePanne[];
  maintenances: Maintenance[];
  syncQueue: SyncQueueItem[];
  onNavigate: (page: PageId) => void;
  onOpenEngin: (enginId: string) => void;
  onQuickSaisie: (enginId?: string, type?: 'controle' | 'panne') => void;
  onOpenScanner: () => void;
  onSyncNow: () => void;
}

export function AccueilView({
  currentUser,
  engins,
  alertes,
  maintenances,
  syncQueue,
  onNavigate,
  onOpenEngin,
  onQuickSaisie,
  onOpenScanner,
  onSyncNow,
}: AccueilViewProps) {
  const enMarche = engins.filter((e) => e.etat === 'en_marche').length;
  const aLArret = engins.filter((e) => e.etat === 'a_l_arret').length;
  const enMaintenance = engins.filter((e) => e.etat === 'en_maintenance').length;
  const openAlerts = alertes.filter((a) => a.statut !== 'resolue');
  const enginMap = new Map(engins.map((e) => [e.id, e]));
  const lateMaintenances = maintenances.filter(
    (m) => computeMaintenanceStatus(m, enginMap.get(m.enginId)) === 'en_retard'
  );
  const pendingItems = syncQueue.filter((q) => q.statut === 'en_attente' || q.statut === 'conflit');

  return (
    <div className="space-y-6">
      {/* Salutation & actions terrain principales */}
      <section className="rounded-2xl border border-[#D8DEE6] bg-white p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#4B5563]">
              {ROLE_LABELS[currentUser.role]} · {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#111827]">Bonjour, {currentUser.nomComplet.split(' ')[0]}</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:w-auto">
            <button
              type="button"
              onClick={() => onQuickSaisie(undefined, 'controle')}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#111827] px-4 text-sm font-semibold text-white hover:bg-[#1F2937] active:scale-[0.98] whitespace-nowrap"
            >
              <ClipboardPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              Nouvelle saisie
            </button>
            <button
              type="button"
              onClick={() => onQuickSaisie(undefined, 'panne')}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-4 text-sm font-semibold text-white hover:bg-[#991B1B] active:scale-[0.98] whitespace-nowrap"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              Déclarer une panne
            </button>
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#B45309] px-4 text-sm font-semibold text-white hover:bg-[#92400E] active:scale-[0.98] whitespace-nowrap"
            >
              <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
              Scanner QR
            </button>
          </div>
        </div>
      </section>

      {/* Synthèse rapide du parc */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('engins')}
          className="rounded-2xl border border-[#D8DEE6] bg-white p-4 text-left hover:border-[#111827] transition"
        >
          <div className="text-xs font-medium text-[#4B5563]">Engins suivis</div>
          <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums">
            {engins.length}
          </div>
          <div className="mt-1 text-xs text-[#15803D] font-medium tabular-nums">{enMarche} en marche</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('alertes')}
          className="rounded-2xl border border-[#D8DEE6] bg-white p-4 text-left hover:border-[#B91C1C] transition"
        >
          <div className="text-xs font-medium text-[#4B5563]">À l'arrêt / pannes</div>
          <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-[#B91C1C] tabular-nums">
            {openAlerts.length}
          </div>
          <div className="mt-1 text-xs text-[#4B5563] tabular-nums">{aLArret} engin(s) à l'arrêt</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('maintenances')}
          className="rounded-2xl border border-[#D8DEE6] bg-white p-4 text-left hover:border-[#B45309] transition"
        >
          <div className="text-xs font-medium text-[#4B5563]">Maintenances en retard</div>
          <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-[#B45309] tabular-nums">
            {lateMaintenances.length}
          </div>
          <div className="mt-1 text-xs text-[#4B5563] tabular-nums">{enMaintenance} en atelier</div>
        </button>

        <button
          type="button"
          onClick={() => (pendingItems.length > 0 ? onSyncNow() : onNavigate('tableau'))}
          className="rounded-2xl border border-[#D8DEE6] bg-white p-4 text-left hover:border-[#111827] transition"
        >
          <div className="text-xs font-medium text-[#4B5563]">File hors connexion</div>
          <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums">
            {pendingItems.length}
          </div>
          <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#4B5563]">
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            {pendingItems.length > 0 ? 'À synchroniser' : 'Tout est à jour'}
          </div>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Alertes prioritaires */}
        <section className="lg:col-span-2 rounded-2xl border border-[#D8DEE6] bg-white p-5">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E5E7EB]">
            <h3 className="text-base font-bold text-[#111827]">Alertes et priorités du jour</h3>
            <button
              type="button"
              onClick={() => onNavigate('alertes')}
              className="text-xs font-semibold text-[#B45309] hover:underline whitespace-nowrap"
            >
              Tout voir
            </button>
          </div>

          <div className="divide-y divide-[#E5E7EB]">
            {openAlerts.slice(0, 4).map((alerte) => {
              const engin = enginMap.get(alerte.enginId);
              return (
                <button
                  key={alerte.id}
                  type="button"
                  onClick={() => onOpenEngin(alerte.enginId)}
                  className="flex min-h-[64px] w-full items-center justify-between gap-4 py-3 text-left hover:bg-[#F9FAFB] -mx-2 px-2 rounded-lg transition"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                      <span className="font-mono font-bold text-[#111827] tabular-nums">
                        {engin?.numero ?? 'Engin'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#B91C1C] font-semibold">
                        {alerte.immobilise ? 'Immobilisé' : 'Panne active'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDateFr(alerte.ouverteLe)}</span>
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-[#111827] truncate">{alerte.titre}</div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#6B7280] shrink-0" aria-hidden="true" />
                </button>
              );
            })}

            {lateMaintenances.slice(0, 2).map((mnt) => {
              const engin = enginMap.get(mnt.enginId);
              return (
                <button
                  key={mnt.id}
                  type="button"
                  onClick={() => onNavigate('maintenances')}
                  className="flex min-h-[64px] w-full items-center justify-between gap-4 py-3 text-left hover:bg-[#F9FAFB] -mx-2 px-2 rounded-lg transition"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                      <span className="font-mono font-bold text-[#111827] tabular-nums">
                        {engin?.numero ?? 'Engin'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
                        <Wrench className="h-3 w-3" aria-hidden="true" />
                        Maintenance en retard
                      </span>
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-[#111827] truncate">{mnt.travaux}</div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#6B7280] shrink-0" aria-hidden="true" />
                </button>
              );
            })}

            {openAlerts.length === 0 && lateMaintenances.length === 0 && (
              <div className="py-8 text-center text-sm text-[#4B5563]">
                Aucune alerte critique ni maintenance en retard actuellement.
              </div>
            )}
          </div>
        </section>

        {/* Aperçu rapide engins */}
        <section className="rounded-2xl border border-[#D8DEE6] bg-white p-5">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E5E7EB]">
            <h3 className="text-base font-bold text-[#111827]">
              {currentUser.role === 'operateur' ? 'Mes engins affectés' : 'Accès rapide engins'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('engins')}
              className="text-xs font-semibold text-[#B45309] hover:underline whitespace-nowrap"
            >
              Liste
            </button>
          </div>

          <div className="mt-3 space-y-3">
            {engins.slice(0, 4).map((engin) => (
              <button
                key={engin.id}
                type="button"
                onClick={() => onOpenEngin(engin.id)}
                className="flex w-full items-center gap-3 rounded-xl border border-[#E5E7EB] p-2.5 text-left hover:border-[#B45309] transition"
              >
                <EnginPhoto
                  src={engin.photoUrl}
                  alt={`${engin.numero} ${engin.marque}`}
                  type={engin.type}
                  numero={engin.numero}
                  className="h-14 w-16 rounded-lg shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[#111827] tabular-nums">{engin.numero}</span>
                    <EnginEtatText etat={engin.etat} />
                  </div>
                  <div className="text-xs text-[#4B5563] truncate">
                    {TYPE_ENGIN_LABELS[engin.type]} · {engin.marque} {engin.modele}
                  </div>
                  <div className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                    Index : {engin.indexHoraireActuel.toFixed(1)} h
                  </div>
                </div>
              </button>
            ))}
            {engins.length === 0 && (
              <div className="py-6 text-center space-y-3">
                <p className="text-xs text-[#6B7280]">
                  {currentUser.role === 'operateur'
                    ? 'Aucun engin affecté à ce profil.'
                    : 'Aucun engin enregistré dans votre parc.'}
                </p>
                {(currentUser.role === 'admin' || currentUser.role === 'superviseur') && (
                  <button
                    type="button"
                    onClick={() => onNavigate('engins')}
                    className="inline-flex h-10 items-center justify-center rounded-xl bg-[#B45309] px-4 text-xs font-semibold text-white hover:bg-[#92400E]"
                  >
                    Ajouter mon premier engin
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
