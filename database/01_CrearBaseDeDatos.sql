/* InternetBanking - SQL Server 2025
   Ejecutar en SQL Server Management Studio con un usuario autorizado. */
IF DB_ID(N'InternetBankingDB') IS NULL
BEGIN
    CREATE DATABASE [InternetBankingDB];
END;
GO

PRINT N'Base de datos InternetBankingDB creada o ya existente.';
PRINT N'Inicia la API una vez: Entity Framework Core creará las tablas si faltan.';
GO
