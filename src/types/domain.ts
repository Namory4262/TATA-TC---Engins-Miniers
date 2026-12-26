export type RoleUtilisateur = 'admin' | 'superviseur' | 'mecanicien' | 'operateur';

export type TypeEngin =
  | 'camion'
  | 'excavateur'
  | 'chargeuse'
  | 'bulldozer'
  | 'niveleuse'
  | 'compacteur'
  | 'vehicule_leger'
  | 'autre';

export type EtatEngin = 'en_marche' | 'a_l_arret' | 'en_maintenance';

export type TypeSaisie = 'controle' | 'panne' | 'reparation' | 'vidange';

export type TypeMaintenance = 'preventive' | 'corrective';

export type StatutMaintenance = 'planifiee' | 'en_cours' | 'terminee' | 'annulee';

export type StatutMaintenanceCalcule = StatutMaintenance | 'en_retard' | 'a_venir';

export type StatutAlerte = 'ouverte' | 'en_cours' | 'resolue';

export type GraviteAlerte = 'mineure' | 'majeure' | 'critique';

export type EvenementEmail =
  | 'nouvelle_panne'
  | 'engin_immobilise'
  | 'maintenance_proche'
  | 'maintenance_retard'
  | 'reparation_terminee'
  | 'rapport_periodique';

export type PageId =
  | 'accueil'
  | 'tableau'
  | 'engins'
  | 'fiche_engin'
  | 'nouvelle_saisie'
  | 'historique'
  | 'alertes'
  | 'maintenances'
  | 'nouvelle_maintenance'
  | 'rapports'
  | 'utilisateurs';

export interface Profil {
  id: string;
  nomComplet: string;
  email: string;
  telephone?: string;
  role: RoleUtilisateur;
  actif: boolean;
  passwordHash?: string;
  creeLe: string;
}

export interface Engin {
  id: string;
  numero: string;
  type: TypeEngin;
  marque: string;
  modele: string;
  immatriculation?: string;
  numeroChassis?: string;
  dateMiseEnService?: string;
  affectation: string;
  responsableId?: string;
  photoUrl?: string;
  etat: EtatEngin;
  indexHoraireActuel: number;
  qrToken: string;
  actif: boolean;
  creeLe: string;
  modifieLe: string;
}

export interface EnginAffectation {
  id: string;
  enginId: string;
  utilisateurId: string;
  dateDebut: string;
  dateFin?: string;
}

export interface SaisieQuotidienne {
  id: string;
  clientUuid: string;
  enginId: string;
  agentId: string;
  dateHeure: string;
  type: TypeSaisie;
  indexHoraire: number;
  probleme?: string;
  etatConstate: EtatEngin;
  observation?: string;
  photoUrl?: string;
  validePar?: string;
  valideLe?: string;
  version: number;
  creeHorsLigne: boolean;
  syncStatut: 'synchronise' | 'en_attente' | 'conflit';
  creeLe: string;
  modifieLe: string;
}

export interface Maintenance {
  id: string;
  clientUuid: string;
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
  photoUrl?: string;
  version: number;
  syncStatut: 'synchronise' | 'en_attente' | 'conflit';
  creeLe: string;
  modifieLe: string;
}

export interface AlertePanne {
  id: string;
  enginId: string;
  saisieId?: string;
  declarePar: string;
  prisEnChargePar?: string;
  titre: string;
  description?: string;
  gravite: GraviteAlerte;
  immobilise: boolean;
  statut: StatutAlerte;
  ouverteLe: string;
  resolueLe?: string;
  tempsArretHeures?: number;
  noteResolution?: string;
}

export interface HistoriqueEtat {
  id: string;
  enginId: string;
  ancienEtat?: EtatEngin;
  nouvelEtat: EtatEngin;
  indexHoraire?: number;
  motif: string;
  sourceType: 'saisie' | 'maintenance' | 'manuel';
  sourceId?: string;
  auteurId?: string;
  creeLe: string;
}

export interface JournalAudit {
  id: string;
  tableCible: string;
  entiteId: string;
  action: 'INSERT' | 'UPDATE' | 'ARCHIVE';
  auteurId?: string;
  resume: string;
  creeLe: string;
}

export interface RegleAlerteEmail {
  id: string;
  evenement: EvenementEmail;
  actif: boolean;
  destinataires: string[];
  seuilJours: number;
  seuilHeures: number;
  modifieLe: string;
}

export interface JournalEmail {
  id: string;
  evenement: EvenementEmail;
  destinataires: string[];
  sujet: string;
  statut: 'envoye' | 'en_attente' | 'simulation' | 'erreur';
  creeLe: string;
}

export interface SyncQueueItem {
  id: string;
  clientUuid: string;
  entite: 'saisie' | 'maintenance' | 'engin';
  enginNumero: string;
  resume: string;
  aPhoto: boolean;
  statut: 'en_attente' | 'conflit' | 'synchronise' | 'erreur';
  tentatives: number;
  messageErreur?: string;
  creeLe: string;
  donneesLocales: Record<string, unknown>;
  donneesServeur?: Record<string, unknown>;
}

export const ROLE_LABELS: Record<RoleUtilisateur, string> = {
  admin: 'Administrateur',
  superviseur: 'Superviseur',
  mecanicien: 'Mécanicien',
  operateur: 'Opérateur',
};

export const TYPE_ENGIN_LABELS: Record<TypeEngin, string> = {
  camion: 'Camion',
  excavateur: 'Excavateur',
  chargeuse: 'Chargeuse',
  bulldozer: 'Bulldozer',
  niveleuse: 'Niveleuse',
  compacteur: 'Compacteur',
  vehicule_leger: 'Véhicule léger',
  autre: 'Autre',
};

export const ETAT_ENGIN_LABELS: Record<EtatEngin, string> = {
  en_marche: 'En marche',
  a_l_arret: 'À l\'arrêt',
  en_maintenance: 'En maintenance',
};

export const TYPE_SAISIE_LABELS: Record<TypeSaisie, string> = {
  controle: 'Contrôle',
  panne: 'Panne',
  reparation: 'Réparation',
  vidange: 'Vidange',
};

export const TYPE_MAINTENANCE_LABELS: Record<TypeMaintenance, string> = {
  preventive: 'Préventive',
  corrective: 'Corrective',
};

export const STATUT_MAINTENANCE_LABELS: Record<StatutMaintenanceCalcule, string> = {
  planifiee: 'Planifiée',
  a_venir: 'À venir',
  en_retard: 'En retard',
  en_cours: 'En cours',
  terminee: 'Terminée',
  annulee: 'Annulée',
};

export const STATUT_ALERTE_LABELS: Record<StatutAlerte, string> = {
  ouverte: 'Ouverte',
  en_cours: 'En réparation',
  resolue: 'Résolue',
};

export const GRAVITE_LABELS: Record<GraviteAlerte, string> = {
  mineure: 'Mineure',
  majeure: 'Majeure',
  critique: 'Critique',
};

export const EVENEMENT_EMAIL_LABELS: Record<EvenementEmail, string> = {
  nouvelle_panne: 'Nouvelle panne déclarée',
  engin_immobilise: 'Engin immobilisé',
  maintenance_proche: 'Maintenance proche (≤ 7j / 50h)',
  maintenance_retard: 'Maintenance en retard',
  reparation_terminee: 'Réparation terminée',
  rapport_periodique: 'Rapport périodique',
};

export const TYPE_ENGIN_PHOTOS: Partial<Record<TypeEngin, string>> = {
  camion: '/src/assets/images/mining_dump_truck_1798310139390.jpg',
  excavateur: '/src/assets/images/mining_excavator_1798310139589.jpg',
  chargeuse: '/src/assets/images/mining_wheel_loader_1798310140365.jpg',
  bulldozer: '/src/assets/images/mining_bulldozer_1798310140162.jpg',
  niveleuse: '/src/assets/images/mining_motor_grader_1798310140000.jpg',
};
