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
} from '../types/domain';

export const SEED_PROFILS: Profil[] = [];
export const SEED_ENGINS: Engin[] = [];
export const SEED_AFFECTATIONS: EnginAffectation[] = [];
export const SEED_SAISIES: SaisieQuotidienne[] = [];
export const SEED_MAINTENANCES: Maintenance[] = [];
export const SEED_ALERTES: AlertePanne[] = [];
export const SEED_HISTORIQUE_ETATS: HistoriqueEtat[] = [];
export const SEED_AUDIT: JournalAudit[] = [];
export const SEED_JOURNAUX_EMAIL: JournalEmail[] = [];

export const SEED_REGLES_EMAIL: RegleAlerteEmail[] = [
  {
    id: 'reg-01',
    evenement: 'nouvelle_panne',
    actif: true,
    destinataires: [],
    seuilJours: 0,
    seuilHeures: 0,
    modifieLe: new Date().toISOString(),
  },
  {
    id: 'reg-02',
    evenement: 'engin_immobilise',
    actif: true,
    destinataires: [],
    seuilJours: 0,
    seuilHeures: 0,
    modifieLe: new Date().toISOString(),
  },
  {
    id: 'reg-03',
    evenement: 'maintenance_proche',
    actif: true,
    destinataires: [],
    seuilJours: 7,
    seuilHeures: 50,
    modifieLe: new Date().toISOString(),
  },
  {
    id: 'reg-04',
    evenement: 'maintenance_retard',
    actif: true,
    destinataires: [],
    seuilJours: 0,
    seuilHeures: 0,
    modifieLe: new Date().toISOString(),
  },
  {
    id: 'reg-05',
    evenement: 'reparation_terminee',
    actif: true,
    destinataires: [],
    seuilJours: 0,
    seuilHeures: 0,
    modifieLe: new Date().toISOString(),
  },
  {
    id: 'reg-06',
    evenement: 'rapport_periodique',
    actif: false,
    destinataires: [],
    seuilJours: 1,
    seuilHeures: 0,
    modifieLe: new Date().toISOString(),
  },
];
