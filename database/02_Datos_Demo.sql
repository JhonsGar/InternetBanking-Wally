/* DATOS FICTICIOS PARA PRUEBAS ACADÉMICAS.
   Ejecutar DESPUÉS de iniciar la API por primera vez (para crear las tablas).
   No son datos de clientes reales. El acceso de demostración se realiza con esta cédula:
   001-1234567-8
*/
USE [InternetBankingDB];
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Clientes WHERE Cedula = N'00112345678')
BEGIN
    INSERT INTO dbo.Clientes (Nombre, Apellido, Cedula, Telefono, Direccion, Activo)
    VALUES (N'María', N'Rodríguez', N'00112345678', N'809-555-0101', N'Santo Domingo', 1);
END;
GO

DECLARE @ClienteId INT = (SELECT Id FROM dbo.Clientes WHERE Cedula = N'00112345678');

IF NOT EXISTS (SELECT 1 FROM dbo.Cuentas WHERE NumeroCuenta = N'AH-0001-1001')
BEGIN
    INSERT INTO dbo.Cuentas (NumeroCuenta, Saldo, TipoCuenta, Moneda, Activa, ClienteId)
    VALUES (N'AH-0001-1001', 125000.00, N'Ahorros', N'DOP', 1, @ClienteId);
END;

IF NOT EXISTS (SELECT 1 FROM dbo.Cuentas WHERE NumeroCuenta = N'CC-0001-2002')
BEGIN
    INSERT INTO dbo.Cuentas (NumeroCuenta, Saldo, TipoCuenta, Moneda, Activa, ClienteId)
    VALUES (N'CC-0001-2002', 48750.50, N'Corriente', N'DOP', 1, @ClienteId);
END;
GO

DECLARE @CuentaAhorro INT = (SELECT Id FROM dbo.Cuentas WHERE NumeroCuenta = N'AH-0001-1001');
DECLARE @CuentaCorriente INT = (SELECT Id FROM dbo.Cuentas WHERE NumeroCuenta = N'CC-0001-2002');

IF NOT EXISTS (SELECT 1 FROM dbo.Transacciones WHERE Referencia = N'DEMO-DEP-0001')
BEGIN
    INSERT INTO dbo.Transacciones (CuentaId, CuentaDestinoId, Referencia, Tipo, Monto, Descripcion, Fecha, Estado)
    VALUES (@CuentaAhorro, NULL, N'DEMO-DEP-0001', N'Credito', 125000.00,
            N'Saldo inicial de demostración', DATEADD(DAY, -5, SYSUTCDATETIME()), N'Completada');
END;

IF NOT EXISTS (SELECT 1 FROM dbo.Transacciones WHERE Referencia = N'DEMO-TRF-0002')
BEGIN
    INSERT INTO dbo.Transacciones (CuentaId, CuentaDestinoId, Referencia, Tipo, Monto, Descripcion, Fecha, Estado)
    VALUES (@CuentaCorriente, @CuentaAhorro, N'DEMO-TRF-0002', N'Credito', 48750.50,
            N'Saldo inicial de demostración', DATEADD(DAY, -2, SYSUTCDATETIME()), N'Completada');
END;
GO

PRINT N'Datos de demostración insertados o ya existentes.';
GO
