/* DATOS FICTICIOS PARA PROBAR DEPÓSITOS Y TRANSFERENCIAS A VARIOS CLIENTES.
   Ejecutar opcionalmente DESPUÉS de iniciar la API y ejecutar 02_Datos_Demo.sql.
   Crea tres clientes de demostración y dos cuentas DOP por cliente.
   No genera duplicados si se ejecuta más de una vez. */
USE [InternetBankingDB];
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Clientes WHERE Cedula = N'00200000022')
    INSERT INTO dbo.Clientes (Nombre, Apellido, Cedula, Telefono, Direccion, Activo)
    VALUES (N'Ana', N'Pérez', N'00200000022', N'809-555-0102', N'Santo Domingo', 1);

IF NOT EXISTS (SELECT 1 FROM dbo.Clientes WHERE Cedula = N'00300000033')
    INSERT INTO dbo.Clientes (Nombre, Apellido, Cedula, Telefono, Direccion, Activo)
    VALUES (N'Luis', N'Martínez', N'00300000033', N'809-555-0103', N'Santiago', 1);

IF NOT EXISTS (SELECT 1 FROM dbo.Clientes WHERE Cedula = N'00400000044')
    INSERT INTO dbo.Clientes (Nombre, Apellido, Cedula, Telefono, Direccion, Activo)
    VALUES (N'Carlos', N'Gómez', N'00400000044', N'809-555-0104', N'San Cristóbal', 1);
GO

DECLARE @AnaId INT = (SELECT Id FROM dbo.Clientes WHERE Cedula = N'00200000022');
DECLARE @LuisId INT = (SELECT Id FROM dbo.Clientes WHERE Cedula = N'00300000033');
DECLARE @CarlosId INT = (SELECT Id FROM dbo.Clientes WHERE Cedula = N'00400000044');

IF NOT EXISTS (SELECT 1 FROM dbo.Cuentas WHERE NumeroCuenta = N'AH-0002-1001')
    INSERT INTO dbo.Cuentas (NumeroCuenta, Saldo, TipoCuenta, Moneda, Activa, ClienteId)
    VALUES (N'AH-0002-1001', 50000.00, N'Ahorros', N'DOP', 1, @AnaId);
IF NOT EXISTS (SELECT 1 FROM dbo.Cuentas WHERE NumeroCuenta = N'CC-0002-2001')
    INSERT INTO dbo.Cuentas (NumeroCuenta, Saldo, TipoCuenta, Moneda, Activa, ClienteId)
    VALUES (N'CC-0002-2001', 18000.00, N'Corriente', N'DOP', 1, @AnaId);

IF NOT EXISTS (SELECT 1 FROM dbo.Cuentas WHERE NumeroCuenta = N'AH-0003-1001')
    INSERT INTO dbo.Cuentas (NumeroCuenta, Saldo, TipoCuenta, Moneda, Activa, ClienteId)
    VALUES (N'AH-0003-1001', 75000.00, N'Ahorros', N'DOP', 1, @LuisId);
IF NOT EXISTS (SELECT 1 FROM dbo.Cuentas WHERE NumeroCuenta = N'CC-0003-2001')
    INSERT INTO dbo.Cuentas (NumeroCuenta, Saldo, TipoCuenta, Moneda, Activa, ClienteId)
    VALUES (N'CC-0003-2001', 12000.00, N'Corriente', N'DOP', 1, @LuisId);

IF NOT EXISTS (SELECT 1 FROM dbo.Cuentas WHERE NumeroCuenta = N'AH-0004-1001')
    INSERT INTO dbo.Cuentas (NumeroCuenta, Saldo, TipoCuenta, Moneda, Activa, ClienteId)
    VALUES (N'AH-0004-1001', 32000.00, N'Ahorros', N'DOP', 1, @CarlosId);
IF NOT EXISTS (SELECT 1 FROM dbo.Cuentas WHERE NumeroCuenta = N'CC-0004-2001')
    INSERT INTO dbo.Cuentas (NumeroCuenta, Saldo, TipoCuenta, Moneda, Activa, ClienteId)
    VALUES (N'CC-0004-2001', 9500.00, N'Corriente', N'DOP', 1, @CarlosId);
GO

/* Registra los movimientos iniciales para que cada cuenta tenga historial. */
DECLARE @CuentasDemo TABLE (NumeroCuenta NVARCHAR(30), Referencia NVARCHAR(50), Monto DECIMAL(18,2));
INSERT INTO @CuentasDemo (NumeroCuenta, Referencia, Monto)
VALUES
    (N'AH-0002-1001', N'DEMO-ANA-AHORRO', 50000.00),
    (N'CC-0002-2001', N'DEMO-ANA-CORRIENTE', 18000.00),
    (N'AH-0003-1001', N'DEMO-LUIS-AHORRO', 75000.00),
    (N'CC-0003-2001', N'DEMO-LUIS-CORRIENTE', 12000.00),
    (N'AH-0004-1001', N'DEMO-CARLOS-AHORRO', 32000.00),
    (N'CC-0004-2001', N'DEMO-CARLOS-CORRIENTE', 9500.00);

INSERT INTO dbo.Transacciones (CuentaId, CuentaDestinoId, Referencia, Tipo, Monto, Descripcion, Fecha, Estado)
SELECT c.Id, NULL, d.Referencia, N'Credito', d.Monto,
       N'Saldo inicial ficticio para pruebas', SYSUTCDATETIME(), N'Completada'
FROM @CuentasDemo AS d
INNER JOIN dbo.Cuentas AS c ON c.NumeroCuenta = d.NumeroCuenta
WHERE NOT EXISTS (SELECT 1 FROM dbo.Transacciones AS t WHERE t.Referencia = d.Referencia);
GO

PRINT N'Clientes y cuentas ficticias para pruebas masivas insertados o ya existentes.';
GO
