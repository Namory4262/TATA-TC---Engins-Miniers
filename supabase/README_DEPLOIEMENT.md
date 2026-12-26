# Guide de déploiement TATA TC (Supabase + Cloudflare Pages)

## 1. Configuration Supabase (Offre gratuite)
Limites : 500 Mo PostgreSQL, 1 Go Storage photos, pause après 7 jours d'inactivité (une vérification quotidienne évite la pause).

1. Créez un projet sur **supabase.com**.
2. Ouvrez **SQL Editor** et exécutez dans l'ordre :
   - `supabase/schema.sql`
   - `supabase/rls_policies.sql`
3. Dans **Authentication → Users**, créez le premier utilisateur Administrateur, puis insérez son profil dans `public.profils` avec `role = 'admin'`.
4. Dans **Project Settings → API**, récupérez :
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public key` → `VITE_SUPABASE_ANON_KEY`

## 2. Alertes e-mail (Edge Function + Resend gratuit)
Limites Resend gratuit : 3 000 e-mails/mois et 100 e-mails/jour.

```bash
npm install -g supabase
supabase login
supabase link --project-ref VOTRE_REF_PROJET
supabase secrets set RESEND_API_KEY="re_..." ALERT_FROM_EMAIL="alertes@votre-domaine.com"
supabase functions deploy send-alert
```

Configurez ensuite un **Database Webhook** sur `public.alertes_pannes` (`INSERT` et `UPDATE`) pointant vers `send-alert`, et une tâche `pg_cron` quotidienne pour les maintenances proches/en retard et le rapport périodique.

## 3. Hébergement PWA sur Cloudflare Pages (Offre gratuite)
Limites : bande passante illimitée, 500 builds/mois, HTTPS automatique (indispensable pour la caméra QR et l'installation PWA).

1. Poussez ce dépôt sur GitHub ou GitLab.
2. Sur **dash.cloudflare.com → Pages → Create a project**, connectez le dépôt.
3. Paramètres de build :
   - **Framework preset** : `Vite`
   - **Build command** : `npm run build`
   - **Output directory** : `dist`
4. Ajoutez les variables d'environnement :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Déployez et vérifiez l'installation sur Android (Chrome), iPhone (Safari → Partager → Sur l'écran d'accueil) et ordinateur.
