# Mise à jour : PDF (factures, pro-forma, devis) + téléversement de fichiers

À appliquer sur le projet existant (copier les fichiers de ce ZIP en conservant les chemins ; `next.config.ts` remplace l'ancien).

## 1. Dépendances
```bash
npm install pdf-lib @vercel/blob
```

## 2. Schéma Prisma : ajouter dans `model CompanySetting`
```prisma
  stampX         Int @default(330)
  stampY         Int @default(110)
  stampWidth     Int @default(120)
  signatureX     Int @default(455)
  signatureY     Int @default(110)
  signatureWidth Int @default(100)
```
Puis : `npx prisma migrate dev --name pdf_et_uploads` (et committer le dossier de migration).

## 3. Variables d'environnement
- `BLOB_READ_WRITE_TOKEN` : Vercel > Storage > Blob > créer un store, le lier au projet (le token est ajouté automatiquement), puis `vercel env pull` pour le local.
- `AUTH_SECRET` (déjà présent) sert aussi à signer les liens partagés ; `AUTH_URL` doit être l'URL publique du site.

## 4. Liens à ajouter (fichiers existants)
Dans `app/admin/layout.tsx`, tableau `links` : `["/admin/documents", "Documents PDF"]`.
Pour les administrateurs, ajouter aussi `["/admin/parametres/documents", "Logo, cachet, signature"]`.
Dans `app/admin/produits/[id]/page.tsx`, ajouter un lien `<Link href={`/admin/produits/${p.id}/images`}>Gérer les images</Link>`.
Sur les pages détail (facture ou devis), on peut afficher les boutons avec :
`<DocumentActions kind="facture" id={inv.id} reference={inv.reference} phone={inv.customer.phone} email={inv.customer.email} />`
(`kind="devis"` pour devis et pro-forma ; import depuis `@/components/document-actions`).

## 5. Fonctionnement
- `/documents/facture/[id]` et `/documents/devis/[id]` : PDF A4 en aperçu (impression depuis le lecteur PDF) ; `?download=1` télécharge ; `?cachet=0&signature=0` masque cachet et signature.
- Accès : personnel (tous les documents) ; client (uniquement les siens, devis brouillons exclus).
- WhatsApp / email : lien signé valable 30 jours (`/documents/public/...`). L'email ouvre le client de messagerie (mailto) : l'envoi automatique par SMTP n'est pas encore branché.
- `/documents/apercu` (administrateur) : PDF d'exemple pour régler la position du cachet et de la signature.
- Téléversements : logo (PNG/JPEG), cachet et signature (PNG), images produits (PNG/JPEG/WebP), 4 Mo max, format vérifié sur le contenu du fichier.
