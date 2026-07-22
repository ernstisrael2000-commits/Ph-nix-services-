# PROJECT.md — Neopay

## 1. Architecture générale

**Framework** : React 19 + Vite 6 (frontend SPA) + Express 4 (API serveur)

**Structure du projet**

```
neopay/
├── api/
│   ├── index.ts          # Adaptateur Vercel Serverless — importe src/api/router.ts
│   └── formations.ts     # Fonction Vercel standalone pour GET /api/formations
│                         # (zéro dépendance externe, bypass ESM/CJS Firebase)
├── src/
│   ├── api/
│   │   └── router.ts     # Source unique de toutes les routes API (50+ routes)
│   ├── components/       # Dashboards par rôle + composants partagés
│   ├── hooks/            # useAuth, useAdminFormations, etc.
│   ├── lib/
│   │   ├── firebase.ts   # Firebase client SDK (auth, firestore, storage)
│   │   └── email.ts      # Templates email Nodemailer
│   └── App.tsx           # Machine d'état de routage par rôle
├── public/               # Assets statiques
├── server.ts             # Serveur Express pour Replit / développement local
├── vercel.json           # Configuration Vercel
├── vite.config.ts        # Config Vite (build, HMR, chunks)
├── firebase-applet-config.json  # Config Firebase client (publique, commitée)
└── .env.example          # Toutes les variables d'environnement documentées
```

**Flux des données**

```
Navigateur
  └─▶ /api/*  ──▶  Vercel Serverless (api/index.ts)
                      └─▶ src/api/router.ts
                            └─▶ Firebase Admin SDK (Firestore, Storage, Auth)

  └─▶ /*      ──▶  dist/index.html  (SPA React, servi par Vercel CDN)
                      └─▶ Firebase Client SDK (auth, firestore)
```

---

## 2. Déploiement Vercel

### Commandes de build

| Commande | Usage |
|---|---|
| `npm run build` | Build production Vite → `dist/` |
| `npm run dev` | Développement local (Express + Vite middleware) |

### Configuration Vercel (vercel.json)

- `outputDirectory: "dist"` — dossier de sortie du build Vite
- `framework: null` — Vercel ne doit pas détecter automatiquement (pas Next.js)
- `api/index.ts` — adaptateur Express serverless, répond à `/api/*`
- `api/formations.ts` — fonction standalone, répond à `/api/formations`
- Rewrite `/*` → `dist/index.html` — SPA routing côté client

### Étapes de déploiement

1. Pusher le code sur GitHub
2. Connecter le repo sur [vercel.com](https://vercel.com)
3. Ajouter les variables d'environnement (voir tableau ci-dessous)
4. Déployer — aucune configuration supplémentaire requise

---

## 3. Variables d'environnement

| Variable | Utilisation | Obligatoire | Environnement |
|---|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | Firebase Admin SDK — accès serveur Firestore | ✅ Oui | Tous |
| `FIREBASE_DATABASE_ID` | ID de la base Firestore (défaut : `(default)`) | Non | Tous |
| `SMTP_USER` | Adresse Gmail pour les notifications email | Non | Production |
| `SMTP_PASS` | Mot de passe d'application Gmail | Non | Production |
| `RECAPTCHA_SECRET_KEY` | Vérification reCAPTCHA v2 côté serveur | Non | Tous |
| `RECAPTCHA_SITE_KEY` | Clé publique reCAPTCHA (injectée au build) | Non | Tous |
| `VAPID_PUBLIC_KEY` | Push notifications VAPID | Non | Production |
| `VAPID_PRIVATE_KEY` | Push notifications VAPID | Non | Production |
| `FIREBASE_VAPID_KEY` | Clé VAPID Firebase Cloud Messaging | Non | Production |
| `MONCASH_CONNECT_SECRET_KEY` | API paiement MonCash Connect | Non | Production |
| `MONCASH_WEBHOOK_SECRET` | Validation webhooks MonCash | Non | Production |
| `MONCASH_CONNECT_BASE_URL` | URL API MonCash (défaut fourni) | Non | Production |
| `MONCASHCONNECT_SECRET_KEY` | API MonCash Connect v2 | Non | Production |
| `MONCASHCONNECT_WEBHOOK_SECRET` | Validation webhooks MonCash v2 | Non | Production |
| `APP_URL` | URL publique de l'app (redirections paiement) | Non | Production |
| `SAFACILPAY_CLIENT_ID` | Paiement SafacilPay | Non | Production |
| `SAFACILPAY_CLIENT_SECRET` | Paiement SafacilPay | Non | Production |
| `GROQ_API_KEY` | Chat IA Groq | Non | Production |
| `ADMIN_EMAIL` | Email destinataire des notifications admin (défaut : `SMTP_USER`) | Non | Production |
| `FIREBASE_STORAGE_BUCKET` | Bucket Firebase Storage pour preuves de paiement | Non | Production |

> ⚠️ `FIREBASE_SERVICE_ACCOUNT` doit contenir le JSON brut du compte de service.
> Sur Vercel, encapsuler la valeur entre guillemets simples si elle contient des sauts de ligne.
> Le serveur gère aussi le format base64 en fallback.

> ⚠️ **Variables build-time** : `RECAPTCHA_SITE_KEY` et `FIREBASE_VAPID_KEY` sont injectées dans
> le bundle JavaScript **au moment du build** par Vite. Elles doivent être ajoutées dans
> Vercel → Project Settings → Environment Variables **avant** le premier déploiement.

---

## 4. Contraintes techniques

### Architecture serverless (Vercel)

- **Pas de serveur custom** : `server.ts` (Express avec `app.listen()`) est uniquement pour le développement local et Replit. Sur Vercel, c'est `api/index.ts` qui prend le relais.
- **Stateless** : chaque appel API est indépendant. Aucune variable globale n'est utilisée comme source de vérité persistante.
- **Durée max** : les fonctions Vercel sont limitées à 10 secondes (`maxDuration: 10` dans `vercel.json`).

### Firebase (base de données et auth)

- **Firebase Admin SDK** (`firebase-admin`) : uniquement côté serveur (`src/api/router.ts`). Jamais exposé au navigateur.
- **Firebase Client SDK** (`firebase`) : uniquement côté navigateur (`src/lib/firebase.ts`).
- **Base nommée** : `adminDb` utilise `getFirestore(adminApp, FIREBASE_DATABASE_ID)` — passer le bon ID est critique.
- **Config publique commitée** : `firebase-applet-config.json` contient les clés publiques Firebase (API key, project ID, etc.) — c'est normal et sécurisé.

### Fonction `api/formations.ts` (standalone)

Cette fonction existe pour contourner un bug ESM/CJS de `firebase-admin` sur Vercel. Elle accède directement à Firestore via l'API REST (OAuth2 + JWT manuel), sans importer firebase-admin. Ne pas la supprimer.

### Build Vite

- Les variables `RECAPTCHA_SITE_KEY` et `FIREBASE_VAPID_KEY` sont injectées dans le bundle frontend **au moment du build** via `vite.config.ts`. Elles doivent être définies dans Vercel avant de lancer le build.
- Le build produit `dist/` — c'est ce dossier que Vercel sert en CDN.

### Environnements recommandés

| Environnement | Base de données | Notes |
|---|---|---|
| Development (local) | Firebase projet de dev | `.env.local` non commité |
| Preview (Vercel PR) | Firebase projet de test | Éviter la base de prod |
| Production (Vercel) | Firebase projet de prod | Variables définies dans Vercel |
