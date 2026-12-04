# Mini-projet – Gestion commerciale

## Prérequis
- .NET SDK (version utilisée par le back-end)
- Node.js et npm
- Angular CLI
- SQL Server

## Lancer le back-end
1. Ouvrir un terminal dans le dossier du back-end.
2. Configurer la chaîne de connexion à SQL Server dans `appsettings.json`.
3. Appliquer les migrations, si nécessaire :
   ```bash
   dotnet ef database update
   ```
4. Lancer l’API :
   ```bash
   dotnet run
   ```
5. Ouvrir Swagger à l’adresse indiquée dans le terminal.

## Lancer le front-end
1. Ouvrir un autre terminal dans le dossier du front-end.
2. Installer les dépendances :
   ```bash
   npm install
   ```
3. Démarrer l’application :
   ```bash
   ng serve
   ```
4. Ouvrir `http://localhost:4200` dans le navigateur.

## Authentification
Si l’application utilise une authentification, indiquer ici l’URL de connexion et les identifiants de test.  
Sinon : **Aucune authentification n’est mise en place.**

## Captures d’écran
Ajouter, si possible, quelques captures de l’application dans le dossier `docs/screenshots/` et les afficher ici.

