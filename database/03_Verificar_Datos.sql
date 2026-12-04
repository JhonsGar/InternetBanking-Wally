USE [InternetBankingDB];
GO

SELECT Id, Nombre, Apellido, Cedula, Telefono, Activo
FROM dbo.Clientes;

SELECT Id, NumeroCuenta, TipoCuenta, Moneda, Saldo, Activa, ClienteId
FROM dbo.Cuentas;

SELECT Id, CuentaId, CuentaDestinoId, Referencia, Tipo, Monto, Descripcion, Fecha, Estado
FROM dbo.Transacciones
ORDER BY Fecha DESC;
GO
