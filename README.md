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

## Mise en production (à prévoir)

- Base de données : [Turso](https://turso.tech) (`DATABASE_URL=libsql://…` + `DATABASE_AUTH_TOKEN`).
- Photos : stockées dans `data/uploads/` ; sur un hébergement sans disque persistant (Vercel), il faudra un stockage d'objets (S3, Vercel Blob…).
