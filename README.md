# Dakar Bourguiba Automobile — plateforme de gestion (v1.2.0)

Boutique de pièces détachées, garage, dépannage, clients, véhicules, stocks, devis/pro-forma, factures PDF, encaissements, fournisseurs.
Stack : Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Prisma 6 · Neon PostgreSQL · Auth.js · Vercel · Vercel Blob.

## 1. Déploiement sur Vercel (première fois)

1. **GitHub** : remplacez le contenu du dépôt par ce projet (ou créez un nouveau dépôt) puis `git push`.
2. **Neon** : créez un projet. Copiez deux chaînes : `DATABASE_URL` (pooled) et `DIRECT_URL` (direct, « Connection pooling » désactivé).
3. **Vercel** : importez le dépôt (framework Next.js) et ajoutez ces variables pour **Production** :
   - `DATABASE_URL`, `DIRECT_URL`
   - `AUTH_SECRET` (générer : `openssl rand -base64 32`)
   - `AUTH_URL` = URL publique du site (ex. `https://votre-projet.vercel.app`)
   - `BLOB_READ_WRITE_TOKEN` : Vercel > Storage > Blob > créer un store et le lier au projet
4. Déployez. Le script `vercel-build` exécute `prisma generate`, `prisma db push` (crée les tables dans Neon) puis `next build`.
5. **Seed** (une seule fois, depuis votre poste) : créez un `.env` avec `DATABASE_URL`, `DIRECT_URL`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (10 caractères min.), puis :
   ```bash
   npm install
   npm run db:seed
   ```
   Cela crée les rôles, le compte administrateur, les prestations et les coordonnées de l'entreprise.
6. Connectez-vous sur `/connexion` avec ce compte administrateur.

> `prisma db push` convient à une première installation sur base vide. Dès que le site contient de vraies données, passez aux migrations :
> `npx prisma migrate dev --name init`, committez `prisma/migrations/`, puis remplacez dans `package.json` `prisma db push --skip-generate` par `prisma migrate deploy`.
> (Si la base a déjà été créée par `db push`, exécutez d'abord `npx prisma migrate resolve --applied <nom_de_la_migration>`.)

## 2. Développement local

```bash
npm install
cp .env.example .env     # renseigner les variables
npx prisma db push
npm run db:seed
npm run dev              # http://localhost:3000
npm test                 # calculs, statuts, génération PDF
```

## 3. Après l'installation

- Placez la bannière officielle dans `public/images/banniere.jpg`.
- Admin > **Logo, cachet, signature** : téléversez le logo, le cachet (PNG transparent) et la signature, réglez leur position, vérifiez avec « Aperçu PDF ».
- Admin > **Paramètres** : taux de taxe (à confirmer avec votre comptable), frais et zones de livraison.
- Optionnel : exécutez `prisma/constraints.sql` dans la console SQL de Neon (garde-fous de cohérence du stock et des factures).
- Le pied de page public (téléphones, email) se modifie dans `app/(public)/layout.tsx` (constante `FOOTER`).

## 4. Règles de gestion implémentées

- Commande validée : stock réservé de façon atomique (pas de survente). Annulée : réservation libérée. Livrée : stock réel déduit (mouvement « Vente »).
- Pièce utilisée en réparation : sortie de stock immédiate et tracée.
- Devis accepté -> ordre de réparation. Pro-forma = estimation, jamais une facture payée.
- Numérotation unique et chronologique (compteur en base, par année). Paiements partiels, reste à payer et statut calculés.
- Paiement d'une commande validé uniquement par le personnel (Wave/Orange Money en validation manuelle).
- Historique complet par client ; journal d'audit ; droits contrôlés côté serveur ; trois rôles : ADMINISTRATEUR, GESTIONNAIRE, CLIENT.

## 5. Pas encore inclus

Paiement automatique Wave/Orange Money (contrats marchands requis), envoi email par SMTP (le bouton ouvre la messagerie), export Excel, graphiques interactifs, réinitialisation de mot de passe, limitation anti-spam des formulaires publics.
