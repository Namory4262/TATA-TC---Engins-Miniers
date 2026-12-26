import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  ClipboardPlus,
  FileSpreadsheet,
  History,
  Home,
  LogOut,
  Menu,
  QrCode,
  RefreshCw,
  Truck,
  Users,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { ROLE_LABELS, type PageId, type Profil } from '../../types/domain';
import { useOnlineStatus } from '../../lib/pwa';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

import { BrandLogo } from '../ui/BrandLogo';

interface AppShellProps {
  currentUser: Profil;
  activePage: PageId;
  customLogoUrl?: string | null;
  pendingSyncCount: number;
  conflictCount: number;
  openAlertsCount: number;
  onNavigate: (page: PageId) => void;
  onOpenScanner: () => void;
  onSyncNow: () => void;
  onLogout: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: PageId; label: string; shortLabel: string; icon: typeof Home }[] = [
  { id: 'accueil', label: 'Accueil', shortLabel: 'Accueil', icon: Home },
  { id: 'tableau', label: 'Tableau de bord', shortLabel: 'Tableau', icon: BarChart3 },
  { id: 'engins', label: 'Engins', shortLabel: 'Engins', icon: Truck },
  { id: 'nouvelle_saisie', label: 'Nouvelle saisie', shortLabel: 'Saisie', icon: ClipboardPlus },
  { id: 'alertes', label: 'Alertes pannes', shortLabel: 'Alertes', icon: AlertTriangle },
  { id: 'maintenances', label: 'Maintenances', shortLabel: 'Maint.', icon: Wrench },
  { id: 'nouvelle_maintenance', label: 'Nouvelle maintenance', shortLabel: 'Planifier', icon: CalendarClock },
  { id: 'historique', label: 'Historique', shortLabel: 'Histo.', icon: History },
  { id: 'rapports', label: 'Rapports', shortLabel: 'Rapports', icon: FileSpreadsheet },
  { id: 'utilisateurs', label: 'Utilisateurs & Sync', shortLabel: 'Admin', icon: Users },
];

export function AppShell({
  currentUser,
  activePage,
  customLogoUrl,
  pendingSyncCount,
  conflictCount,
  openAlertsCount,
  onNavigate,
  onOpenScanner,
  onSyncNow,
  onLogout,
  children,
}: AppShellProps) {
  const isOnline = useOnlineStatus();
  const [moreOpen, setMoreOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => {
    if (item.id === 'utilisateurs' && currentUser.role !== 'admin') return false;
    if (item.id === 'nouvelle_maintenance' && currentUser.role === 'operateur') return false;
    return true;
  });

  const handleNav = (page: PageId) => {
    setMoreOpen(false);
    onNavigate(page);
  };

  const activeTitle =
    activePage === 'fiche_engin'
      ? 'Fiche engin'
      : (NAV_ITEMS.find((i) => i.id === activePage)?.label ?? 'TATA TC');

  const mobileTabs: { id: PageId; label: string; icon: typeof Home }[] = [
    { id: 'accueil', label: 'Accueil', icon: Home },
    { id: 'engins', label: 'Engins', icon: Truck },
    { id: 'nouvelle_saisie', label: 'Saisie', icon: ClipboardPlus },
    { id: 'tableau', label: 'Tableau', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col lg:flex-row">
      {/* Sidebar bureau */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 bg-[#111827] text-white z-30">
        <div className="flex h-16 items-center gap-3 px-5 border-b border-white/10">
          <BrandLogo customLogoUrl={customLogoUrl} sizeClass="h-10 w-10" roundedClass="rounded-full" />
          <div className="leading-tight">
            <div className="font-display text-base font-bold tracking-tight whitespace-nowrap">TATA TC</div>
            <div className="text-[10px] text-[#9CA3AF] tracking-wide whitespace-nowrap">STTMS-SARL</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navigation principale">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive =
              activePage === item.id || (item.id === 'engins' && activePage === 'fiche_engin');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3.5 text-sm font-medium transition whitespace-nowrap ${
                  isActive
                    ? 'bg-[#D97706] text-[#111827] font-semibold'
                    : 'text-[#D1D5DB] hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'alertes' && openAlertsCount > 0 && (
                  <span className={`font-mono text-xs tabular-nums ${isActive ? 'text-[#111827]' : 'text-[#FCA5A5]'}`}>
                    {openAlertsCount}
                  </span>
                )}
                {item.id === 'utilisateurs' && pendingSyncCount + conflictCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#FCD34D]">
                    {pendingSyncCount + conflictCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-3">
          <div className="px-1">
            <div className="text-sm font-semibold text-white truncate">{currentUser.nomComplet}</div>
            <div className="text-xs text-[#9CA3AF] truncate">
              {ROLE_LABELS[currentUser.role]} · {currentUser.email}
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/15 text-xs font-semibold text-[#E5E7EB] hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Contenu principal */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* En-tête compact (≤ 56px mobile, respecte la limite des 15% de barres fixes) */}
        <header className="no-print sticky top-0 z-20 flex h-14 lg:h-16 items-center justify-between gap-4 border-b border-[#D8DEE6] bg-white/95 backdrop-blur-sm px-4 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              customLogoUrl={customLogoUrl}
              sizeClass="h-8 w-8 lg:hidden"
              roundedClass="rounded-full"
            />
            <span className="lg:hidden font-display text-base font-bold text-[#111827] whitespace-nowrap shrink-0">
              TATA TC
            </span>
            <span className="lg:hidden text-[#9CA3AF]" aria-hidden="true">/</span>
            <h1 className="text-base lg:text-lg font-bold text-[#111827] truncate">{activeTitle}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#B45309] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#92400E] whitespace-nowrap shrink-0"
            >
              <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Scanner QR</span>
              <span className="sm:hidden">QR</span>
            </button>
          </div>
        </header>

        {/* Bandeau réseau / file de synchronisation (affiché uniquement si hors ligne ou file active) */}
        {(!isOnline || pendingSyncCount > 0 || conflictCount > 0) && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#F59E0B]/40 bg-[#FEF3C7] px-4 lg:px-8 py-2 text-xs text-[#92400E]">
            <div className="flex items-center gap-2 font-semibold">
              {!isOnline ? <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" /> : <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />}
              <span>
                {!isOnline
                  ? 'Mode hors connexion actif — vos saisies sont enregistrées dans l\'appareil.'
                  : `${pendingSyncCount} élément(s) en attente · ${conflictCount} conflit(s) à vérifier.`}
              </span>
            </div>
            {isOnline && (pendingSyncCount > 0 || conflictCount > 0) && (
              <button
                type="button"
                onClick={onSyncNow}
                className="font-semibold underline underline-offset-2 hover:text-[#78350F] whitespace-nowrap"
              >
                Synchroniser maintenant
              </button>
            )}
          </div>
        )}

        {/* Zone principale scrollable */}
        <main className="flex-1 px-4 py-5 pb-24 lg:px-8 lg:py-7 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Barre de navigation basse mobile (64px) */}
      <nav
        aria-label="Navigation mobile"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 items-center h-16 pb-safe border-t border-[#D8DEE6] bg-white/95 backdrop-blur-md"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            activePage === tab.id || (tab.id === 'engins' && activePage === 'fiche_engin');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNav(tab.id)}
              className={`flex flex-col items-center justify-center min-h-[48px] transition ${
                isActive ? 'text-[#B45309]' : 'text-[#4B5563]'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="mt-0.5 text-[10px] font-semibold whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex flex-col items-center justify-center min-h-[48px] text-[#4B5563]"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
          <span className="mt-0.5 text-[10px] font-semibold whitespace-nowrap">Plus</span>
        </button>
      </nav>

      {/* Tiroir mobile "Plus" */}
      {moreOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-50 flex items-end bg-black/60">
          <div className="w-full max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-5 pb-8">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D1D5DB]" />
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div>
                <div className="text-sm font-bold text-[#111827]">{currentUser.nomComplet}</div>
                <div className="text-xs text-[#4B5563]">{ROLE_LABELS[currentUser.role]}</div>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Fermer le menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#374151] hover:bg-[#F3F4F6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 divide-y divide-[#F3F4F6]">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`flex min-h-[52px] w-full items-center justify-between px-2 text-left text-sm font-semibold ${
                      isActive ? 'text-[#B45309]' : 'text-[#111827]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      {item.label}
                    </span>
                    {item.id === 'alertes' && openAlertsCount > 0 && (
                      <span className="font-mono text-xs font-bold text-[#B91C1C] tabular-nums">
                        {openAlertsCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onLogout();
              }}
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] text-sm font-semibold text-[#B91C1C]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Déconnexion
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
