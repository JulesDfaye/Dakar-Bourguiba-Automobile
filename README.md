# Dakar Bourguiba Automobile

Plateforme professionnelle de gestion automobile : boutique de pièces détachées, garage, dépannage, clients, véhicules, stocks, devis, factures et tableau de bord.

## Technologies

- Next.js App Router
- React et TypeScript
- Tailwind CSS
- Prisma ORM
- PostgreSQL Neon
- NextAuth
- Vercel

## Installation

```bash
npm install
cp .env.example .env
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

## Compte administrateur initial

Email : admin@dakarbourguiba.sn  
Mot de passe : Admin@2026  

Changez ce mot de passe immédiatement après la première connexion.

## Déploiement

1. Créez un dépôt GitHub.
2. Poussez le projet.
3. Importez le dépôt dans Vercel.
4. Ajoutez DATABASE_URL, DIRECT_URL, NEXTAUTH_URL et NEXTAUTH_SECRET.
5. Définissez le Build Command : `prisma generate && next build`.
6. Exécutez `npx prisma migrate deploy` pour appliquer les migrations en production.
