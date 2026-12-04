# InternetBanking — React + ASP.NET Core WebAPI + SQL Server 2025

Proyecto académico de banca digital para consultar cuentas de un cliente y realizar transferencias entre sus propias cuentas.

## 1. Tecnologías

- **Frontend:** React 19, JavaScript, Vite y React Router.
- **Backend:** ASP.NET Core WebAPI con C# y .NET 11.
- **Acceso a datos:** Entity Framework Core 11.
- **Base de datos:** Microsoft SQL Server 2025.
- **Autenticación:** token JWT para proteger los endpoints de consulta y transferencia.

> Se eligió .NET 11 porque es el framework del proyecto original que compartiste. El proveedor de Entity Framework Core utilizado es `Microsoft.EntityFrameworkCore.SqlServer`; ya no se usa SQLite.

## 2. Requerimientos de la actividad

| Requerimiento | Implementación |
|---|---|
| a) Visualizar las cuentas del cliente | `GET /api/cuentas` |
| b) Consultar el saldo de cada cuenta | `GET /api/cuentas/{id}/saldo` |
| c) Consultar las transacciones de una cuenta | `GET /api/cuentas/{id}/transacciones` |
| d) Transferir de una cuenta a otra | `POST /api/transferencias` |

La extensión administrativa permite registrar clientes, abrir cuentas para clientes existentes, realizar depósitos a una o varias cuentas y transferir fondos a uno o varios destinatarios.

## 3. Estructura de carpetas

```text
InternetBanking_SQLServer2025/
├── InternetBanking.sln
├── global.json
├── backend/InternetBanking.API/
│   ├── Controllers/
│   │   ├── AdminClientesController.cs
│   │   ├── AdminOperacionesController.cs
│   │   ├── AdminCuentasController.cs
│   │   ├── AuthController.cs
│   │   ├── ClientesController.cs
│   │   ├── CuentasController.cs
│   │   └── TransferenciasController.cs
│   ├── Data/BankDbContext.cs
│   ├── DTOs/
│   │   ├── AdminLoginRequest.cs
│   │   ├── AdminOperacionesRequest.cs
│   │   ├── CrearClienteAdminRequest.cs
│   │   ├── AdminCuentasRequest.cs
│   │   ├── CuentaDto.cs
│   │   ├── LoginRequest.cs
│   │   ├── TransaccionDto.cs
│   │   ├── TransferenciaRequest.cs
│   │   └── TransferenciaResponse.cs
│   ├── Models/ (Cliente, Cuenta, Transaccion)
│   ├── Services/
│   │   ├── AdminCredentialService.cs
│   │   ├── AdminOperacionesService.cs
│   │   ├── AdminCuentasService.cs
│   │   ├── TokenService.cs
│   │   └── TransferenciaService.cs
│   ├── Properties/launchSettings.json
│   ├── appsettings.json
│   ├── appsettings.Development.json
│   └── InternetBanking.API.csproj
├── frontend/internet-banking-app/
│   ├── public/images/fondo-bancario.webp
│   ├── src/components/CedulaInput.jsx
│   ├── src/context/AuthContext.jsx
│   ├── src/pages/
│   │   ├── AdminClientes.jsx
│   │   ├── AdminOperaciones.jsx
│   │   ├── AdminCuentas.jsx
│   │   ├── Dashboard.jsx
│   │   └── Login.jsx
│   ├── src/services/api.js
│   ├── src/App.jsx
│   ├── src/main.jsx
│   ├── src/index.css
│   ├── package.json
│   └── vite.config.js
├── database/
│   ├── 01_CrearBaseDeDatos.sql
│   ├── 02_Datos_Demo.sql
│   ├── 03_Verificar_Datos.sql
│   ├── 04_Datos_Demo_Multiples_Clientes.sql
│   └── 05_Verificar_Operaciones_Admin.sql
├── scripts/
│   ├── Diagnosticar-SQLEXPRESS.ps1
│   ├── Start-Backend.ps1
│   └── Start-Frontend.ps1
├── .vscode/ (launch.json, tasks.json)
├── start.ps1
└── README.md
```

## 4. Requisitos previos en Windows

1. Microsoft SQL Server 2025 Database Engine instalado y en ejecución.
2. SQL Server Management Studio (SSMS), para ejecutar los scripts SQL.
3. SDK de .NET 11.
4. Node.js y npm.
5. Visual Studio Code (opcional).

Comprueba que el servicio de SQL Server 2025 esté iniciado. En SSMS puedes confirmar la versión del motor ejecutando `SELECT @@VERSION;`.

Comprueba las herramientas desde PowerShell:

```powershell
dotnet --version
dotnet --list-sdks
node --version
npm --version
```

## 5. Preparar SQL Server 2025

### Paso 1. Crear la base de datos

Abre SQL Server Management Studio, conéctate a tu instancia de SQL Server 2025 y ejecuta:

```text
database/01_CrearBaseDeDatos.sql
```

El script crea `InternetBankingDB` si todavía no existe.

### Paso 2. Verificar la cadena de conexión

Abre:

```text
backend/InternetBanking.API/appsettings.json
```

La cadena de conexión está configurada para `localhost\SQLEXPRESS`, tal como aparece en la configuración que compartiste, utilizando autenticación integrada de Windows:

```json
"DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=InternetBankingDB;Trusted_Connection=True;Encrypt=True;TrustServerCertificate=True;MultipleActiveResultSets=True;Connect Timeout=30;"
```

En JSON la barra invertida del nombre de instancia debe escribirse doble (`\\`). En SSMS, el nombre del servidor se escribe con una sola barra: `localhost\SQLEXPRESS`.

**SQL Server Express:**

```text
Server=localhost\SQLEXPRESS;Database=InternetBankingDB;Trusted_Connection=True;Encrypt=True;TrustServerCertificate=True;MultipleActiveResultSets=True;
```

**Instancia llamada SQL2025:**

```text
Server=localhost\SQL2025;Database=InternetBankingDB;Trusted_Connection=True;Encrypt=True;TrustServerCertificate=True;MultipleActiveResultSets=True;
```

**Autenticación de SQL Server:**

```text
Server=localhost;Database=InternetBankingDB;User Id=TU_USUARIO;Password=TU_CLAVE;Encrypt=True;TrustServerCertificate=True;MultipleActiveResultSets=True;
```

No publiques contraseñas reales dentro del proyecto. Para una instalación real usa variables de entorno o Secret Manager.


### Si aparece el error 40 (no se puede abrir conexión con SQL Server)

El error 40 ocurre antes de consultar las tablas: la instancia no está siendo localizada o no está aceptando conexiones. Comprueba lo siguiente en PowerShell:

```powershell
hostname
Get-Service -Name 'MSSQL$SQLEXPRESS' -ErrorAction SilentlyContinue
Get-Service -Name 'SQLBrowser' -ErrorAction SilentlyContinue
```

El servicio principal debe aparecer como `Running`. Si está detenido, abre PowerShell como administrador y ejecuta:

```powershell
Start-Service -Name 'MSSQL$SQLEXPRESS'
```

Si el servicio no existe, revisa el nombre exacto de las instancias instaladas:

```powershell
Get-Service | Where-Object { $_.Name -like 'MSSQL*' -or $_.DisplayName -like '*SQL Server*' } | Format-Table Name, DisplayName, Status -AutoSize
```

También puedes abrir SQL Server Configuration Manager, entrar en **SQL Server Network Configuration > Protocols for SQLEXPRESS**, habilitar TCP/IP y reiniciar **SQL Server (SQLEXPRESS)**. Para una instancia con puerto dinámico y conexiones TCP por nombre de instancia, comprueba además que SQL Server Browser esté iniciado.

Prueba primero desde SSMS con el servidor `localhost\SQLEXPRESS` y autenticación de Windows. Si SSMS tampoco conecta, el problema está en el servicio/instancia de SQL Server, no en React ni en Entity Framework. Si SSMS conecta pero la API devuelve un error de inicio de sesión (por ejemplo, error 18456), entonces hay que conceder a la cuenta de Windows que ejecuta Visual Studio acceso a `InternetBankingDB`.

### Paso 3. Crear las tablas

La primera vez que se inicia la WebAPI, Entity Framework Core ejecuta `EnsureCreatedAsync()` y crea las tablas que falten en `InternetBankingDB` a partir de `BankDbContext`:

- `Clientes`
- `Cuentas`
- `Transacciones`

Si la base ya tiene tablas creadas manualmente, `EnsureCreated` no modifica ni actualiza ese esquema. Este paquete está preparado para una base de datos nueva. Para evolucionar el modelo en una base existente, implementa migraciones de EF Core antes de desplegar cambios.

### Paso 4. Insertar datos ficticios de prueba (opcional)

Después de iniciar la WebAPI por primera vez, vuelve a SSMS y ejecuta:

```text
database/02_Datos_Demo.sql
```

El script agrega un cliente ficticio y dos cuentas de demostración únicamente si no existen. Para probar el módulo de operaciones masivas con varios clientes, puedes ejecutar además `database/04_Datos_Demo_Multiples_Clientes.sql`, que agrega tres clientes ficticios con dos cuentas DOP cada uno. Este último script es opcional y solo prepara datos de prueba.

**Cédula de demostración:** `001-1234567-8`

Las cuentas y los balances de demostración son datos ficticios. No representan fondos reales.

## 6. Ejecutar el backend

Abre PowerShell en la carpeta raíz del proyecto y ejecuta:

```powershell
cd "RUTA\InternetBanking_SQLServer2025"
dotnet restore ".\backend\InternetBanking.API\InternetBanking.API.csproj"
dotnet watch --project ".\backend\InternetBanking.API\InternetBanking.API.csproj" run --urls http://localhost:5095
```

Comprueba la documentación de la API:

```text
http://localhost:5095/swagger
```

El endpoint raíz también debe responder en:

```text
http://localhost:5095/
```

## 7. Ejecutar el frontend

Abre una segunda terminal de PowerShell:

```powershell
cd "RUTA\InternetBanking_SQLServer2025\frontend\internet-banking-app"
npm install
npm run dev
```

Abre en el navegador:

```text
http://127.0.0.1:5173
```

Vite redirige internamente las solicitudes `/api` al backend `http://localhost:5095`.

## 8. Arrancar ambos proyectos

Con SQL Server ya iniciado, la base creada y la cadena de conexión configurada, puedes iniciar los dos procesos desde la carpeta raíz:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\start.ps1
```

Se abrirá una terminal para ASP.NET Core WebAPI y otra para React. La primera ejecución del frontend ejecuta `npm install` automáticamente si todavía no existe `node_modules`.

En Visual Studio Code también puedes abrir la carpeta raíz y seleccionar la configuración de depuración **InternetBanking - Backend + Frontend** (requiere las extensiones de C#/.NET y JavaScript Debugger). O puedes ejecutar la tarea `start-all`.

## 9. Endpoints principales

Todas las rutas excepto `POST /api/auth/login` requieren el encabezado:

```text
Authorization: Bearer <token>
```

| Método | Ruta | Función |
|---|---|---|
| POST | `/api/auth/login` | Identifica al cliente por cédula y emite JWT |
| POST | `/api/auth/admin-login` | Autentica al administrador y emite JWT |
| GET | `/api/clientes/me` | Devuelve el perfil del cliente autenticado |
| GET | `/api/cuentas` | Lista las cuentas del cliente autenticado |
| GET | `/api/cuentas/{id}/saldo` | Consulta el saldo de una cuenta propia |
| GET | `/api/cuentas/{id}/transacciones` | Consulta los movimientos de una cuenta propia |
| POST | `/api/transferencias` | Transfiere fondos entre dos cuentas propias |
| GET | `/api/admin/operaciones/catalogo` | Lista clientes activos y sus cuentas (Administrador) |
| POST | `/api/admin/operaciones/depositos` | Deposita a una o varias cuentas (Administrador) |
| POST | `/api/admin/operaciones/transferencias` | Transfiere desde una cuenta a varias cuentas (Administrador) |

Ejemplo del cuerpo JSON para iniciar sesión:

```json
{
  "cedula": "001-1234567-8"
}
```

Ejemplo del cuerpo JSON para transferir:

```json
{
  "cuentaOrigenId": 1,
  "cuentaDestinoId": 2,
  "monto": 1500.00,
  "descripcion": "Transferencia entre mis cuentas"
}
```

## 10. Validaciones de la transferencia

El servicio valida que:

- Las cuentas de origen y destino sean diferentes.
- Ambas cuentas pertenezcan al cliente autenticado.
- Las dos cuentas estén activas.
- El monto sea positivo y tenga como máximo dos decimales.
- Exista saldo suficiente.
- Las dos cuentas utilicen la misma moneda.

El débito de la cuenta origen, el crédito de la cuenta destino y los dos movimientos del historial se guardan dentro de una única transacción SQL. Si la operación falla, los cambios se revierten.

## 11. Seguridad y alcance académico

El formulario de inicio de sesión conserva el diseño solicitado y usa el número de cédula para la demostración. **La cédula por sí sola no es una autenticación suficiente para un sistema bancario real.** La implementación JWT de este paquete sirve para demostrar protección de rutas y separación de operaciones, pero un sistema real requiere contraseña/PIN, segundo factor, HTTPS, controles antifraude, auditoría y gestión segura de secretos.

El módulo administrativo puede crear clientes, abrir cuentas, ejecutar depósitos y transferir desde una cuenta de origen a una o varias cuentas de otros clientes. El acceso Cliente conserva sus permisos: consulta sus propias cuentas y puede transferir entre sus propias cuentas.

---

## Módulo administrativo: crear clientes desde React

Se agregó un acceso separado para administración. El acceso de clientes sigue funcionando con cédula y el dashboard de clientes mantiene sus funciones de consulta de cuentas, saldos, movimientos y transferencias.

### Credenciales locales de demostración

- Selecciona **Administrador** en la pantalla de inicio.
- Usuario: `admin`
- Contraseña: `Admin@2026!`

La contraseña se almacena como hash PBKDF2-SHA256 en `appsettings.Development.json`; no se guarda como texto plano. Estas credenciales son exclusivamente para demostración local. Cámbialas antes de cualquier despliegue y no uses este mecanismo como autenticación bancaria de producción.

### Crear un cliente

1. Inicia sesión como administrador.
2. Entra en **Un cliente**.
3. Completa nombre, apellido, cédula, teléfono y dirección.
4. Pulsa **Registrar cliente**.

La cédula se guarda normalizada con 11 dígitos. El backend comprueba longitud, campos requeridos y duplicados antes de insertar.

### Crear varios clientes en una sola operación

1. Selecciona la pestaña **Varios clientes**.
2. Pega una línea por persona separando los campos con punto y coma.
3. Pulsa **Registrar N clientes**.

Formato admitido:

```text
Nombre;Apellido;Cedula;Telefono;Direccion
Ana;Perez;00200000022;809-555-0102;Santo Domingo
Luis;Martinez;00300000033;809-555-0103;Santiago
Carlos;Gomez;00400000044;809-555-0104;San Cristobal
```

La primera línea con encabezados es opcional. Se admiten hasta 100 clientes por lote. Si una cédula está duplicada o un registro no cumple la validación, no se guarda ningún cliente de ese lote.

### API administrativa

- `POST /api/auth/admin-login`: autenticación del administrador.
- `GET /api/admin/clientes`: lista los clientes registrados (requiere rol Administrador).
- `POST /api/admin/clientes`: registra un cliente (requiere rol Administrador).
- `POST /api/admin/clientes/lote`: registra varios clientes (requiere rol Administrador).

El token administrativo tiene el rol `Administrador`. Los endpoints de cuentas, transacciones y transferencias exigen el rol `Cliente`, por lo que el administrador no puede usarlos como si fuera un cliente.

### Importante sobre las cuentas

El módulo administrativo registra clientes, abre cuentas bancarias para clientes existentes, permite depositar y transferir fondos a una o varias cuentas. Un cliente nuevo podrá autenticarse con su cédula; desde el panel administrativo se le pueden crear sus cuentas.

### Configuración de administrador

El ejemplo está definido en `appsettings.Development.json` usando PBKDF2-SHA256 con 310,000 iteraciones. Para desarrollo, cambia los valores de `AdministradorDemo` por un usuario, sal aleatoria y hash propios. Para despliegues, usa secretos del entorno o un proveedor de secretos; no publiques credenciales de administración dentro del repositorio.


## 10. Corrección del error NU1605 de JWT

Este paquete alinea `System.IdentityModel.Tokens.Jwt` con la dependencia requerida por `Microsoft.AspNetCore.Authentication.JwtBearer` 11.0.0:

```xml
<PackageReference Include="System.IdentityModel.Tokens.Jwt" Version="8.19.2" />
```

La versión anterior `8.15.0` provocaba `NU1605` porque `Microsoft.IdentityModel.Protocols.OpenIdConnect 8.19.2` requiere `System.IdentityModel.Tokens.Jwt >= 8.19.2`.

Si ya descomprimiste el proyecto, puedes aplicar la corrección desde la raíz con:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\Fix-Nu1605.ps1
```

O restaura manualmente desde la raíz:

```powershell
dotnet restore .\backend\InternetBanking.API\InternetBanking.API.csproj
```

Después inicia el backend. Los mensajes Vite `ECONNREFUSED` a `/api/...` eran consecuencia de que la WebAPI no compilaba y no estaba escuchando en el puerto 5095; deben desaparecer cuando el backend arranque correctamente.


## 12. Depósitos y transferencias administrativas a uno o varios clientes

El panel de administración incorpora la ruta **Depósitos y transferencias** (`/admin/operaciones`). Solo acepta tokens con el rol `Administrador`. No requiere una nueva tabla ni nuevas columnas: utiliza `Cuentas.Saldo` y registra los movimientos en `Transacciones`, que ya forman parte del modelo de la aplicación.

### Depósitos individuales o masivos

1. Entra con el usuario administrador.
2. Abre **Depósitos y transferencias** y elige **Depósito a una o varias cuentas**.
3. Marca uno o varios clientes destinatarios.
4. Se muestran sus cuentas activas. Marca las cuentas que recibirán el depósito.
5. Introduce el importe para cada cuenta y una descripción opcional.
6. Confirma el lote.

Cada depósito aumenta el saldo de la cuenta seleccionada y agrega un movimiento de tipo `Credito` en `Transacciones`. Si un renglón no es válido, o alguna cuenta no existe/está inactiva, no se aplica ningún depósito del lote. Se permiten hasta 100 cuentas destino por lote. Los totales se muestran separados por moneda.

### Transferencias a uno o varios clientes

1. Elige **Transferencia a uno o varios clientes**.
2. Selecciona la cuenta de origen entre las cuentas activas disponibles.
3. Marca uno o varios clientes destinatarios.
4. Selecciona una o varias de sus cuentas activas compatibles con la moneda de origen.
5. Introduce el monto individual que recibirá cada cuenta y confirma.

El sistema suma los montos de destino y comprueba que la cuenta de origen tenga fondos suficientes. Cada destino debe estar activo y utilizar la misma moneda de la cuenta de origen. La cuenta de origen no puede ser uno de los destinos. La operación genera un débito en la cuenta de origen y un crédito en cada destino, todos con la misma referencia de lote. Se guardan juntos en una transacción SQL `Serializable`; un fallo revierte el lote completo.

### Endpoints administrativos

| Método | Ruta | Función |
|---|---|---|
| GET | `/api/admin/operaciones/catalogo` | Lista clientes activos y sus cuentas (requiere rol Administrador) |
| POST | `/api/admin/operaciones/depositos` | Deposita en una o varias cuentas (requiere rol Administrador) |
| POST | `/api/admin/operaciones/transferencias` | Transfiere desde una cuenta hacia una o varias cuentas (requiere rol Administrador) |

Ejemplo de depósito por lote:

```json
{
  "depositos": [
    { "cuentaId": 1, "monto": 1500.00 },
    { "cuentaId": 3, "monto": 2500.00 }
  ],
  "descripcion": "Depósito de prueba"
}
```

Ejemplo de transferencia a varios destinatarios:

```json
{
  "cuentaOrigenId": 1,
  "destinos": [
    { "cuentaDestinoId": 2, "monto": 500.00 },
    { "cuentaDestinoId": 4, "monto": 750.00 }
  ],
  "descripcion": "Transferencia administrativa de prueba"
}
```

Estas son operaciones de demostración que actualizan los saldos de la base de datos local; no mueven dinero real. Para depositar o transferir, las cuentas deben existir y estar activas. El módulo independiente **Crear cuentas** permite abrir las cuentas nuevas.


Script de verificación de operaciones administrativas: `database/05_Verificar_Operaciones_Admin.sql`.


## Apertura administrativa de cuentas

La versión incluye el módulo `Crear cuentas` dentro del panel administrativo.
Permite abrir una cuenta para un cliente o crear cuentas para varios clientes en un lote.

- API: `GET /api/admin/cuentas`, `POST /api/admin/cuentas` y `POST /api/admin/cuentas/lote`.
- Tipo de cuenta: `Ahorros` o `Corriente`.
- Moneda admitida: `DOP`, `USD` o `EUR`.
- El número se genera automáticamente con un sufijo aleatorio y el índice único de SQL Server impide duplicados.
- Las cuentas comienzan con saldo cero. Para acreditar fondos se utiliza el módulo Depósitos; así cada entrada queda registrada en `Transacciones`.
- Se permite un máximo de 100 cuentas por lote; todos los registros se confirman dentro de una sola transacción SQL.

No se necesita una nueva tabla ni una migración: se utiliza la tabla `Cuentas` existente. La base de datos debe haber sido creada previamente por el arranque de la API con el modelo actual.


## Apertura de cuentas desde la aplicación web

El panel administrativo dispone de la ruta `/admin/cuentas` (**Crear cuentas**). Desde esta pantalla se puede abrir una cuenta para un cliente existente o crear una cuenta para cada uno de varios clientes seleccionados.

- El propietario debe ser un cliente existente y activo.
- Tipos permitidos: `Ahorros` y `Corriente`.
- Monedas permitidas: `DOP`, `USD` y `EUR`.
- El backend genera el número de cuenta y valida su unicidad mediante el índice único de `Cuentas.NumeroCuenta`.
- La cuenta se crea con saldo `0.00`. El saldo no se altera directamente durante la apertura.
- Para acreditar fondos, se utiliza después **Depósitos y transferencias**. El depósito aumenta el saldo y crea un movimiento `Credito` en `Transacciones`.
- La creación masiva acepta hasta 100 cuentas y se ejecuta dentro de una transacción SQL `Serializable`; si falla un elemento, no se guarda ninguna cuenta del lote.

### Endpoints para cuentas administrativas

| Método | Ruta | Función |
|---|---|---|
| GET | `/api/admin/cuentas` | Lista las cuentas y sus propietarios. |
| POST | `/api/admin/cuentas` | Crea una cuenta para un cliente. |
| POST | `/api/admin/cuentas/lote` | Crea cuentas para uno o varios clientes. |

Ejemplo de creación individual:

```json
{
  "clienteId": 2,
  "tipoCuenta": "Ahorros",
  "moneda": "DOP"
}
```

Ejemplo de creación múltiple:

```json
{
  "cuentas": [
    { "clienteId": 2, "tipoCuenta": "Ahorros", "moneda": "DOP" },
    { "clienteId": 3, "tipoCuenta": "Corriente", "moneda": "DOP" }
  ]
}
```

No requiere nuevas tablas ni columnas; utiliza la tabla `Cuentas` existente. Cuando la creación termina, los nuevos productos aparecen en el catálogo del módulo de depósitos y transferencias.

## 8. Administración completa de clientes (actualizado)

El módulo **Gestión de clientes** incluye:

- Alta individual y alta masiva (hasta 100 registros por lote).
- Búsqueda por nombre, apellido, cédula o teléfono.
- Vista de detalle con datos personales, cuentas asociadas y últimos 10 movimientos por cuenta.
- Edición de nombre, apellido, cédula, teléfono, dirección y estado.
- Eliminación segura: si el cliente tiene cuentas, se desactiva el cliente y sus cuentas para conservar el historial financiero. Si no tiene cuentas, se elimina físicamente.

Endpoints administrativos (requieren JWT con rol `Administrador`):

| Método | Endpoint | Uso |
|---|---|---|
| GET | `/api/admin/clientes` | Listar clientes |
| GET | `/api/admin/clientes/{id}` | Ver detalle, cuentas y movimientos |
| POST | `/api/admin/clientes` | Crear un cliente |
| POST | `/api/admin/clientes/lote` | Crear varios clientes |
| PUT | `/api/admin/clientes/{id}` | Modificar datos/estado |
| DELETE | `/api/admin/clientes/{id}` | Eliminar o desactivar de forma segura |

**Regla de integridad:** un cliente con cuentas no se borra físicamente, porque las cuentas y transacciones son parte de su historial. En ese caso se desactiva y también se desactivan sus cuentas para impedir nuevas operaciones, sin borrar registros contables.

## 9. Crear cuentas, depósitos y transferencias

Desde **Crear cuentas** se pueden abrir cuentas de ahorro o corriente para clientes activos, en DOP, USD o EUR. Se generan números únicos y el saldo inicial es cero. Los fondos se incorporan mediante depósitos registrados, no alterando manualmente el saldo.

Desde **Depósitos y transferencias** se pueden acreditar una o varias cuentas y transferir desde una cuenta de origen a una o varias cuentas destino. Las operaciones se validan en el backend y se registran en `Transacciones`.

## 10. Inicio rápido en Windows

1. Descomprime el proyecto completo en una ruta local, por ejemplo `D:\Proyectos\InternetBanking_SQLServer2025`.
2. Ajusta `backend/InternetBanking.API/appsettings.json` para que `DefaultConnection` coincida con tu instancia de SQL Server.
3. Ejecuta `database/01_CrearBaseDeDatos.sql` en SSMS.
4. Desde la carpeta raíz ejecuta `Set-ExecutionPolicy -Scope Process Bypass` y luego `./start.ps1`.
5. Si es la primera ejecución, instala las dependencias del frontend con `npm install` desde `frontend/internet-banking-app` y restaura el backend con `dotnet restore` desde la carpeta raíz.

Frontend: `http://127.0.0.1:5173` · Swagger: `http://localhost:5095/swagger`.

## Transferencias iniciadas por el cliente

El panel del cliente permite transferir desde una cuenta propia hacia:

- Otra cuenta propia activa.
- La cuenta de otro cliente de InternetBanking, indicando su número de cuenta.

La API valida que la cuenta de origen pertenezca al cliente autenticado, que ambas cuentas estén activas, que la moneda coincida y que exista saldo suficiente. La operación se ejecuta dentro de una transacción SQL con aislamiento `Serializable` y registra un débito y un crédito con la misma referencia, para que ambos historiales reflejen el movimiento.

Endpoint: `POST /api/transferencias`. Para un destinatario propio se envía `cuentaDestinoId`; para otro cliente del mismo banco se envía `cuentaDestinoNumero`.

**Alcance importante:** las transferencias a cuentas de otros clientes de esta misma base bancaria son internas y se contabilizan en ambos saldos. Una transferencia real a otro banco requiere integración con la red/entidad de pagos correspondiente, validación de beneficiario y conciliación; este proyecto académico no está conectado a esa infraestructura y no debe presentarse como si enviara dinero real a otra institución.


## Selección de beneficiarios por nombre y número de cuenta

En la pantalla de transferencias, el cliente ya no escribe manualmente el número de cuenta de otro cliente. El selector obtiene los beneficiarios desde `GET /api/transferencias/destinatarios` y muestra nombre completo, tipo de cuenta y número. La lista solo incluye cuentas activas de otros clientes activos y filtra por la moneda de la cuenta de origen. La API no expone cédula, teléfono, dirección ni saldo de terceros. Antes de confirmar se presenta un resumen del beneficiario.
