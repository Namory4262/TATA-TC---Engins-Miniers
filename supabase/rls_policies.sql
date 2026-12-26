-- TATA TC – Politiques de sécurité Row Level Security (RLS) pour Supabase
-- Connexion obligatoire sur toutes les tables métier et sur le stockage photos.

alter table public.profils enable row level security;
alter table public.engins enable row level security;
alter table public.engin_affectations enable row level security;
alter table public.saisies_quotidiennes enable row level security;
alter table public.maintenances enable row level security;
alter table public.alertes_pannes enable row level security;
alter table public.medias_photos enable row level security;
alter table public.historique_etats enable row level security;
alter table public.journal_audit enable row level security;
alter table public.regles_alertes_email enable row level security;
alter table public.journaux_emails enable row level security;

-- Fonctions utilitaires
create or replace function public.role_courant()
returns role_utilisateur language sql stable security definer as $$
  select role from public.profils where id = auth.uid() and actif = true;
$$;

create or replace function public.est_affecte_engin(target_engin_id uuid)
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.engin_affectations
    where engin_id = target_engin_id
      and utilisateur_id = auth.uid()
      and date_fin is null
  );
$$;

-- PROFILS
create policy "Lecture profils authentifiés" on public.profils
  for select to authenticated using (id = auth.uid() or public.role_courant() in ('admin', 'superviseur', 'mecanicien'));
create policy "Utilisateur crée son profil initial" on public.profils
  for insert to authenticated with check (id = auth.uid() and role = 'operateur');
create policy "Admin gère les profils" on public.profils
  for all to authenticated using (public.role_courant() = 'admin') with check (public.role_courant() = 'admin');

-- ENGINS
create policy "Lecture engins selon rôle" on public.engins
  for select to authenticated using (
    public.role_courant() in ('admin', 'superviseur', 'mecanicien')
    or public.est_affecte_engin(id)
  );
create policy "Admin crée/modifie engins" on public.engins
  for insert to authenticated with check (public.role_courant() = 'admin');
create policy "Admin ou Superviseur/Mécanicien met à jour état/index" on public.engins
  for update to authenticated using (public.role_courant() in ('admin', 'superviseur', 'mecanicien'))
  with check (public.role_courant() in ('admin', 'superviseur', 'mecanicien'));

-- AFFECTATIONS
create policy "Lecture affectations" on public.engin_affectations
  for select to authenticated using (utilisateur_id = auth.uid() or public.role_courant() in ('admin', 'superviseur'));
create policy "Admin gère affectations" on public.engin_affectations
  for all to authenticated using (public.role_courant() = 'admin') with check (public.role_courant() = 'admin');

-- SAISIES QUOTIDIENNES
create policy "Lecture saisies selon rôle" on public.saisies_quotidiennes
  for select to authenticated using (
    public.role_courant() in ('admin', 'superviseur', 'mecanicien')
    or public.est_affecte_engin(engin_id)
  );
create policy "Création saisie selon rôle" on public.saisies_quotidiennes
  for insert to authenticated with check (
    agent_id = auth.uid()
    and (
      public.role_courant() in ('admin', 'superviseur', 'mecanicien')
      or (public.role_courant() = 'operateur' and type in ('controle', 'panne') and public.est_affecte_engin(engin_id))
    )
  );
create policy "Validation ou modification saisie" on public.saisies_quotidiennes
  for update to authenticated using (
    public.role_courant() in ('admin', 'superviseur')
    or (public.role_courant() = 'mecanicien' and agent_id = auth.uid())
  );

-- MAINTENANCES
create policy "Lecture maintenances" on public.maintenances
  for select to authenticated using (
    public.role_courant() in ('admin', 'superviseur', 'mecanicien')
    or public.est_affecte_engin(engin_id)
  );
create policy "Création/MAJ maintenances" on public.maintenances
  for insert to authenticated with check (public.role_courant() in ('admin', 'superviseur', 'mecanicien'));
create policy "Modification maintenances" on public.maintenances
  for update to authenticated using (public.role_courant() in ('admin', 'superviseur', 'mecanicien'));

-- ALERTES PANNES
create policy "Lecture alertes" on public.alertes_pannes
  for select to authenticated using (
    public.role_courant() in ('admin', 'superviseur', 'mecanicien')
    or public.est_affecte_engin(engin_id)
  );
create policy "Déclaration alerte" on public.alertes_pannes
  for insert to authenticated with check (
    declare_par = auth.uid()
    and (public.role_courant() in ('admin', 'superviseur', 'mecanicien') or public.est_affecte_engin(engin_id))
  );
create policy "Traitement alerte" on public.alertes_pannes
  for update to authenticated using (public.role_courant() in ('admin', 'superviseur', 'mecanicien'));

-- HISTORIQUE & AUDIT (lecture seule, aucune suppression)
create policy "Lecture historique états" on public.historique_etats
  for select to authenticated using (
    public.role_courant() in ('admin', 'superviseur', 'mecanicien')
    or public.est_affecte_engin(engin_id)
  );
create policy "Lecture audit réservée Admin/Superviseur" on public.journal_audit
  for select to authenticated using (public.role_courant() in ('admin', 'superviseur'));

-- RÈGLES E-MAIL & JOURNAUX
create policy "Admin gère alertes e-mail" on public.regles_alertes_email
  for all to authenticated using (public.role_courant() = 'admin') with check (public.role_courant() = 'admin');
create policy "Admin/Superviseur lit journaux e-mails" on public.journaux_emails
  for select to authenticated using (public.role_courant() in ('admin', 'superviseur'));

-- MEDIAS PHOTOS
create policy "Lecture photos selon rôle" on public.medias_photos
  for select to authenticated using (
    public.role_courant() in ('admin', 'superviseur', 'mecanicien')
    or public.est_affecte_engin(engin_id)
  );
create policy "Ajout photos authentifié" on public.medias_photos
  for insert to authenticated with check (
    ajoute_par = auth.uid()
    and (public.role_courant() in ('admin', 'superviseur', 'mecanicien') or public.est_affecte_engin(engin_id))
  );

-- Bucket privé Supabase Storage (à exécuter dans SQL Editor)
insert into storage.buckets (id, name, public)
values ('tata-tc-photos', 'tata-tc-photos', false)
on conflict (id) do nothing;

create policy "Lecture bucket privé authentifiée" on storage.objects
  for select to authenticated using (bucket_id = 'tata-tc-photos');
create policy "Upload bucket privé authentifié" on storage.objects
  for insert to authenticated with check (bucket_id = 'tata-tc-photos');
