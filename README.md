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

## Scanner le QR Code et tester l'application

<img width="304" height="316" alt="ScannApp" src="https://github.com/user-attachments/assets/8fad2350-64d1-4c4a-9757-800319c98ec7" />

