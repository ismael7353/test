# Vendeo

```
backend/supabase/   SQL à exécuter dans l'ordre numérique : 01 à 10
backend/functions/  Edge Functions existantes
frontend/           React + Vite
  src/api/          accès Supabase (un fichier par ressource)
  src/hooks/        useSession, usePaginated
  src/components/   éléments réutilisables
  src/pages/        une page par route (+ dashboard/ pour les blocs du tableau de bord)
```

## Installation
1. Première installation : exécuter les fichiers `01` à `10` de `backend/supabase/` dans l'ordre. Si les migrations `01` à `09` sont déjà installées, exécuter uniquement `10_shop_facebook_contact.sql` (une seule fois).
2. Authentication > Providers : garder la confirmation par e-mail activée et configurer le modèle de confirmation avec `{{ .Token }}`. Configurer un fournisseur SMS si les comptes doivent pouvoir s’inscrire ou récupérer leur mot de passe par téléphone. Désactiver **Secure email change** si un utilisateur connecté par téléphone doit pouvoir ajouter un e-mail; cette adresse devra toujours être confirmée. Google et Facebook ne sont plus utilisés pour l'inscription.
3. Authentication > URL Configuration : ajouter l'adresse du site, `http://localhost:5173/profile`, `http://localhost:5173/verify` et `http://localhost:5173/reset-password` aux Redirect URLs. Ajouter les mêmes chemins pour le domaine de production.
4. `cd frontend && cp .env.example .env` puis renseigner URL et clé publishable/anon.
5. `npm install && npm run dev`
6. Déploiement : Vercel ou Netlify (routage SPA déjà configuré) avec les 2 variables d'environnement.

### Authentification
- Acheteurs et vendeurs choisissent un pseudo public unique et utilisent leur e-mail ou leur numéro de téléphone avec un mot de passe d'au moins 8 caractères pour s'inscrire et se connecter. Le pseudo (3 à 30 caractères : lettres sans accent, chiffres, `.`, `_` ou `-`) est affiché publiquement, mais ne sert pas d'identifiant de connexion.
- Les comptes existants continuent de se connecter avec leur e-mail ou téléphone. Ils peuvent choisir un pseudo public depuis leur profil. Les sessions restent enregistrées sur l'appareil et se renouvellent automatiquement.
- Un e-mail ajouté au profil doit être confirmé et peut ensuite servir à se connecter et à récupérer le mot de passe. Le numéro de téléphone de contact du profil est indépendant de l'identifiant de connexion.
- Aucune Edge Function supplémentaire n'est requise pour l'authentification; celle-ci utilise directement Supabase Auth.
- Le fichier `08_username_auth.sql` ajoute les pseudos uniques et restreint la lecture et l'envoi des messages aux participants de la conversation.
- Le fichier `09_manual_plan_requests.sql` ajoute les demandes Pro WhatsApp et les commandes d’administration pour confirmer le paiement et appliquer la durée choisie.
- Le fichier `10_shop_facebook_contact.sql` ajoute le lien Facebook des boutiques. Il doit être appliqué avant de déployer le code qui utilise ce champ.

## APK Android Capacitor et publication Uptodown

L’application Android embarque les fichiers web construits depuis `frontend/`; elle ne charge pas son interface depuis le site. Elle utilise néanmoins Supabase, les vidéos et les images hébergées, ainsi que WhatsApp/Facebook : la connexion Internet reste nécessaire pour ces fonctions. La PWA hébergée reste disponible indépendamment.

### Générer l’APK depuis GitHub

Le projet Android Capacitor (`frontend/android/`) et le workflow `.github/workflows/android.yml` sont dans le même dépôt que le code React. Pour chaque push touchant `frontend/`, GitHub Actions reconstruit l’interface et produit un APK debug.

1. Dans GitHub, ouvrir **Settings → Secrets and variables → Actions → Variables** et ajouter `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`. Elles sont intégrées au client public; ne jamais mettre de clé `service_role` ou autre secret dans une variable `VITE_*`.
2. Ajouter aussi `VITE_APP_URL` avec l’URL HTTPS publique canonique du site. Ajouter si nécessaire `VITE_VAPID_PUBLIC_KEY` et les variables `VITE_PAY_MVOLA`, `VITE_PAY_ORANGE`, `VITE_PAY_AIRTEL`.
3. Pousser les changements dans ce dépôt. Dans **Actions → Android APK**, télécharger l’artefact `vendeo-android-debug` produit par l’exécution. Il expire après 14 jours.
4. Pour une compilation locale, installer Android Studio et le SDK Android, puis depuis `frontend/` exécuter `npm ci`, `npm run build`, `npx cap sync android`, puis ouvrir le projet avec `npm run android:open`.

L’APK debug est destiné aux essais seulement. Uptodown demande normalement un APK release signé; ce workflow ne signe pas un APK de publication. Ne jamais déposer une clé de signature ou son mot de passe dans le dépôt. L’application Capacitor utilise maintenant le package `mg.vendeo.mobile`, distinct de la TWA `mg.vendeo.app` et de la fiche Uptodown rejetée : cette version est une nouvelle application et ne mettra pas à jour les installations portant l’ancien package. Conserver la clé créée pour `mg.vendeo.mobile` pour toutes ses mises à jour. Le fichier `public/.well-known/assetlinks.json` concerne uniquement la TWA `mg.vendeo.app`.

Avant une soumission, tester l’APK sur un appareil Android et remplacer les champs entre crochets des pages **Confidentialité** et **Conditions générales** par les coordonnées réelles de l’éditeur. Compléter les captures d’écran, la description et les informations demandées dans la [console développeurs Uptodown](https://www.uptodown.dev/). La décision d’acceptation appartient à Uptodown et ne peut pas être garantie.

### Authentification et liens natifs

Dans Supabase > Auth > URL Configuration, ajouter `mg.vendeo.mobile://app/**` aux Redirect URLs pour le rétablissement du mot de passe et la confirmation de changement d’adresse. Les liens de partage utilisent l’URL publique `VITE_APP_URL`, et le partage sortant ouvre la feuille de partage Android.

Le partage entrant depuis une autre application (share target) reste disponible pour la PWA web; il n’est pas encore configuré comme intent Android natif Capacitor. Le service worker PWA est désactivé dans l’APK.

### Économie de données sur Android

Le bouton d’économie de données dans la barre supérieure (également expliqué dans **Profil > Économie de données**) empêche le chargement préalable des vidéos et la lecture automatique des vidéos dans les stories. Les vidéos restent accessibles à la demande. Le réglage est mémorisé sur l’appareil; il ne rend pas les vidéos gratuites en données mobiles.

### Partager vers Vendeo depuis Android

Après installation de la PWA, Vendeo peut apparaître dans la feuille de partage Android pour recevoir un titre, du texte et un lien. Le contenu est proposé comme brouillon de publication; le vendeur doit vérifier le texte et ajouter les informations du produit avant de publier. Cette réception n’est pas encore disponible dans l’APK Capacitor.

## Réseau social et plans (nouveau)
- Exécuter aussi `backend/supabase/04_social_plans.sql` (profils, likes, commentaires, abonnés, paiements).
- Gratuit : 5 publications ; Pro : 15 000 Ar / 30 jours, illimité. Le vendeur paie par Mvola / Orange Money / Airtel Money puis saisit la référence dans « Plans et paiement ».
- Validation : vérifier la réception du SMS, puis dans le SQL Editor `select activate_plan('<id du paiement>');` (table `payments`).
- Numéros de réception : variables `VITE_PAY_MVOLA`, `VITE_PAY_ORANGE`, `VITE_PAY_AIRTEL` (à ajouter aussi dans les Secrets GitHub et le workflow si besoin).

## Stories, push, administration, premium (nouveau)
- Exécuter `07_stories_admin_premium.sql`. Administrateur : `update profiles set is_admin = true where id = (select id from auth.users where email = 'vous@mail.com');` puis page **Profil > Administration** (paiements à valider, signalements, boutiques vérifiées).
- Push PWA : exécuter `11_android_push.sql`, générer les clés VAPID et placer uniquement la clé publique dans `VITE_VAPID_PUBLIC_KEY`. Déployer `backend/functions/send-push` avec `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PUBLIC`, `VAPID_PRIVATE` et `WEBHOOK_SECRET`; créer le webhook `INSERT` sur `public.notifications` avec l’en-tête `x-webhook-secret`.
- Push natif Android : exécuter `12_native_push.sql`. Enregistrer dans Firebase l’application Android `mg.vendeo.mobile` et placer le `google-services.json` correspondant dans `android/app/` (ignoré par Git). Configurer `FIREBASE_SERVICE_ACCOUNT` comme secret de la fonction Supabase; ne jamais l’ajouter au frontend ou au dépôt. GitHub Actions peut recevoir `FIREBASE_CONFIG_JSON_B64` comme secret pour générer le fichier localement pendant le build. Le webhook `send-push` envoie alors les notifications natives Android et PWA.
- Vidéos et stories : compression des photos côté appareil ; vidéos limitées à 25 Mo (vérifier la limite de taille du bucket `posts` dans Supabase Storage).
- Proximité : seules les boutiques avec position (bouton « Utiliser ma position » à la création) apparaissent dans « Près de moi ».


## Qualité et sécurité
- Consulter `AMELIORATIONS.md` pour le détail des évolutions, la configuration et la checklist préproduction.
- Le fichier `.env` local est volontairement exclu de la distribution ; utiliser `.env.example`.
- Ne jamais exposer une clé Supabase `service_role` dans les variables `VITE_*`.
- Toute variable `VITE_*` est intégrée au bundle public. Le frontend ne doit contenir que des valeurs publiques, par exemple l’URL Supabase, sa clé `publishable`/`anon`, la clé publique VAPID et les numéros de réception des paiements. Ne placez jamais de clé `service_role`, de clé VAPID privée, de secret OAuth ou de mot de passe dans `frontend/.env` ou dans une variable `VITE_*` ; gardez ces secrets dans les fonctions backend et les variables serveur. Le fichier `frontend/.env` est ignoré par Git.
# test
