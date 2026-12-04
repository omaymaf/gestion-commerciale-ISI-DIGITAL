# Étape de compilation
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copier le fichier du projet et restaurer les dépendances
COPY ["GestionCommerciale.Api.csproj", "./"]
RUN dotnet restore "GestionCommerciale.Api.csproj"

# Copier le reste du code et publier l'application
COPY . .
RUN dotnet publish "GestionCommerciale.Api.csproj" -c Release -o /app/publish

# Étape d'exécution
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app

COPY --from=build /app/publish .

# Render transmet le port dans la variable PORT
ENV ASPNETCORE_URLS=http://0.0.0.0:10000
EXPOSE 10000

ENTRYPOINT ["dotnet", "GestionCommerciale.Api.dll"]