# Dakar Bourguiba Automobile — plateforme de gestion

Boutique de pièces détachées, garage, dépannage, clients, stocks, devis/pro-forma, facturation et encaissements.
Stack : Next.js (App Router) · React · TypeScript · Tailwind CSS · Prisma · Neon PostgreSQL · Auth.js · Vercel.

## 1. Démarrage local (VS Code)

```bash
npm install
cp .env.example .env        # puis renseigner DATABASE_URL, DIRECT_URL, AUTH_SECRET, SEED_ADMIN_*
npx prisma migrate dev --name init
npx prisma migrate dev --create-only --name contraintes_stock
# copier le contenu de prisma/constraints.sql dans le fichier SQL créé, puis :
npx prisma migrate dev
npm run db:seed
npm run dev
```

Ouvrir http://localhost:3000. Connexion : l'email et le mot de passe définis dans `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
Les dossiers `prisma/migrations/` générés **doivent être committés** : Vercel les applique avec `prisma migrate deploy`.

## 2. Neon

1. Créer un projet Neon (région proche, ex. Europe).
2. `DATABASE_URL` = chaîne « pooled » ; `DIRECT_URL` = chaîne « direct » (utilisée par Prisma pour les migrations).
3. Utiliser une branche Neon distincte pour le développement et pour la production.

## 3. GitHub

```bash
git init && git add . && git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/VOTRE-COMPTE/dakar-bourguiba-automobile.git
git push -u origin main
```

Ne committez jamais `.env` (déjà dans `.gitignore`).

## 4. Vercel

1. Importer le dépôt GitHub dans Vercel (framework : Next.js).
2. Variables d'environnement : `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_URL` (URL publique).
3. Le script `vercel-build` exécute `prisma generate`, `prisma migrate deploy` puis `next build`.
4. Après le 1er déploiement, lancer le seed une fois depuis votre poste avec les variables de production : `npm run db:seed`.

## 5. Branding

Placer la bannière fournie dans `public/images/banniere.jpg` (affichée en fond de l'accueil). Logo, cachet et signature : URL à renseigner dans Admin > Paramètres.

## 6. Règles de gestion implémentées

| Règle | Où |
|---|---|
| Commande validée : stock **réservé** de façon atomique (pas de survente) | `services/orders.ts` |
| Commande annulée : réservations libérées | `updateOrderStatus` |
| Commande livrée : stock réel déduit + mouvement « VENTE » | `updateOrderStatus` |
| Pièce utilisée en réparation : sortie de stock tracée | `services/interventions.ts` |
| Devis accepté -> ordre de réparation (lignes sans pièce = main-d'œuvre) | `services/quotes.ts` |
| Pro-forma : estimation, jamais une facture payée | `services/invoices.ts` |
| Numérotation unique et chronologique (compteur en base, par année) | `lib/numbering.ts` |
| Paiements partiels, reste à payer, statut automatique | `recordInvoicePayment` |
| Paiement commande validé uniquement par le personnel | `validateOrderPayment` |
| Historique complet par client | Admin > Clients > fiche ; Mon compte |
| Journal d'audit des actions importantes | table `audit_logs` |
| Droits contrôlés côté serveur (layout, pages, actions) | `lib/permissions.ts`, `app/admin/actions.ts` |

## 7. Parcours d'une réparation

Identification client → véhicule → diagnostic → devis → validation client → pièces utilisées → main-d'œuvre → suivi → facturation → livraison du véhicule (historique conservé par véhicule).

## 8. Pas encore inclus (phases suivantes)

- Génération PDF A4 (devis, pro-forma, factures) avec cachet/signature, envoi WhatsApp/email.
- Paiements automatiques Wave / Orange Money (nécessitent contrats marchands et clés API) : validation manuelle en attendant.
- Téléversement de fichiers (images, cachet, signature) : pour l'instant par URL.
- Export Excel, graphiques interactifs, notifications.
- Réinitialisation de mot de passe, limitation de débit (anti-spam) sur les formulaires publics.

## 9. Tests

`npm test` (Vitest) : calculs de totaux, statuts de facture, prix promotionnel.
