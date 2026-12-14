# Home Care

Application de gestion de logements Airbnb et de leurs ménages.

- **Réservations importées automatiquement** depuis le calendrier Airbnb (lien iCal ; marche aussi avec Booking.com et Vrbo).
- **Ménages créés tout seuls** le jour du départ de chaque voyageur, assignés à l'agent habituel du logement.
- **Espace agent de ménage** sur téléphone : missions du jour, adresse et code d'accès, liste de contrôle, photos, remarques.
- **Tableau de bord** : arrivées, départs, ménages du jour et alertes (ménage en retard, agent non assigné, calendrier en erreur).
- **Calendrier** sur 14 jours de tous les logements.

## Démarrer en local

Prérequis : Node.js et pnpm.

```bash
pnpm install
cp .env.example .env.local     # puis remplir SESSION_SECRET (openssl rand -base64 32)
pnpm dev
```

Ouvrez http://localhost:3000 : la première visite propose de créer le compte administrateur.
La base de données (SQLite) est créée automatiquement dans `data/`.

## Relier un logement à Airbnb

1. Sur Airbnb : **Annonces → votre logement → Disponibilités → Connecter des calendriers → Exporter le calendrier**.
2. Copiez le lien `.ics`.
3. Dans Home Care : **Logements → Ajouter**, collez le lien dans « Lien du calendrier Airbnb ».

Les réservations sont relues à chaque clic sur **Synchroniser**. Pour une synchronisation automatique,
appelez régulièrement `GET /api/cron/sync` avec l'en-tête `Authorization: Bearer <CRON_SECRET>`.

## Technique

| | |
|---|---|
| Framework | Next.js 16 (App Router, Server Actions, Cache Components) |
| Style | Tailwind CSS 4 |
| Base de données | SQLite via libSQL + Drizzle ORM (migrations dans `drizzle/`) |
| Authentification | Sessions signées (JWT dans un cookie httpOnly), mots de passe bcrypt |

Commandes utiles :

```bash
pnpm dev          # serveur de développement
pnpm build        # compilation de production
pnpm typecheck    # vérification des types
pnpm lint         # vérification du code
pnpm db:generate  # nouvelle migration après modification de src/db/schema.ts
```

## Mise en ligne sur Vercel

L'application est prête pour Vercel (région Paris, `vercel.json`) avec :
- **Turso** pour la base de données (les migrations sont appliquées à chaque déploiement) ;
- **Vercel Blob** (accès privé) pour les photos ;
- une **tâche planifiée** quotidienne qui relit les calendriers Airbnb, en plus d'une relecture
  en arrière-plan à chaque ouverture du tableau de bord (si la dernière date de plus de 30 min).

Étapes :

1. **Turso** : créez un compte sur https://turso.tech, puis une base (région Paris ou Francfort).
   Notez son URL (`libsql://…`) et créez un jeton (*Create Token*).
2. **Vercel** : https://vercel.com/new → importez le dépôt GitHub.
   Avant de cliquer sur *Deploy*, ajoutez les variables d'environnement :
   `SESSION_SECRET`, `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `CRON_SECRET`, `APP_TIMEZONE`.
3. **Photos** : dans le projet Vercel → *Storage* → *Create* → *Blob* → reliez-le au projet
   (ajoute `BLOB_READ_WRITE_TOKEN`), puis redéployez.
4. Ouvrez l'adresse fournie par Vercel et créez le compte administrateur.

Sur l'offre gratuite de Vercel, la tâche planifiée ne peut tourner qu'une fois par jour.
Pour une synchronisation plus fréquente, un service gratuit comme https://cron-job.org peut appeler
`https://<votre-site>/api/cron/sync` toutes les 30 min avec l'en-tête `Authorization: Bearer <CRON_SECRET>`.
