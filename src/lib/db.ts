import { openDB, type DBSchema, type IDBPDatabase, type StoreNames } from 'idb';
import type {
  AlertePanne,
  Engin,
  EnginAffectation,
  HistoriqueEtat,
  JournalAudit,
  JournalEmail,
  Maintenance,
  Profil,
  RegleAlerteEmail,
  SaisieQuotidienne,
  StatutMaintenanceCalcule,
  SyncQueueItem,
} from '../types/domain';
import {
  SEED_AFFECTATIONS,
  SEED_ALERTES,
  SEED_AUDIT,
  SEED_ENGINS,
  SEED_HISTORIQUE_ETATS,
  SEED_JOURNAUX_EMAIL,
  SEED_MAINTENANCES,
  SEED_PROFILS,
  SEED_REGLES_EMAIL,
  SEED_SAISIES,
} from './seedData';

interface TataTCDatabase extends DBSchema {
  profils: { key: string; value: Profil };
  engins: { key: string; value: Engin };
  affectations: { key: string; value: EnginAffectation };
  saisies: { key: string; value: SaisieQuotidienne };
  maintenances: { key: string; value: Maintenance };
  alertes: { key: string; value: AlertePanne };
  historiqueEtats: { key: string; value: HistoriqueEtat };
  auditLogs: { key: string; value: JournalAudit };
  reglesEmail: { key: string; value: RegleAlerteEmail };
  journauxEmail: { key: string; value: JournalEmail };
  syncQueue: { key: string; value: SyncQueueItem };
  meta: { key: string; value: { key: string; value: string } };
}

let dbPromise: Promise<IDBPDatabase<TataTCDatabase>> | null = null;

export function getDB(): Promise<IDBPDatabase<TataTCDatabase>> {
  if (!dbPromise) {
    dbPromise = openDB<TataTCDatabase>('tata-tc-fleet-db', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('profils')) db.createObjectStore('profils', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('engins')) db.createObjectStore('engins', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('affectations')) db.createObjectStore('affectations', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('saisies')) db.createObjectStore('saisies', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('maintenances')) db.createObjectStore('maintenances', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('alertes')) db.createObjectStore('alertes', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('historiqueEtats')) db.createObjectStore('historiqueEtats', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('auditLogs')) db.createObjectStore('auditLogs', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('reglesEmail')) db.createObjectStore('reglesEmail', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('journauxEmail')) db.createObjectStore('journauxEmail', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('syncQueue')) db.createObjectStore('syncQueue', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      },
    });
  }
  return dbPromise;
}

export async function ensureSeeded(): Promise<void> {
  const db = await getDB();
  const flag = await db.get('meta', 'seeded_v1');
  if (flag) return;

  const tx = db.transaction(
    [
      'profils',
      'engins',
      'affectations',
      'saisies',
      'maintenances',
      'alertes',
      'historiqueEtats',
      'auditLogs',
      'reglesEmail',
      'journauxEmail',
      'meta',
    ],
    'readwrite'
  );

  await Promise.all([
    ...SEED_PROFILS.map((x) => tx.objectStore('profils').put(x)),
    ...SEED_ENGINS.map((x) => tx.objectStore('engins').put(x)),
    ...SEED_AFFECTATIONS.map((x) => tx.objectStore('affectations').put(x)),
    ...SEED_SAISIES.map((x) => tx.objectStore('saisies').put(x)),
    ...SEED_MAINTENANCES.map((x) => tx.objectStore('maintenances').put(x)),
    ...SEED_ALERTES.map((x) => tx.objectStore('alertes').put(x)),
    ...SEED_HISTORIQUE_ETATS.map((x) => tx.objectStore('historiqueEtats').put(x)),
    ...SEED_AUDIT.map((x) => tx.objectStore('auditLogs').put(x)),
    ...SEED_REGLES_EMAIL.map((x) => tx.objectStore('reglesEmail').put(x)),
    ...SEED_JOURNAUX_EMAIL.map((x) => tx.objectStore('journauxEmail').put(x)),
    tx.objectStore('meta').put({ key: 'seeded_v1', value: new Date().toISOString() }),
  ]);

  await tx.done;
}

export async function resetLocalData(): Promise<void> {
  const db = await getDB();
  const stores = [
    'profils',
    'engins',
    'affectations',
    'saisies',
    'maintenances',
    'alertes',
    'historiqueEtats',
    'auditLogs',
    'reglesEmail',
    'journauxEmail',
    'syncQueue',
    'meta',
  ] as const;
  const tx = db.transaction(stores, 'readwrite');
  await Promise.all(stores.map((s) => tx.objectStore(s).clear()));
  await tx.done;
  await ensureSeeded();
}

export interface FleetSnapshot {
  profils: Profil[];
  engins: Engin[];
  affectations: EnginAffectation[];
  saisies: SaisieQuotidienne[];
  maintenances: Maintenance[];
  alertes: AlertePanne[];
  historiqueEtats: HistoriqueEtat[];
  auditLogs: JournalAudit[];
  reglesEmail: RegleAlerteEmail[];
  journauxEmail: JournalEmail[];
  syncQueue: SyncQueueItem[];
}

export async function loadSnapshot(): Promise<FleetSnapshot> {
  await ensureSeeded();
  const db = await getDB();
  const [
    profils,
    engins,
    affectations,
    saisies,
    maintenances,
    alertes,
    historiqueEtats,
    auditLogs,
    reglesEmail,
    journauxEmail,
    syncQueue,
  ] = await Promise.all([
    db.getAll('profils'),
    db.getAll('engins'),
    db.getAll('affectations'),
    db.getAll('saisies'),
    db.getAll('maintenances'),
    db.getAll('alertes'),
    db.getAll('historiqueEtats'),
    db.getAll('auditLogs'),
    db.getAll('reglesEmail'),
    db.getAll('journauxEmail'),
    db.getAll('syncQueue'),
  ]);

  return {
    profils,
    engins: engins.sort((a, b) => a.numero.localeCompare(b.numero)),
    affectations,
    saisies: saisies.sort((a, b) => b.dateHeure.localeCompare(a.dateHeure)),
    maintenances: maintenances.sort((a, b) => b.dateIntervention.localeCompare(a.dateIntervention)),
    alertes: alertes.sort((a, b) => b.ouverteLe.localeCompare(a.ouverteLe)),
    historiqueEtats: historiqueEtats.sort((a, b) => b.creeLe.localeCompare(a.creeLe)),
    auditLogs: auditLogs.sort((a, b) => b.creeLe.localeCompare(a.creeLe)),
    reglesEmail,
    journauxEmail: journauxEmail.sort((a, b) => b.creeLe.localeCompare(a.creeLe)),
    syncQueue: syncQueue.sort((a, b) => b.creeLe.localeCompare(a.creeLe)),
  };
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function computeMaintenanceStatus(
  maintenance: Maintenance,
  engin?: Engin
): StatutMaintenanceCalcule {
  if (maintenance.statut === 'terminee' || maintenance.statut === 'annulee') {
    return maintenance.statut;
  }
  const today = new Date().toISOString().slice(0, 10);
  const inSevenDays = new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10);

  const dateLate =
    Boolean(maintenance.prochaineEcheanceDate) &&
    (maintenance.prochaineEcheanceDate as string) < today;
  const indexLate =
    Boolean(engin) &&
    maintenance.prochaineEcheanceIndex !== undefined &&
    (engin as Engin).indexHoraireActuel >= maintenance.prochaineEcheanceIndex;

  if (dateLate || indexLate) return 'en_retard';

  const dateSoon =
    Boolean(maintenance.prochaineEcheanceDate) &&
    (maintenance.prochaineEcheanceDate as string) <= inSevenDays;
  const indexSoon =
    Boolean(engin) &&
    maintenance.prochaineEcheanceIndex !== undefined &&
    maintenance.prochaineEcheanceIndex - (engin as Engin).indexHoraireActuel <= 50;

  if (dateSoon || indexSoon) return 'a_venir';
  return maintenance.statut;
}

export async function putEntity<K extends StoreNames<TataTCDatabase>>(
  storeName: K,
  value: TataTCDatabase[K]['value']
): Promise<void> {
  const db = await getDB();
  await db.put(storeName, value);
}

export async function deleteSyncItem(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('syncQueue', id);
}
