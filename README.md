# Gestion commerciale – ISI Digital

## Prérequis
- .NET SDK 8
- Node.js et npm
- SQL Server LocalDB pour le développement local
- PostgreSQL pour l'environnement Render

## Lancer le backend

En local, le projet sélectionne SQL Server avec `DatabaseProvider=SqlServer` et la chaîne LocalDB de `GestionCommercialeBackend\GestionCommerciale.Api\appsettings.Development.json`.

La clé de signature JWT ne doit pas être enregistrée dans Git. Depuis le dossier `GestionCommercialeBackend\GestionCommerciale.Api`, configurez-la avec .NET User Secrets :

```powershell
dotnet user-secrets set "Jwt:Key" "<clé aléatoire d'au moins 32 octets>"
```

Le backend applique au démarrage les migrations correspondant au fournisseur sélectionné. Les migrations SQL Server et PostgreSQL sont séparées par contexte. Pour exécuter des migrations EF à la main, choisissez toujours le bon contexte :

```powershell
# SQL Server / LocalDB
dotnet ef database update --context AppDbContext

# PostgreSQL : définissez d'abord ConnectionStrings__Default vers la base PostgreSQL voulue
dotnet ef database update --context PostgreSqlDbContext
```

Ne lancez pas la commande PostgreSQL avec une chaîne SQL Server. Pour l'exécution normale sur Render, `DATABASE_URL` est aussi acceptée par l'application.

L'API n'accepte pas les requêtes commerciales anonymes : les routes clients, produits et commandes requièrent un JWT.

## Lancer le frontend

Depuis `GestionCommercialeFrontend` :

```powershell
npm install
npm start
```

Ouvrez `http://localhost:4200`. Les jetons d'accès sont conservés en mémoire uniquement : après un rechargement du navigateur, il faut se reconnecter. Aucun bouton « Remember me » n'est affiché.

## Variables de production

Sur Render, configurez les variables suivantes dans le service backend :

- `DatabaseProvider=PostgreSQL`
- `ConnectionStrings__Default` avec une chaîne Npgsql, **ou** `DATABASE_URL` avec l'URL PostgreSQL fournie par Render
- `Jwt__Key` : clé secrète aléatoire de 32 octets minimum
- `Jwt__Issuer=gestion-commerciale-api`
- `Jwt__Audience=gestion-commerciale-angular`
- `Jwt__AccessTokenMinutes=15`
- `Google__ClientId` : identifiant client Google Cloud, lorsque Google Sign-In est configuré

`Google__ClientId` est également nécessaire dans `environment.ts` et `environment.production.ts` pour afficher le bouton Google. Cet identifiant client est public, contrairement à un secret client Google. Ajoutez `http://localhost:4200` et le domaine Vercel dans les origines JavaScript autorisées de Google Cloud.

Le flux Google vérifie le jeton d'identité côté backend. Il ne fonctionne réellement qu'après la configuration du client ID dans Google Cloud et dans les deux applications. Les identifiants Google et la clé JWT ne doivent jamais être commités.

Vercel doit construire Angular en configuration de production afin d'utiliser `environment.production.ts`. Le backend accepte l'origine Vercel configurée dans sa politique CORS.

## Captures d'écran

Ajouter, si possible, quelques captures de l'application dans le dossier `docs/screenshots/` et les afficher ici.
