-- TATA TC – Gestion intelligente des engins miniers
-- Schéma PostgreSQL complet pour Supabase (aucune suppression automatique)

create extension if not exists "pgcrypto";

-- Énumérations métier
do $$ begin
  create type role_utilisateur as enum ('admin', 'superviseur', 'mecanicien', 'operateur');
exception when duplicate_object then null; end $$;

do $$ begin
  create type type_engin as enum ('camion', 'excavateur', 'chargeuse', 'bulldozer', 'niveleuse', 'compacteur', 'vehicule_leger', 'autre');
exception when duplicate_object then null; end $$;

do $$ begin
  create type etat_engin as enum ('en_marche', 'a_l_arret', 'en_maintenance');
exception when duplicate_object then null; end $$;

do $$ begin
  create type type_saisie as enum ('controle', 'panne', 'reparation', 'vidange');
exception when duplicate_object then null; end $$;

do $$ begin
  create type type_maintenance as enum ('preventive', 'corrective');
exception when duplicate_object then null; end $$;

do $$ begin
  create type statut_maintenance as enum ('planifiee', 'en_cours', 'terminee', 'annulee');
exception when duplicate_object then null; end $$;

do $$ begin
  create type statut_alerte as enum ('ouverte', 'en_cours', 'resolue');
exception when duplicate_object then null; end $$;

-- 1. Profils utilisateurs liés à auth.users
create table if not exists public.profils (
  id uuid primary key references auth.users(id) on delete restrict,
  nom_complet text not null,
  email text not null unique,
  telephone text,
  role role_utilisateur not null default 'operateur',
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);

-- 2. Engins miniers
create table if not exists public.engins (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique,
  type type_engin not null,
  marque text not null,
  modele text not null,
  immatriculation text unique,
  numero_chassis text unique,
  date_mise_en_service date,
  affectation text not null default 'Carrière Principale',
  responsable_id uuid references public.profils(id) on delete set null,
  photo_path text,
  etat etat_engin not null default 'en_marche',
  index_horaire_actuel numeric(12,1) not null default 0 check (index_horaire_actuel >= 0),
  qr_token uuid not null unique default gen_random_uuid(),
  actif boolean not null default true,
  cree_par uuid references public.profils(id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);

-- 3. Affectations opérateur <-> engin
create table if not exists public.engin_affectations (
  id uuid primary key default gen_random_uuid(),
  engin_id uuid not null references public.engins(id) on delete restrict,
  utilisateur_id uuid not null references public.profils(id) on delete restrict,
  date_debut date not null default current_date,
  date_fin date,
  cree_le timestamptz not null default now()
);

create unique index if not exists idx_affectation_active_unique
  on public.engin_affectations (engin_id, utilisateur_id)
  where date_fin is null;

-- 4. Saisies quotidiennes (idempotentes via client_uuid pour le hors connexion)
create table if not exists public.saisies_quotidiennes (
  id uuid primary key default gen_random_uuid(),
  client_uuid uuid not null unique,
  engin_id uuid not null references public.engins(id) on delete restrict,
  agent_id uuid not null references public.profils(id) on delete restrict,
  date_heure timestamptz not null default now(),
  type type_saisie not null,
  index_horaire numeric(12,1) not null check (index_horaire >= 0),
  probleme text,
  etat_constate etat_engin not null,
  observation text,
  valide_par uuid references public.profils(id) on delete set null,
  valide_le timestamptz,
  version integer not null default 1,
  cree_hors_ligne boolean not null default false,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);

create index if not exists idx_saisies_engin_date on public.saisies_quotidiennes (engin_id, date_heure desc);

-- 5. Maintenances préventives et correctives
create table if not exists public.maintenances (
  id uuid primary key default gen_random_uuid(),
  client_uuid uuid not null unique,
  engin_id uuid not null references public.engins(id) on delete restrict,
  type type_maintenance not null,
  date_intervention timestamptz not null default now(),
  index_horaire numeric(12,1) not null check (index_horaire >= 0),
  travaux text not null,
  pieces_utilisees text,
  responsable_id uuid not null references public.profils(id) on delete restrict,
  prochaine_echeance_date date,
  prochaine_echeance_index numeric(12,1),
  statut statut_maintenance not null default 'planifiee',
  observation text,
  version integer not null default 1,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);

create index if not exists idx_maintenances_engin_date on public.maintenances (engin_id, date_intervention desc);

-- 6. Alertes pannes et immobilisations
create table if not exists public.alertes_pannes (
  id uuid primary key default gen_random_uuid(),
  engin_id uuid not null references public.engins(id) on delete restrict,
  saisie_id uuid references public.saisies_quotidiennes(id) on delete set null,
  declare_par uuid not null references public.profils(id) on delete restrict,
  pris_en_charge_par uuid references public.profils(id) on delete set null,
  titre text not null,
  description text,
  gravite text not null default 'majeure' check (gravite in ('mineure', 'majeure', 'critique')),
  immobilise boolean not null default false,
  statut statut_alerte not null default 'ouverte',
  ouverte_le timestamptz not null default now(),
  resolue_le timestamptz,
  temps_arret_heures numeric(10,2),
  note_resolution text
);

-- 7. Photos stockées dans le bucket privé "tata-tc-photos"
create table if not exists public.medias_photos (
  id uuid primary key default gen_random_uuid(),
  client_uuid uuid not null unique,
  engin_id uuid not null references public.engins(id) on delete restrict,
  saisie_id uuid references public.saisies_quotidiennes(id) on delete set null,
  maintenance_id uuid references public.maintenances(id) on delete set null,
  storage_path text not null,
  mime_type text,
  taille_octets integer,
  ajoute_par uuid not null references public.profils(id) on delete restrict,
  cree_le timestamptz not null default now()
);

-- 8. Historique permanent des changements d'état
create table if not exists public.historique_etats (
  id uuid primary key default gen_random_uuid(),
  engin_id uuid not null references public.engins(id) on delete restrict,
  ancien_etat etat_engin,
  nouvel_etat etat_engin not null,
  index_horaire numeric(12,1),
  motif text,
  source_type text not null default 'manuel' check (source_type in ('saisie', 'maintenance', 'manuel')),
  source_id uuid,
  auteur_id uuid references public.profils(id) on delete set null,
  cree_le timestamptz not null default now()
);

-- 9. Journal d'audit immuable
create table if not exists public.journal_audit (
  id uuid primary key default gen_random_uuid(),
  table_cible text not null,
  entite_id uuid not null,
  action text not null check (action in ('INSERT', 'UPDATE', 'ARCHIVE')),
  auteur_id uuid references public.profils(id) on delete set null,
  anciennes_valeurs jsonb,
  nouvelles_valeurs jsonb,
  cree_le timestamptz not null default now()
);

-- 10. Configuration & historique des alertes e-mail
create table if not exists public.regles_alertes_email (
  id uuid primary key default gen_random_uuid(),
  evenement text not null unique check (evenement in (
    'nouvelle_panne',
    'engin_immobilise',
    'maintenance_proche',
    'maintenance_retard',
    'reparation_terminee',
    'rapport_periodique'
  )),
  actif boolean not null default true,
  destinataires text[] not null default '{}',
  seuil_jours integer not null default 7,
  seuil_heures integer not null default 50,
  modifie_le timestamptz not null default now()
);

create table if not exists public.journaux_emails (
  id uuid primary key default gen_random_uuid(),
  evenement text not null,
  destinataires text[] not null,
  sujet text not null,
  statut text not null check (statut in ('envoye', 'erreur')),
  erreur text,
  cree_le timestamptz not null default now()
);

-- Vue calculée des maintenances avec statut de retard automatique
create or replace view public.v_maintenances_statut as
select
  m.*,
  e.numero as engin_numero,
  e.index_horaire_actuel,
  case
    when m.statut in ('terminee', 'annulee') then m.statut::text
    when (m.prochaine_echeance_date is not null and m.prochaine_echeance_date < current_date)
      or (m.prochaine_echeance_index is not null and e.index_horaire_actuel >= m.prochaine_echeance_index)
      then 'en_retard'
    when (m.prochaine_echeance_date is not null and m.prochaine_echeance_date <= current_date + interval '7 days')
      or (m.prochaine_echeance_index is not null and (m.prochaine_echeance_index - e.index_horaire_actuel) <= 50)
      then 'a_venir'
    else m.statut::text
  end as statut_calcule
from public.maintenances m
join public.engins e on e.id = m.engin_id;

-- Déclencheur générique de mise à jour modifie_le + version
create or replace function public.fn_maj_horodatage()
returns trigger language plpgsql as $$
begin
  new.modifie_le = now();
  return new;
end;
$$;

create trigger trg_profils_maj before update on public.profils for each row execute function public.fn_maj_horodatage();
create trigger trg_engins_maj before update on public.engins for each row execute function public.fn_maj_horodatage();
create trigger trg_saisies_maj before update on public.saisies_quotidiennes for each row execute function public.fn_maj_horodatage();
create trigger trg_maintenances_maj before update on public.maintenances for each row execute function public.fn_maj_horodatage();

-- Déclencheur d'historique automatique des changements d'état d'engin
create or replace function public.fn_tracer_etat_engin()
returns trigger language plpgsql security definer as $$
begin
  if tg_op = 'INSERT' or old.etat is distinct from new.etat then
    insert into public.historique_etats (engin_id, ancien_etat, nouvel_etat, index_horaire, motif, source_type, auteur_id)
    values (new.id, case when tg_op = 'INSERT' then null else old.etat end, new.etat, new.index_horaire_actuel,
            case when tg_op = 'INSERT' then 'Mise en parc' else 'Changement d''état enregistré' end,
            'manuel', auth.uid());
  end if;
  return new;
end;
$$;

create trigger trg_engins_etat after insert or update on public.engins for each row execute function public.fn_tracer_etat_engin();

-- Déclencheur de mise à jour de l'index et de l'état à la saisie quotidienne + création d'alerte si panne
create or replace function public.fn_apres_saisie()
returns trigger language plpgsql security definer as $$
begin
  update public.engins
  set
    index_horaire_actuel = greatest(index_horaire_actuel, new.index_horaire),
    etat = new.etat_constate
  where id = new.engin_id;

  if new.type = 'panne' then
    insert into public.alertes_pannes (engin_id, saisie_id, declare_par, titre, description, gravite, immobilise, statut, ouverte_le)
    values (
      new.engin_id,
      new.id,
      new.agent_id,
      coalesce(nullif(new.probleme, ''), 'Panne signalée sur le terrain'),
      new.observation,
      case when new.etat_constate = 'a_l_arret' then 'critique' else 'majeure' end,
      new.etat_constate = 'a_l_arret',
      'ouverte',
      new.date_heure
    );
  end if;
  return new;
end;
$$;

create trigger trg_saisie_apres after insert on public.saisies_quotidiennes for each row execute function public.fn_apres_saisie();

-- Déclencheur de journal d'audit immuable
create or replace function public.fn_journal_audit()
returns trigger language plpgsql security definer as $$
begin
  insert into public.journal_audit (table_cible, entite_id, action, auteur_id, anciennes_valeurs, nouvelles_valeurs)
  values (
    tg_table_name,
    new.id,
    case when tg_op = 'INSERT' then 'INSERT' else 'UPDATE' end,
    auth.uid(),
    case when tg_op = 'UPDATE' then to_jsonb(old) else null end,
    to_jsonb(new)
  );
  return new;
end;
$$;

create trigger trg_audit_engins after insert or update on public.engins for each row execute function public.fn_journal_audit();
create trigger trg_audit_saisies after insert or update on public.saisies_quotidiennes for each row execute function public.fn_journal_audit();
create trigger trg_audit_maintenances after insert or update on public.maintenances for each row execute function public.fn_journal_audit();
create trigger trg_audit_alertes after insert or update on public.alertes_pannes for each row execute function public.fn_journal_audit();

-- Création automatique du profil lors d'une inscription Supabase Auth
-- Le tout premier compte créé devient Administrateur ; les suivants deviennent Opérateur.
create or replace function public.fn_creer_profil_auto()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  nb_profils integer;
begin
  select count(*) into nb_profils from public.profils;
  insert into public.profils (id, nom_complet, email, role, actif)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nom_complet', ''), split_part(new.email, '@', 1)),
    new.email,
    case when nb_profils = 0 then 'admin'::role_utilisateur else 'operateur'::role_utilisateur end,
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_auth_user_profil on auth.users;
create trigger trg_auth_user_profil
  after insert on auth.users
  for each row execute function public.fn_creer_profil_auto();

