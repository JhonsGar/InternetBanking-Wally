import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../services/api.js';

const money = (amount, currency = 'DOP') => new Intl.NumberFormat('es-DO', {
  style: 'currency', currency, minimumFractionDigits: 2
}).format(Number(amount || 0));

const dateTime = (value) => new Intl.DateTimeFormat('es-DO', {
  dateStyle: 'medium', timeStyle: 'short'
}).format(new Date(value));

export default function Dashboard() {
  const { token, cliente, logout } = useAuth();
  const navigate = useNavigate();
  const [cuentas, setCuentas] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [cuentaSeleccionada, setCuentaSeleccionada] = useState('');
  const [vista, setVista] = useState('inicio');
  const [cuentaOrigen, setCuentaOrigen] = useState('');
  const [cuentaDestino, setCuentaDestino] = useState('');
  const [tipoDestino, setTipoDestino] = useState('propia');
  const [cuentaDestinoNumero, setCuentaDestinoNumero] = useState('');
  const [destinatarios, setDestinatarios] = useState([]);
  const [cargandoDestinatarios, setCargandoDestinatarios] = useState(false);
  const [monto, setMonto] = useState('');
  const [descripcion, setDescripcion] = useState('Transferencia entre mis cuentas');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);

  const cuentaActual = cuentas.find((cuenta) => cuenta.id === Number(cuentaSeleccionada));
  const cuentasDestino = cuentas.filter((cuenta) =>
    String(cuenta.id) !== String(cuentaOrigen) &&
    cuenta.moneda === cuentas.find((item) => String(item.id) === String(cuentaOrigen))?.moneda &&
    cuenta.activa
  );
  const destinatariosDisponibles = destinatarios.filter((item) =>
    item.moneda === cuentas.find((cuenta) => String(cuenta.id) === String(cuentaOrigen))?.moneda
  );
  const destinatarioSeleccionado = destinatariosDisponibles.find((item) => item.numeroCuenta === cuentaDestinoNumero);
  const totalDop = useMemo(() => cuentas
    .filter((cuenta) => cuenta.moneda === 'DOP')
    .reduce((sum, cuenta) => sum + Number(cuenta.saldo), 0), [cuentas]);

  async function cargarCuentas() {
    const data = await apiRequest('/api/cuentas', { token });
    setCuentas(data);
    if (data.length) {
      const firstId = data[0].id;
      setCuentaSeleccionada((current) => current && data.some((item) => item.id === Number(current))
        ? current : String(firstId));
      setCuentaOrigen((current) => current && data.some((item) => item.id === Number(current))
        ? current : String(firstId));
      setCuentaDestino((current) => current && data.some((item) => item.id === Number(current))
        ? current : String(data[1]?.id || ''));
      return data;
    }
    setCuentaSeleccionada('');
    setMovimientos([]);
    return data;
  }

  async function cargarMovimientos(accountId) {
    if (!accountId) {
      setMovimientos([]);
      return;
    }
    const data = await apiRequest(`/api/cuentas/${accountId}/transacciones`, { token });
    setMovimientos(data);
  }

  useEffect(() => {
    let active = true;
    async function init() {
      setCargando(true);
      setError('');
      try {
        const data = await apiRequest('/api/cuentas', { token });
        if (!active) return;
        setCuentas(data);
        if (data.length > 0) {
          const firstId = data[0].id;
          setCuentaSeleccionada(String(firstId));
          setCuentaOrigen(String(firstId));
          setCuentaDestino(String(data[1]?.id || ''));
          const history = await apiRequest(`/api/cuentas/${firstId}/transacciones`, { token });
          if (active) setMovimientos(history);
        }
      } catch (exception) {
        if (active) {
          setError(exception.message);
          if (/sesión expiró|401/i.test(exception.message)) {
            logout();
            navigate('/', { replace: true });
          }
        }
      } finally {
        if (active) setCargando(false);
      }
    }
    init();
    return () => { active = false; };
  }, [token]); // Carga inicial cuando se establece/restaura el token.

  async function seleccionarCuenta(id) {
    setCuentaSeleccionada(String(id));
    setError('');
    try {
      await cargarMovimientos(id);
    } catch (exception) {
      setError(exception.message);
    }
  }

  async function cambiarVista(nextView) {
    setError('');
    setAviso('');
    setVista(nextView);
    if (nextView === 'transferir') {
      setCargandoDestinatarios(true);
      try {
        const data = await apiRequest('/api/transferencias/destinatarios', { token });
        setDestinatarios(data);
      } catch (exception) {
        setError(exception.message);
      } finally {
        setCargandoDestinatarios(false);
      }
    }
    if (nextView === 'movimientos' && cuentaSeleccionada) {
      try { await cargarMovimientos(cuentaSeleccionada); }
      catch (exception) { setError(exception.message); }
    }
  }

  async function realizarTransferencia(event) {
    event.preventDefault();
    setError('');
    setAviso('');
    setProcesando(true);
    try {
      const result = await apiRequest('/api/transferencias', {
        token,
        method: 'POST',
        body: JSON.stringify({
          cuentaOrigenId: Number(cuentaOrigen),
          cuentaDestinoId: tipoDestino === 'propia' ? Number(cuentaDestino) : null,
          cuentaDestinoNumero: tipoDestino === 'otra' ? cuentaDestinoNumero : null,
          monto: Number(monto),
          descripcion
        })
      });

      setAviso(`${result.mensaje} Referencia: ${result.referencia}`);
      setMonto('');
      const updatedAccounts = await cargarCuentas();
      const history = await apiRequest(`/api/cuentas/${cuentaOrigen}/transacciones`, { token });
      setMovimientos(history);
      setVista('cuentas');
      if (!updatedAccounts.length) setVista('inicio');
    } catch (exception) {
      setError(exception.message);
    } finally {
      setProcesando(false);
    }
  }

  function salir() {
    logout();
    navigate('/', { replace: true });
  }

  const nombreCliente = [cliente?.nombre, cliente?.apellido].filter(Boolean).join(' ') || 'Cliente';
  const titulo = {
    inicio: 'Resumen de tus cuentas',
    cuentas: 'Mis cuentas',
    movimientos: 'Historial de transacciones',
    transferir: 'Transferencias'
  }[vista];

  return (
    <div className="bank-app">
      <aside className="sidebar">
        <div className="brand-lockup">
          <span className="brand-mark">iB</span>
          <span>interNetBanking</span>
        </div>
        <p className="side-caption">MENÚ PRINCIPAL</p>
        <nav className="side-nav" aria-label="Navegación principal">
          <button className={vista === 'inicio' ? 'nav-item active' : 'nav-item'} onClick={() => cambiarVista('inicio')}><span>⌂</span>Resumen</button>
          <button className={vista === 'cuentas' ? 'nav-item active' : 'nav-item'} onClick={() => cambiarVista('cuentas')}><span>▤</span>Mis cuentas</button>
          <button className={vista === 'movimientos' ? 'nav-item active' : 'nav-item'} onClick={() => cambiarVista('movimientos')}><span>↕</span>Transacciones</button>
          <button className={vista === 'transferir' ? 'nav-item active' : 'nav-item'} onClick={() => cambiarVista('transferir')}><span>⇄</span>Transferencias</button>
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{nombreCliente.charAt(0).toUpperCase()}</div>
          <div className="sidebar-user-text"><strong>{nombreCliente}</strong><small>Cliente</small></div>
          <button className="logout-button" onClick={salir} title="Cerrar sesión" aria-label="Cerrar sesión">↪</button>
        </div>
      </aside>

      <div className="bank-main">
        <header className="topbar">
          <div><p className="topbar-label">BANCA DIGITAL SEGURA</p><h1>{titulo}</h1></div>
          <div className="topbar-right"><span className="secure-dot"/> Conexión segura <span className="topbar-divider"/> <strong>{nombreCliente}</strong></div>
        </header>

        <main className="dashboard-content">
          {error && <div className="alert-box error-box" role="alert">{error}<button onClick={() => setError('')} aria-label="Cerrar">×</button></div>}
          {aviso && <div className="alert-box success-box" role="status">{aviso}<button onClick={() => setAviso('')} aria-label="Cerrar">×</button></div>}
          {cargando ? <div className="content-loading">Cargando tus productos bancarios...</div> : (
            <>
              {vista === 'inicio' && <>
                <section className="welcome-banner">
                  <div><p className="banner-eyebrow">TU BANCA, EN UN SOLO LUGAR</p><h2>Bienvenido, {cliente?.nombre || 'cliente'}</h2><p>Consulta tus productos y administra tus operaciones desde un mismo espacio.</p></div>
                  <div className="banner-symbol" aria-hidden="true">⌁</div>
                </section>
                <section className="stat-grid">
                  <article className="stat-card"><span>Cuentas registradas</span><strong>{cuentas.length}</strong><small>Productos asociados a tu perfil</small></article>
                  <article className="stat-card"><span>Saldo total en DOP</span><strong>{money(totalDop, 'DOP')}</strong><small>Solo suma las cuentas en pesos dominicanos</small></article>
                </section>
                <div className="section-heading"><div><h2>Tus cuentas</h2><p>Selecciona una cuenta para consultar sus movimientos.</p></div><button className="text-action" onClick={() => cambiarVista('cuentas')}>Ver todas →</button></div>
                <AccountGrid cuentas={cuentas} onSelect={(id) => { seleccionarCuenta(id); cambiarVista('movimientos'); }} />
              </>}

              {vista === 'cuentas' && <>
                <div className="section-heading"><div><h2>Productos bancarios</h2><p>Saldo disponible y estado de cada cuenta.</p></div></div>
                <AccountGrid cuentas={cuentas} onSelect={(id) => { seleccionarCuenta(id); cambiarVista('movimientos'); }} />
              </>}

              {vista === 'movimientos' && <>
                <div className="section-heading"><div><h2>Movimientos de cuenta</h2><p>Últimos 100 movimientos asociados a la cuenta seleccionada.</p></div></div>
                <section className="filter-panel">
                  <label>Cuenta
                    <select value={cuentaSeleccionada} onChange={(event) => seleccionarCuenta(event.target.value)}>
                      {cuentas.map((cuenta) => <option key={cuenta.id} value={cuenta.id}>{cuenta.tipoCuenta} · {cuenta.numeroCuenta}</option>)}
                    </select>
                  </label>
                  {cuentaActual && <div className="current-balance"><span>Saldo actual</span><strong>{money(cuentaActual.saldo, cuentaActual.moneda)}</strong></div>}
                </section>
                <MovementTable movimientos={movimientos} />
              </>}

              {vista === 'transferir' && <>
                <div className="transfer-grid">
                  <section className="panel transfer-panel">
                    <div className="panel-heading"><div className="panel-icon">⇄</div><div><h2>Nueva transferencia</h2><p>Transfiere a tus cuentas o a la cuenta de otro cliente de este banco.</p></div></div>
                    {cuentas.filter((cuenta) => cuenta.activa).length === 0 ? <div className="empty-state">No tienes cuentas activas para realizar transferencias.</div> : (
                      <form className="transfer-form" onSubmit={realizarTransferencia}>
                        <label>Cuenta de origen
                          <select value={cuentaOrigen} onChange={(event) => { setCuentaOrigen(event.target.value); setCuentaDestino(''); setCuentaDestinoNumero(''); }} required>
                            {cuentas.filter((cuenta) => cuenta.activa).map((cuenta) => <option key={cuenta.id} value={cuenta.id}>{nombreCliente} — {cuenta.tipoCuenta} · {cuenta.numeroCuenta} · {money(cuenta.saldo, cuenta.moneda)}</option>)}
                          </select>
                        </label>
                        <label>Tipo de destinatario
                          <select value={tipoDestino} onChange={(event) => { setTipoDestino(event.target.value); setCuentaDestino(''); setCuentaDestinoNumero(''); }} required>
                            <option value="propia">Una de mis cuentas</option>
                            <option value="otra">Otro cliente de este banco</option>
                          </select>
                        </label>
                        {tipoDestino === 'propia' ? (
                          <label>Cuenta de destino
                            <select value={cuentaDestino} onChange={(event) => setCuentaDestino(event.target.value)} required>
                              <option value="">Selecciona una cuenta</option>
                              {cuentasDestino.map((cuenta) => <option key={cuenta.id} value={cuenta.id}>{nombreCliente} — {cuenta.tipoCuenta} · {cuenta.numeroCuenta}</option>)}
                            </select>
                          </label>
                        ) : (
                          <>
                          <label>Cliente y cuenta del beneficiario
                            <select value={cuentaDestinoNumero} onChange={(event) => setCuentaDestinoNumero(event.target.value)} required disabled={cargandoDestinatarios || destinatariosDisponibles.length === 0}>
                              <option value="">{cargandoDestinatarios ? 'Cargando clientes y cuentas...' : destinatariosDisponibles.length ? 'Selecciona el cliente y su cuenta' : 'No hay cuentas disponibles en esta moneda'}</option>
                              {destinatariosDisponibles.map((item) => <option key={item.numeroCuenta} value={item.numeroCuenta}>{item.nombreCompleto} — {item.tipoCuenta} · {item.numeroCuenta}</option>)}
                            </select>
                          </label>
                          {destinatarioSeleccionado && <div className="recipient-summary" role="status"><strong>Beneficiario seleccionado</strong><span>{destinatarioSeleccionado.nombreCompleto}</span><small>{destinatarioSeleccionado.tipoCuenta} · {destinatarioSeleccionado.numeroCuenta}</small></div>}
                          </>
                        )}
                        <label>Monto a transferir
                          <input type="number" min="0.01" step="0.01" max="9999999999999999.99" value={monto} onChange={(event) => setMonto(event.target.value)} placeholder="0.00" required />
                        </label>
                        <label>Descripción
                          <input type="text" maxLength="150" value={descripcion} onChange={(event) => setDescripcion(event.target.value)} required />
                        </label>
                        <button className="primary-button" type="submit" disabled={procesando || cargandoDestinatarios || (tipoDestino === 'propia' ? !cuentaDestino : !destinatarioSeleccionado)}>{procesando ? 'Procesando transferencia...' : 'Confirmar transferencia'}</button>
                      </form>
                    )}
                  </section>
                  <aside className="panel transfer-help"><div className="help-icon">i</div><h2>Antes de confirmar</h2><ul><li>Verifica las cuentas seleccionadas.</li><li>El monto no puede superar el saldo disponible.</li><li>Las cuentas de origen y destino deben utilizar la misma moneda.</li><li>Las transferencias internas se registran en el historial de ambas cuentas.</li></ul><p>Las operaciones de este proyecto son demostrativas y no mueven dinero real.</p></aside>
                </div>
              </>}
            </>
          )}
        </main>
        <footer className="app-footer">interNetBanking · Proyecto académico · Conexión a Microsoft SQL Server 2025</footer>
      </div>
    </div>
  );
}

function AccountGrid({ cuentas, onSelect }) {
  if (!cuentas.length) return <div className="empty-state">No hay cuentas asociadas a este cliente en la base de datos.</div>;
  return (
    <div className="account-grid">
      {cuentas.map((cuenta) => (
        <button className="account-card" key={cuenta.id} onClick={() => onSelect(cuenta.id)}>
          <div className="account-card-top"><span className="account-symbol">▤</span><span className={cuenta.activa ? 'status-pill active' : 'status-pill inactive'}>{cuenta.activa ? 'Activa' : 'Inactiva'}</span></div>
          <span className="account-type">Cuenta {cuenta.tipoCuenta}</span>
          <strong className="account-balance">{money(cuenta.saldo, cuenta.moneda)}</strong>
          <span className="account-number">{cuenta.numeroCuenta}</span>
          <span className="account-link">Consultar movimientos →</span>
        </button>
      ))}
    </div>
  );
}

function MovementTable({ movimientos }) {
  if (!movimientos.length) return <div className="empty-state">No hay movimientos registrados para esta cuenta.</div>;
  return (
    <div className="movement-table-wrap">
      <table className="movement-table">
        <thead><tr><th>Tipo</th><th>Descripción</th><th>Fecha</th><th>Monto</th><th>Estado</th></tr></thead>
        <tbody>
          {movimientos.map((movimiento) => (
            <tr key={movimiento.id}>
              <td><span className={movimiento.tipo.toLowerCase() === 'credito' ? 'movement-tag credit' : 'movement-tag debit'}>{movimiento.tipo}</span></td>
              <td><span className="movement-description">{movimiento.descripcion}</span><small className="movement-reference">{movimiento.referencia}</small></td>
              <td>{dateTime(movimiento.fecha)}</td>
              <td className={movimiento.tipo.toLowerCase() === 'credito' ? 'money-credit' : 'money-debit'}>{movimiento.tipo.toLowerCase() === 'credito' ? '+' : '−'}{money(movimiento.monto)}</td>
              <td><span className="status-pill active">{movimiento.estado}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
