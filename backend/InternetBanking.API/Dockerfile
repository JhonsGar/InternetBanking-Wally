# ==========================================
# ETAPA 1: Compilación (Build)
# ==========================================
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

# Copia el archivo del proyecto y restaura las dependencias
COPY ["InternetBanking.API/InternetBanking.API.csproj", "InternetBanking.API/"]
RUN dotnet restore "InternetBanking.API/InternetBanking.API.csproj"

# Copia todo el código y compila en modo Release
COPY . .
WORKDIR "/src/InternetBanking.API"
RUN dotnet publish "InternetBanking.API.csproj" -c Release -o /app/publish

# ==========================================
# ETAPA 2: Ejecución (Runtime)
# ==========================================
FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app

# Instala el controlador ODBC de SQL Server 18 (necesario para conectarse a SQL Server 2025)
USER root
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl gnupg2 unixodbc-dev apt-transport-https \
    && curl https://packages.microsoft.com/keys/microsoft.asc | apt-key add - \
    && curl https://packages.microsoft.com/config/debian/11/prod.list > /etc/apt/sources.list.d/mssql-release.list \
    && apt-get update \
    && ACCEPT_EULA=Y apt-get install -y --no-install-recommends msodbcsql18 \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*
USER app

# Expone el puerto que Render usará
EXPOSE 8080

# Copia los archivos compilados de la etapa 1
COPY --from=build /app/publish .

# Comando para arrancar tu API
ENTRYPOINT ["dotnet", "InternetBanking.API.dll"]