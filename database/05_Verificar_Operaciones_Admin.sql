/* Verificación de depósitos y transferencias administrativas.
   Ejecutar después de realizar operaciones desde el panel web. */
USE [InternetBankingDB];
GO

PRINT N'Últimos movimientos de depósitos y transferencias:';
SELECT TOP (200)
    t.Id,
    t.Referencia,
    t.Tipo,
    t.Monto,
    c.Moneda,
    c.NumeroCuenta,
    cl.Nombre + N' ' + cl.Apellido AS Cliente,
    t.CuentaDestinoId,
    t.Descripcion,
    t.Fecha,
    t.Estado
FROM dbo.Transacciones AS t
INNER JOIN dbo.Cuentas AS c ON c.Id = t.CuentaId
INNER JOIN dbo.Clientes AS cl ON cl.Id = c.ClienteId
ORDER BY t.Fecha DESC, t.Id DESC;
GO

PRINT N'Saldos actuales de las cuentas:';
SELECT
    cl.Id AS ClienteId,
    cl.Nombre + N' ' + cl.Apellido AS Cliente,
    cl.Cedula,
    c.Id AS CuentaId,
    c.NumeroCuenta,
    c.TipoCuenta,
    c.Moneda,
    c.Saldo,
    c.Activa
FROM dbo.Clientes AS cl
INNER JOIN dbo.Cuentas AS c ON c.ClienteId = cl.Id
ORDER BY cl.Nombre, cl.Apellido, c.NumeroCuenta;
GO
