# Correction du schéma Prisma

Erreur corrigée : « The relation field `user` on model `Cart` is missing an opposite relation field on the model `User` »
(et la même erreur sur `StockMovement.user`, qui apparaît juste après).

## Appliquer la correction

Depuis la racine du projet (là où se trouve le dossier `prisma/`) :

```bash
node fix-schema.mjs            # ajoute les relations manquantes sur model User
# node fix-schema.mjs --pdf    # à utiliser seulement si vous avez appliqué la mise à jour PDF/téléversement
npx prisma format
npx prisma validate            # doit répondre : The schema is valid
```

Le script ne touche à rien si les lignes existent déjà et crée `prisma/schema.prisma.bak`.

## Migrations, puis GitHub

```bash
npx prisma migrate dev --name init
git add .
git commit -m "Corrige les relations du schema Prisma"
git push
```

Le dossier `prisma/migrations/` doit être commité : Vercel l'applique avec `prisma migrate deploy`.
Ajoutez `prisma/schema.prisma.bak` à `.gitignore` ou supprimez-le avant le commit.

## Si le build échoue ensuite sur des champs inconnus (reserved, Counter, ...)

Votre code est de la version complète mais le schéma est celui du premier ZIP. Repartez du ZIP complet v1.1.0.
