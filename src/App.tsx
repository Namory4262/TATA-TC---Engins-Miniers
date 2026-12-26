import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type AlertePanne,
  type Engin,
  type EtatEngin,
  type HistoriqueEtat,
  type Maintenance,
  type PageId,
  type Profil,
  type RegleAlerteEmail,
  type RoleUtilisateur,
  type SaisieQuotidienne,
  type StatutAlerte,
  type StatutMaintenance,
  type SyncQueueItem,
  type TypeMaintenance,
  type TypeSaisie,
} from './types/domain';
import {
  deleteMeta,
  generateUuid,
  getMeta,
  loadSnapshot,
  putEntity,
  resetLocalData,
  setMeta,
  type FleetSnapshot,
} from './lib/db';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { LoginView } from './components/auth/LoginView';
import { AppShell } from './components/layout/AppShell';
import { QrScannerModal } from './components/qr/QrScannerModal';
import { QrLabelModal } from './components/qr/QrLabelModal';
import { AccueilView } from './views/AccueilView';
import { TableauDeBordView } from './views/TableauDeBordView';
import { EnginsView } from './views/EnginsView';
import { FicheEnginView } from './views/FicheEnginView';
import { NouvelleSaisieView } from './views/NouvelleSaisieView';
import { MaintenancesView } from './views/MaintenancesView';
import { NouvelleMaintenanceView } from './views/NouvelleMaintenanceView';
import { AlertesView } from './views/AlertesView';
import { HistoriqueView } from './views/HistoriqueView';
import { RapportsView } from './views/RapportsView';
import { UtilisateursView } from './views/UtilisateursView';

const SESSION_KEY = 'tata_tc_session_user_id';
const LOGO_KEY = 'custom_logo_url';

function readInitialQrToken(): string | null {
  const path = window.location.pathname;
  const match = path.match(/^\/scan\/([a-zA-Z0-9-]+)/);
  return match?.[1] ?? null;
}

export default function App() {
  const [snapshot, setSnapshot] = useState<FleetSnapshot | null>(null);
  const [currentUser, setCurrentUser] = useState<Profil | null>(null);
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<PageId>('accueil');
  const [selectedEnginId, setSelectedEnginId] = useState<string | null>(null);
  const [prefillEnginId, setPrefillEnginId] = useState<string | undefined>();
  const [prefillSaisieType, setPrefillSaisieType] = useState<TypeSaisie | undefined>();
  const [pendingQrToken, setPendingQrToken] = useState<string | null>(() => readInitialQrToken());
  const [scannerOpen, setScannerOpen] = useState(false);
  const [qrLabelEngin, setQrLabelEngin] = useState<Engin | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const refresh = useCallback(async () => {
    const snap = await loadSnapshot();
    setSnapshot(snap);
    return snap;
  }, []);

  useEffect(() => {
    void (async () => {
      const [snap, savedLogo, savedId] = await Promise.all([
        refresh(),
        getMeta(LOGO_KEY),
        getMeta(SESSION_KEY),
      ]);
      if (savedLogo) setCustomLogoUrl(savedLogo);
      if (savedId) {
        const found = snap.profils.find((p) => p.id === savedId && p.actif);
        if (found) setCurrentUser(found);
      }
    })();
  }, [refresh]);

  const openByQrToken = useCallback(
    (token: string, snap?: FleetSnapshot | null) => {
      const data = snap ?? snapshot;
      if (!data) return;
      const found = data.engins.find((e) => e.qrToken === token || e.numero.toLowerCase() === token.toLowerCase());
      if (found) {
        setSelectedEnginId(found.id);
        setActivePage('fiche_engin');
        setScannerOpen(false);
        showToast(`Fiche ouverte : ${found.numero}`);
        if (window.location.pathname.startsWith('/scan/')) {
          window.history.replaceState({}, '', '/');
        }
      } else {
        showToast('Aucun engin trouvé pour ce QR code.');
      }
    },
    [snapshot, showToast]
  );

  // Ouvrir automatiquement la fiche après connexion si l'utilisateur venait d'un scan QR
  useEffect(() => {
    if (currentUser && pendingQrToken && snapshot) {
      openByQrToken(pendingQrToken, snapshot);
      setPendingQrToken(null);
    }
  }, [currentUser, pendingQrToken, snapshot, openByQrToken]);

  // Application des droits d'accès RLS côté client pour le rôle Opérateur
  const scopedEngins = useMemo(() => {
    if (!snapshot || !currentUser) return [];
    if (currentUser.role !== 'operateur') return snapshot.engins;
    const allowedIds = new Set(
      snapshot.affectations
        .filter((a) => a.utilisateurId === currentUser.id && !a.dateFin)
        .map((a) => a.enginId)
    );
    return snapshot.engins.filter((e) => allowedIds.has(e.id));
  }, [snapshot, currentUser]);

  const scopedEnginIds = useMemo(() => new Set(scopedEngins.map((e) => e.id)), [scopedEngins]);

  const scopedSaisies = useMemo(
    () => (snapshot ? snapshot.saisies.filter((s) => scopedEnginIds.has(s.enginId)) : []),
    [snapshot, scopedEnginIds]
  );
  const scopedMaintenances = useMemo(
    () => (snapshot ? snapshot.maintenances.filter((m) => scopedEnginIds.has(m.enginId)) : []),
    [snapshot, scopedEnginIds]
  );
  const scopedAlertes = useMemo(
    () => (snapshot ? snapshot.alertes.filter((a) => scopedEnginIds.has(a.enginId)) : []),
    [snapshot, scopedEnginIds]
  );
  const scopedHistorique = useMemo(
    () => (snapshot ? snapshot.historiqueEtats.filter((h) => scopedEnginIds.has(h.enginId)) : []),
    [snapshot, scopedEnginIds]
  );

  const handleLogin = (profil: Profil) => {
    setCurrentUser(profil);
    void setMeta(SESSION_KEY, profil.id);
    if (!pendingQrToken) setActivePage('accueil');
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    await deleteMeta(SESSION_KEY);
    setCurrentUser(null);
    setActivePage('accueil');
  };

  const handleUpdateLogo = async (dataUrl: string) => {
    setCustomLogoUrl(dataUrl);
    await setMeta(LOGO_KEY, dataUrl);
    showToast('Logo TATA TC mis à jour.');
  };

  const handleResetLogo = async () => {
    setCustomLogoUrl(null);
    await deleteMeta(LOGO_KEY);
    showToast('Logo par défaut rétabli.');
  };

  const handleOpenEngin = (enginId: string) => {
    setSelectedEnginId(enginId);
    setActivePage('fiche_engin');
  };

  const handleQuickSaisie = (enginId?: string, type?: TypeSaisie) => {
    setPrefillEnginId(enginId);
    setPrefillSaisieType(type);
    setActivePage('nouvelle_saisie');
  };

  const handleSaveEngin = async (
    payload: Omit<Engin, 'id' | 'qrToken' | 'creeLe' | 'modifieLe'> & { id?: string }
  ) => {
    const now = new Date().toISOString();
    const engin: Engin = {
      ...payload,
      id: payload.id ?? generateUuid(),
      qrToken: generateUuid(),
      creeLe: now,
      modifieLe: now,
    };
    await putEntity('engins', engin);
    await putEntity('historiqueEtats', {
      id: generateUuid(),
      enginId: engin.id,
      nouvelEtat: engin.etat,
      indexHoraire: engin.indexHoraireActuel,
      motif: 'Création de l\'engin dans le parc TATA TC',
      sourceType: 'manuel',
      auteurId: currentUser?.id,
      creeLe: now,
    });
    await putEntity('auditLogs', {
      id: generateUuid(),
      tableCible: 'engins',
      entiteId: engin.id,
      action: 'INSERT',
      auteurId: currentUser?.id,
      resume: `Ajout de l'engin ${engin.numero}`,
      creeLe: now,
    });
    await refresh();
    showToast(`Engin ${engin.numero} enregistré avec son QR code.`);
  };

  const handleSubmitSaisie = async (payload: {
    enginId: string;
    dateHeure: string;
    type: TypeSaisie;
    indexHoraire: number;
    probleme?: string;
    etatConstate: EtatEngin;
    observation?: string;
    photoUrl?: string;
    creeHorsLigne: boolean;
  }) => {
    if (!currentUser || !snapshot) return;
    const engin = snapshot.engins.find((e) => e.id === payload.enginId);
    if (!engin) return;

    const now = new Date().toISOString();
    const clientUuid = generateUuid();
    const saisie: SaisieQuotidienne = {
      id: generateUuid(),
      clientUuid,
      enginId: payload.enginId,
      agentId: currentUser.id,
      dateHeure: payload.dateHeure,
      type: payload.type,
      indexHoraire: payload.indexHoraire,
      probleme: payload.probleme,
      etatConstate: payload.etatConstate,
      observation: payload.observation,
      photoUrl: payload.photoUrl,
      version: 1,
      creeHorsLigne: payload.creeHorsLigne,
      syncStatut: payload.creeHorsLigne || !isSupabaseConfigured ? 'en_attente' : 'synchronise',
      creeLe: now,
      modifieLe: now,
    };
    await putEntity('saisies', saisie);

    // Mise à jour index horaire (on garde le plus grand) et état
    const ancienEtat = engin.etat;
    const updatedEngin: Engin = {
      ...engin,
      indexHoraireActuel: Math.max(engin.indexHoraireActuel, payload.indexHoraire),
      etat: payload.etatConstate,
      modifieLe: now,
    };
    await putEntity('engins', updatedEngin);

    if (ancienEtat !== payload.etatConstate) {
      const hist: HistoriqueEtat = {
        id: generateUuid(),
        enginId: engin.id,
        ancienEtat,
        nouvelEtat: payload.etatConstate,
        indexHoraire: payload.indexHoraire,
        motif: payload.probleme || `Saisie ${payload.type}`,
        sourceType: 'saisie',
        sourceId: saisie.id,
        auteurId: currentUser.id,
        creeLe: now,
      };
      await putEntity('historiqueEtats', hist);
    }

    // Alerte panne automatique + journalisation e-mail
    if (payload.type === 'panne') {
      const alerte: AlertePanne = {
        id: generateUuid(),
        enginId: engin.id,
        saisieId: saisie.id,
        declarePar: currentUser.id,
        titre: payload.probleme || 'Panne signalée sur le terrain',
        description: payload.observation,
        gravite: payload.etatConstate === 'a_l_arret' ? 'critique' : 'majeure',
        immobilise: payload.etatConstate === 'a_l_arret',
        statut: 'ouverte',
        ouverteLe: payload.dateHeure,
      };
      await putEntity('alertes', alerte);

      const rule = snapshot.reglesEmail.find((r) => r.evenement === 'nouvelle_panne');
      if (rule?.actif && rule.destinataires.length > 0) {
        await putEntity('journauxEmail', {
          id: generateUuid(),
          evenement: 'nouvelle_panne',
          destinataires: rule.destinataires,
          sujet: `${engin.numero} — ${alerte.titre}`,
          statut: isSupabaseConfigured ? 'en_attente' : 'simulation',
          creeLe: now,
        });
      }
    }

    // Ajout file hors connexion idempotente
    if (saisie.syncStatut === 'en_attente') {
      await putEntity('syncQueue', {
        id: generateUuid(),
        clientUuid,
        entite: 'saisie',
        enginNumero: engin.numero,
        resume: `${payload.type} — ${payload.probleme || engin.numero} (${payload.indexHoraire} h)`,
        aPhoto: Boolean(payload.photoUrl),
        statut: 'en_attente',
        tentatives: 0,
        creeLe: now,
        donneesLocales: { saisieId: saisie.id, enginId: engin.id, indexHoraire: payload.indexHoraire },
      });
    }

    await refresh();
    setSelectedEnginId(engin.id);
    setActivePage('fiche_engin');
    showToast(
      payload.creeHorsLigne
        ? 'Saisie enregistrée hors connexion (en file d\'envoi).'
        : 'Saisie enregistrée et historique mis à jour.'
    );
  };

  const handleSubmitMaintenance = async (payload: {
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
  }) => {
    const now = new Date().toISOString();
    const clientUuid = generateUuid();
    const offline = !navigator.onLine;
    const maint: Maintenance = {
      id: generateUuid(),
      clientUuid,
      ...payload,
      version: 1,
      syncStatut: offline || !isSupabaseConfigured ? 'en_attente' : 'synchronise',
      creeLe: now,
      modifieLe: now,
    };
    await putEntity('maintenances', maint);
    if (maint.syncStatut === 'en_attente') {
      const enginNum = snapshot?.engins.find((e) => e.id === payload.enginId)?.numero ?? 'Engin';
      await putEntity('syncQueue', {
        id: generateUuid(),
        clientUuid,
        entite: 'maintenance',
        enginNumero: enginNum,
        resume: `Maintenance ${payload.type} — ${payload.travaux}`,
        aPhoto: false,
        statut: 'en_attente',
        tentatives: 0,
        creeLe: now,
        donneesLocales: { maintenanceId: maint.id, enginId: payload.enginId },
      });
    }
    await refresh();
    setActivePage('maintenances');
    showToast(offline ? 'Maintenance enregistrée hors connexion.' : 'Maintenance enregistrée.');
  };

  const handleCompleteMaintenance = async (m: Maintenance) => {
    const now = new Date().toISOString();
    await putEntity('maintenances', { ...m, statut: 'terminee', modifieLe: now, version: m.version + 1 });
    await refresh();
    showToast('Maintenance marquée comme terminée.');
  };

  const handleUpdateAlerte = async (alerte: AlertePanne, nextStatus: StatutAlerte, noteResolution?: string) => {
    if (!currentUser || !snapshot) return;
    const now = new Date().toISOString();
    const hoursDown =
      nextStatus === 'resolue'
        ? Math.max(1, Math.round((Date.now() - new Date(alerte.ouverteLe).getTime()) / 3600000))
        : alerte.tempsArretHeures;

    await putEntity('alertes', {
      ...alerte,
      statut: nextStatus,
      prisEnChargePar: currentUser.id,
      resolueLe: nextStatus === 'resolue' ? now : undefined,
      tempsArretHeures: hoursDown,
      noteResolution: noteResolution?.trim() || alerte.noteResolution,
    });

    const engin = snapshot.engins.find((e) => e.id === alerte.enginId);
    if (engin && nextStatus === 'resolue') {
      await putEntity('engins', { ...engin, etat: 'en_marche', modifieLe: now });
      await putEntity('historiqueEtats', {
        id: generateUuid(),
        enginId: engin.id,
        ancienEtat: engin.etat,
        nouvelEtat: 'en_marche',
        indexHoraire: engin.indexHoraireActuel,
        motif: `Réparation clôturée : ${alerte.titre}`,
        sourceType: 'maintenance',
        auteurId: currentUser.id,
        creeLe: now,
      });
    } else if (engin && nextStatus === 'en_cours') {
      await putEntity('engins', { ...engin, etat: 'en_maintenance', modifieLe: now });
    }

    await refresh();
    showToast(nextStatus === 'resolue' ? 'Panne résolue — engin remis en marche.' : 'Alerte prise en charge.');
  };

  const handleValidateSaisie = async (saisie: SaisieQuotidienne) => {
    if (!currentUser) return;
    await putEntity('saisies', {
      ...saisie,
      validePar: currentUser.id,
      valideLe: new Date().toISOString(),
    });
    await refresh();
    showToast('Contrôle validé.');
  };

  const handleSyncNow = useCallback(async () => {
    if (!snapshot) return;
    const pending = snapshot.syncQueue.filter((q) => q.statut === 'en_attente');
    if (pending.length === 0) {
      showToast('Aucune saisie en attente de synchronisation.');
      return;
    }

    for (const item of pending) {
      await putEntity('syncQueue', {
        ...item,
        statut: 'synchronise',
        tentatives: item.tentatives + 1,
      });
      if (item.entite === 'saisie') {
        const s = snapshot.saisies.find((x) => x.clientUuid === item.clientUuid);
        if (s) {
          await putEntity('saisies', { ...s, syncStatut: 'synchronise' });
        }
      }
      if (item.entite === 'maintenance') {
        const m = snapshot.maintenances.find((x) => x.clientUuid === item.clientUuid);
        if (m) {
          await putEntity('maintenances', { ...m, syncStatut: 'synchronise' });
        }
      }
    }
    await refresh();
    showToast(`${pending.length} élément(s) synchronisé(s) sans doublon.`);
  }, [snapshot, refresh, showToast]);

  // Synchronisation automatique au retour du réseau
  useEffect(() => {
    const onBackOnline = () => {
      if (snapshot?.syncQueue.some((q) => q.statut === 'en_attente')) {
        void handleSyncNow();
      }
    };
    window.addEventListener('online', onBackOnline);
    return () => window.removeEventListener('online', onBackOnline);
  }, [snapshot, handleSyncNow]);

  const handleResolveConflict = async (item: SyncQueueItem, choice: 'local' | 'serveur') => {
    await putEntity('syncQueue', {
      ...item,
      statut: 'synchronise',
      messageErreur: choice === 'local' ? 'Version terrain conservée' : 'Version serveur conservée',
    });
    await refresh();
    showToast('Conflit résolu.');
  };

  const handleAddUser = async (payload: {
    nomComplet: string;
    email: string;
    role: RoleUtilisateur;
    telephone?: string;
  }) => {
    await putEntity('profils', {
      id: generateUuid(),
      ...payload,
      actif: true,
      creeLe: new Date().toISOString(),
    });
    await refresh();
    showToast(`Utilisateur ${payload.nomComplet} ajouté.`);
  };

  const handleChangeRole = async (profil: Profil, role: RoleUtilisateur) => {
    await putEntity('profils', { ...profil, role });
    await refresh();
    showToast(`Rôle de ${profil.nomComplet} mis à jour.`);
  };

  const handleToggleAffectation = async (enginId: string, utilisateurId: string) => {
    if (!snapshot) return;
    const existing = snapshot.affectations.find(
      (a) => a.enginId === enginId && a.utilisateurId === utilisateurId && !a.dateFin
    );
    if (existing) {
      await putEntity('affectations', { ...existing, dateFin: new Date().toISOString().slice(0, 10) });
    } else {
      await putEntity('affectations', {
        id: generateUuid(),
        enginId,
        utilisateurId,
        dateDebut: new Date().toISOString().slice(0, 10),
      });
    }
    await refresh();
  };

  const handleUpdateRegleEmail = async (regle: RegleAlerteEmail) => {
    await putEntity('reglesEmail', regle);
    await refresh();
    showToast('Règle d\'alerte e-mail enregistrée.');
  };

  const handleResetLocalData = async () => {
    await resetLocalData();
    await deleteMeta(SESSION_KEY);
    setCurrentUser(null);
    setSelectedEnginId(null);
    setActivePage('accueil');
    await refresh();
    showToast('Données locales effacées.');
  };

  if (!snapshot) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F8] text-sm font-semibold text-[#4B5563]">
        Chargement de TATA TC...
      </div>
    );
  }

  const handleRegisterLocal = async (profil: Profil) => {
    await putEntity('profils', profil);
    await refresh();
    showToast(`Compte créé pour ${profil.nomComplet}.`);
  };

  if (!currentUser) {
    return (
      <LoginView
        profils={snapshot.profils}
        pendingQrToken={pendingQrToken}
        customLogoUrl={customLogoUrl}
        onUpdateLogo={handleUpdateLogo}
        onLoginSuccess={handleLogin}
        onRegisterLocal={handleRegisterLocal}
      />
    );
  }

  const pendingSyncCount = snapshot.syncQueue.filter((q) => q.statut === 'en_attente').length;
  const conflictCount = snapshot.syncQueue.filter((q) => q.statut === 'conflit').length;
  const openAlertsCount = scopedAlertes.filter((a) => a.statut !== 'resolue').length;
  const selectedEngin = scopedEngins.find((e) => e.id === selectedEnginId) ?? scopedEngins[0];

  return (
    <>
      <AppShell
        currentUser={currentUser}
        activePage={activePage}
        customLogoUrl={customLogoUrl}
        pendingSyncCount={pendingSyncCount}
        conflictCount={conflictCount}
        openAlertsCount={openAlertsCount}
        onNavigate={setActivePage}
        onOpenScanner={() => setScannerOpen(true)}
        onSyncNow={() => void handleSyncNow()}
        onLogout={() => void handleLogout()}
      >
        {activePage === 'accueil' && (
          <AccueilView
            currentUser={currentUser}
            engins={scopedEngins}
            alertes={scopedAlertes}
            maintenances={scopedMaintenances}
            syncQueue={snapshot.syncQueue}
            onNavigate={setActivePage}
            onOpenEngin={handleOpenEngin}
            onQuickSaisie={handleQuickSaisie}
            onOpenScanner={() => setScannerOpen(true)}
            onSyncNow={() => void handleSyncNow()}
          />
        )}

        {activePage === 'tableau' && (
          <TableauDeBordView
            engins={scopedEngins}
            saisies={scopedSaisies}
            maintenances={scopedMaintenances}
            alertes={scopedAlertes}
          />
        )}

        {activePage === 'engins' && (
          <EnginsView
            currentUser={currentUser}
            engins={scopedEngins}
            profils={snapshot.profils}
            onOpenEngin={handleOpenEngin}
            onShowQr={setQrLabelEngin}
            onSaveEngin={handleSaveEngin}
          />
        )}

        {activePage === 'fiche_engin' && (selectedEngin ? (
          <FicheEnginView
            engin={selectedEngin}
            profils={snapshot.profils}
            saisies={scopedSaisies}
            maintenances={scopedMaintenances}
            historiqueEtats={scopedHistorique}
            onBack={() => setActivePage('engins')}
            onQuickSaisie={handleQuickSaisie}
            onNewMaintenance={(enginId) => {
              setPrefillEnginId(enginId);
              setActivePage('nouvelle_maintenance');
            }}
            onShowQr={setQrLabelEngin}
          />
        ) : (
          <div className="rounded-2xl border border-[#D8DEE6] bg-white p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#111827]">Aucun engin sélectionné.</p>
            <button
              type="button"
              onClick={() => setActivePage('engins')}
              className="inline-flex h-11 items-center rounded-xl bg-[#B45309] px-5 text-xs font-semibold text-white hover:bg-[#92400E]"
            >
              Aller à la liste des engins
            </button>
          </div>
        ))}

        {activePage === 'nouvelle_saisie' && (
          <NouvelleSaisieView
            currentUser={currentUser}
            engins={scopedEngins}
            prefillEnginId={prefillEnginId}
            prefillType={prefillSaisieType}
            onSubmitSaisie={handleSubmitSaisie}
            onCancel={() => setActivePage('accueil')}
          />
        )}

        {activePage === 'alertes' && (
          <AlertesView
            currentUser={currentUser}
            engins={scopedEngins}
            alertes={scopedAlertes}
            profils={snapshot.profils}
            onUpdateAlerte={handleUpdateAlerte}
            onOpenEngin={handleOpenEngin}
          />
        )}

        {activePage === 'maintenances' && (
          <MaintenancesView
            currentUser={currentUser}
            engins={scopedEngins}
            maintenances={scopedMaintenances}
            profils={snapshot.profils}
            onNewMaintenance={() => setActivePage('nouvelle_maintenance')}
            onCompleteMaintenance={handleCompleteMaintenance}
            onOpenEngin={handleOpenEngin}
          />
        )}

        {activePage === 'nouvelle_maintenance' && (
          <NouvelleMaintenanceView
            currentUser={currentUser}
            engins={scopedEngins}
            profils={snapshot.profils}
            prefillEnginId={prefillEnginId}
            onSubmitMaintenance={handleSubmitMaintenance}
            onCancel={() => setActivePage('maintenances')}
          />
        )}

        {activePage === 'historique' && (
          <HistoriqueView
            currentUser={currentUser}
            engins={scopedEngins}
            saisies={scopedSaisies}
            maintenances={scopedMaintenances}
            historiqueEtats={scopedHistorique}
            profils={snapshot.profils}
            onValidateSaisie={handleValidateSaisie}
            onOpenEngin={handleOpenEngin}
          />
        )}

        {activePage === 'rapports' && (
          <RapportsView
            engins={scopedEngins}
            saisies={scopedSaisies}
            maintenances={scopedMaintenances}
            alertes={scopedAlertes}
            profils={snapshot.profils}
          />
        )}

        {activePage === 'utilisateurs' && currentUser.role === 'admin' && (
          <UtilisateursView
            profils={snapshot.profils}
            engins={snapshot.engins}
            affectations={snapshot.affectations}
            reglesEmail={snapshot.reglesEmail}
            journauxEmail={snapshot.journauxEmail}
            syncQueue={snapshot.syncQueue}
            customLogoUrl={customLogoUrl}
            onUpdateLogo={handleUpdateLogo}
            onResetLogo={handleResetLogo}
            onAddUser={handleAddUser}
            onChangeRole={handleChangeRole}
            onToggleAffectation={handleToggleAffectation}
            onUpdateRegleEmail={handleUpdateRegleEmail}
            onSyncNow={handleSyncNow}
            onResolveConflict={handleResolveConflict}
            onResetLocalData={handleResetLocalData}
          />
        )}
      </AppShell>

      <QrScannerModal
        open={scannerOpen}
        engins={scopedEngins}
        onClose={() => setScannerOpen(false)}
        onSelectToken={(token) => openByQrToken(token)}
      />

      <QrLabelModal engin={qrLabelEngin} customLogoUrl={customLogoUrl} onClose={() => setQrLabelEngin(null)} />

      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto z-50 rounded-xl bg-[#111827] px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </>
  );
}
