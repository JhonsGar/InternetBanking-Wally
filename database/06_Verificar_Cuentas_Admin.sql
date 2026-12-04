/* Verificación de cuentas abiertas desde el panel administrativo. */
USE [InternetBankingDB];
GO

SELECT
    c.Id AS ClienteId,
    CONCAT(c.Nombre, N' ', c.Apellido) AS Cliente,
    c.Cedula,
    a.Id AS CuentaId,
    a.NumeroCuenta,
    a.TipoCuenta,
    a.Moneda,
    a.Saldo,
    CASE WHEN a.Activa = 1 THEN N'Activa' ELSE N'Inactiva' END AS Estado
FROM dbo.Cuentas AS a
INNER JOIN dbo.Clientes AS c ON c.Id = a.ClienteId
ORDER BY c.Nombre, c.Apellido, a.Id DESC;
GO

/* Movimientos de depósitos y transferencias realizados sobre las cuentas. */
SELECT TOP (200)
    t.Id,
    t.Referencia,
    t.CuentaId,
    origen.NumeroCuenta AS Cuenta,
    t.CuentaDestinoId,
    destino.NumeroCuenta AS CuentaRelacionada,
    t.Tipo,
    t.Monto,
    t.Descripcion,
    t.Fecha,
    t.Estado
FROM dbo.Transacciones AS t
LEFT JOIN dbo.Cuentas AS origen ON origen.Id = t.CuentaId
LEFT JOIN dbo.Cuentas AS destino ON destino.Id = t.CuentaDestinoId
ORDER BY t.Fecha DESC, t.Id DESC;
GO
