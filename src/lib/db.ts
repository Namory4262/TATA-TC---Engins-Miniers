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
import { SEED_REGLES_EMAIL } from './seedData';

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

const LEGACY_DEMO_PROFIL_IDS = ['usr-admin-1', 'usr-sup-1', 'usr-mec-1', 'usr-ope-1'];
const LEGACY_DEMO_ENGIN_IDS = ['eng-01', 'eng-02', 'eng-03', 'eng-04', 'eng-05', 'eng-06', 'eng-07', 'eng-08'];
const LEGACY_DEMO_AFF_IDS = ['aff-01', 'aff-02'];
const LEGACY_DEMO_SAISIE_IDS = ['sai-01', 'sai-02', 'sai-03', 'sai-04', 'sai-05', 'sai-06'];
const LEGACY_DEMO_MAINT_IDS = ['mnt-01', 'mnt-02', 'mnt-03', 'mnt-04', 'mnt-05'];
const LEGACY_DEMO_ALERTE_IDS = ['alt-01', 'alt-02', 'alt-03'];
const LEGACY_DEMO_HIST_IDS = ['hst-01', 'hst-02', 'hst-03', 'hst-04'];
const LEGACY_DEMO_AUDIT_IDS = ['aud-01', 'aud-02', 'aud-03'];
const LEGACY_DEMO_EMAIL_IDS = ['eml-01', 'eml-02'];
const LEGACY_DEMO_EMAILS = new Set([
  'admin@tata-tc.com',
  'superviseur@tata-tc.com',
  'mecanicien@tata-tc.com',
  'operateur@tata-tc.com',
]);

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
  const cleanFlag = await db.get('meta', 'clean_v2');
  if (cleanFlag) return;

  const existingRules = await db.getAll('reglesEmail');
  const sessionRow = await db.get('meta', 'tata_tc_session_user_id');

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
      'syncQueue',
      'meta',
    ],
    'readwrite'
  );

  const ops: Promise<unknown>[] = [
    ...LEGACY_DEMO_PROFIL_IDS.map((id) => tx.objectStore('profils').delete(id)),
    ...LEGACY_DEMO_ENGIN_IDS.map((id) => tx.objectStore('engins').delete(id)),
    ...LEGACY_DEMO_AFF_IDS.map((id) => tx.objectStore('affectations').delete(id)),
    ...LEGACY_DEMO_SAISIE_IDS.map((id) => tx.objectStore('saisies').delete(id)),
    ...LEGACY_DEMO_MAINT_IDS.map((id) => tx.objectStore('maintenances').delete(id)),
    ...LEGACY_DEMO_ALERTE_IDS.map((id) => tx.objectStore('alertes').delete(id)),
    ...LEGACY_DEMO_HIST_IDS.map((id) => tx.objectStore('historiqueEtats').delete(id)),
    ...LEGACY_DEMO_AUDIT_IDS.map((id) => tx.objectStore('auditLogs').delete(id)),
    ...LEGACY_DEMO_EMAIL_IDS.map((id) => tx.objectStore('journauxEmail').delete(id)),
    tx.objectStore('meta').delete('seeded_v1'),
    tx.objectStore('meta').put({ key: 'clean_v2', value: new Date().toISOString() }),
  ];

  // Si la session pointait vers un compte de démo supprimé, la réinitialiser
  if (sessionRow && LEGACY_DEMO_PROFIL_IDS.includes(sessionRow.value)) {
    ops.push(tx.objectStore('meta').delete('tata_tc_session_user_id'));
  }

  // Nettoyer les e-mails de démo des règles d'alerte ou initialiser les règles vides
  if (existingRules.length === 0) {
    ops.push(...SEED_REGLES_EMAIL.map((r) => tx.objectStore('reglesEmail').put(r)));
  } else {
    for (const rule of existingRules) {
      const cleaned = rule.destinataires.filter((addr) => !LEGACY_DEMO_EMAILS.has(addr.toLowerCase()));
      if (cleaned.length !== rule.destinataires.length) {
        ops.push(tx.objectStore('reglesEmail').put({ ...rule, destinataires: cleaned }));
      }
    }
  }

  await Promise.all(ops);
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

export async function getMeta(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.get('meta', key);
  return row?.value ?? null;
}

export async function setMeta(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.put('meta', { key, value });
}

export async function deleteMeta(key: string): Promise<void> {
  const db = await getDB();
  await db.delete('meta', key);
}
