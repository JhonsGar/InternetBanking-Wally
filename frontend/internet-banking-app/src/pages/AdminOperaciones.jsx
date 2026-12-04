import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const money = (value, currency = 'DOP') => {
  try {
    return new Intl.NumberFormat('es-DO', { style: 'currency', currency, minimumFractionDigits: 2 }).format(Number(value || 0));
  } catch {
    return `${currency} ${Number(value || 0).toFixed(2)}`;
  }
};

const formatCedula = (value) => {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 10) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 10)}-${digits.slice(10)}`;
};

export default function AdminOperaciones() {
  const { token, cliente, logout } = useAuth();
  const navigate = useNavigate();
  const [tipo, setTipo] = useState('deposito');
  const [catalogo, setCatalogo] = useState([]);
  const [clientesSeleccionados, setClientesSeleccionados] = useState([]);
  const [cuentasSeleccionadas, setCuentasSeleccionadas] = useState([]);
  const [montos, setMontos] = useState({});
  const [cuentaOrigenId, setCuentaOrigenId] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [busquedaCliente, setBusquedaCliente] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [resultado, setResultado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);

  const cuentasActivas = useMemo(() => catalogo.flatMap((persona) =>
    (persona.cuentas || [])
      .filter((cuenta) => cuenta.activa)
      .map((cuenta) => ({ ...cuenta, clienteId: persona.id, clienteNombre: `${persona.nombre} ${persona.apellido}`, cedula: persona.cedula }))
  ), [catalogo]);

  const cuentaOrigen = cuentasActivas.find((cuenta) => String(cuenta.id) === String(cuentaOrigenId));

  const clientesFiltrados = useMemo(() => {
    const texto = busquedaCliente.trim().toLowerCase();
    if (!texto) return catalogo;
    return catalogo.filter((persona) =>
      `${persona.nombre} ${persona.apellido} ${persona.cedula}`.toLowerCase().includes(texto)
    );
  }, [catalogo, busquedaCliente]);

  const cuentasDestinatarias = useMemo(() => {
    const ids = new Set(clientesSeleccionados);
    return cuentasActivas.filter((cuenta) =>
      ids.has(cuenta.clienteId) &&
      (tipo !== 'transferencia' || (
        String(cuenta.id) !== String(cuentaOrigenId) &&
        (!cuentaOrigen || cuenta.moneda === cuentaOrigen.moneda)
      ))
    );
  }, [cuentasActivas, clientesSeleccionados, tipo, cuentaOrigenId, cuentaOrigen]);

  const cuentasMarcadas = cuentasDestinatarias.filter((cuenta) => cuentasSeleccionadas.includes(cuenta.id));
  const totalesPorMoneda = cuentasMarcadas.reduce((totales, cuenta) => {
    totales[cuenta.moneda] = (totales[cuenta.moneda] || 0) + (Number(montos[cuenta.id]) || 0);
    return totales;
  }, {});

  async function cargarCatalogo() {
    const data = await apiRequest('/api/admin/operaciones/catalogo', { token });
    setCatalogo(data);
    return data;
  }

  useEffect(() => {
    let activo = true;
    async function iniciar() {
      setCargando(true);
      setError('');
      try {
        const data = await apiRequest('/api/admin/operaciones/catalogo', { token });
        if (activo) {
          setCatalogo(data);
          const primeraCuenta = data.flatMap((persona) => persona.cuentas || []).find((cuenta) => cuenta.activa);
          if (primeraCuenta) setCuentaOrigenId(String(primeraCuenta.id));
        }
      } catch (exception) {
        if (activo) setError(exception.message);
      } finally {
        if (activo) setCargando(false);
      }
    }
    iniciar();
    return () => { activo = false; };
  }, [token]);

  function cambiarTipo(next) {
    setTipo(next);
    setError('');
    setAviso('');
    setResultado(null);
  }

  function alternarCliente(clienteId, marcado) {
    const persona = catalogo.find((item) => item.id === clienteId);
    const idsCuentas = (persona?.cuentas || []).filter((cuenta) => cuenta.activa).map((cuenta) => cuenta.id);

    setClientesSeleccionados((actuales) => marcado
      ? [...new Set([...actuales, clienteId])]
      : actuales.filter((id) => id !== clienteId));

    setCuentasSeleccionadas((actuales) => marcado
      ? [...new Set([...actuales, ...idsCuentas])]
      : actuales.filter((id) => !idsCuentas.includes(id)));

    setMontos((actuales) => {
      const nuevo = { ...actuales };
      if (!marcado) idsCuentas.forEach((id) => delete nuevo[id]);
      return nuevo;
    });
  }

  function alternarCuenta(cuentaId, marcado) {
    setCuentasSeleccionadas((actuales) => marcado
      ? [...new Set([...actuales, cuentaId])]
      : actuales.filter((id) => id !== cuentaId));
    if (!marcado) {
      setMontos((actuales) => {
        const nuevo = { ...actuales };
        delete nuevo[cuentaId];
        return nuevo;
      });
    }
  }

  function actualizarMonto(cuentaId, valor) {
    setMontos((actuales) => ({ ...actuales, [cuentaId]: valor }));
  }

  async function ejecutarOperacion(event) {
    event.preventDefault();
    setError('');
    setAviso('');
    setResultado(null);

    if (cuentasMarcadas.length === 0) {
      setError('Selecciona al menos una cuenta destinataria.');
      return;
    }
    if (cuentasMarcadas.length > 100) {
      setError('Puedes procesar un máximo de 100 cuentas destinatarias por operación.');
      return;
    }

    const lineas = cuentasMarcadas.map((cuenta) => ({
      cuenta,
      monto: Number(montos[cuenta.id])
    }));
    const montoInvalido = lineas.find((item) =>
      !Number.isFinite(item.monto) || item.monto <= 0 || Math.round(item.monto * 100) !== item.monto * 100
    );
    if (montoInvalido) {
      setError(`Indica un monto válido, mayor que cero y con máximo dos decimales para ${montoInvalido.cuenta.numeroCuenta}.`);
      return;
    }

    if (tipo === 'transferencia' && !cuentaOrigen) {
      setError('Selecciona una cuenta de origen activa.');
      return;
    }

    setProcesando(true);
    try {
      const body = tipo === 'deposito'
        ? {
            depositos: lineas.map(({ cuenta, monto }) => ({ cuentaId: cuenta.id, monto })),
            descripcion: descripcion.trim() || 'Depósito administrativo'
          }
        : {
            cuentaOrigenId: Number(cuentaOrigenId),
            destinos: lineas.map(({ cuenta, monto }) => ({ cuentaDestinoId: cuenta.id, monto })),
            descripcion: descripcion.trim() || 'Transferencia administrativa'
          };

      const result = await apiRequest(`/api/admin/operaciones/${tipo === 'deposito' ? 'depositos' : 'transferencias'}`, {
        token,
        method: 'POST',
        body: JSON.stringify(body)
      });

      const resumenMontos = (result.totalesPorMoneda || []).map((item) => money(item.montoTotal, item.moneda)).join(' · ');
      setAviso(`${result.mensaje} Referencia: ${result.referencia}.${resumenMontos ? ` Totales: ${resumenMontos}.` : ''}`);
      setResultado(result);
      await cargarCatalogo();
      setMontos({});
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

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-brand"><span>iB</span><div><strong>interNetBanking</strong><small>Panel administrativo</small></div></div>
        <nav className="admin-nav-links" aria-label="Administración">
          <button type="button" onClick={() => navigate('/admin/clientes')}>Gestión de clientes</button>
          <button type="button" onClick={() => navigate('/admin/cuentas')}>Crear cuentas</button>
          <button type="button" className="active" onClick={() => navigate('/admin/operaciones')}>Depósitos y transferencias</button>
        </nav>
        <div className="admin-user"><span className="admin-status-dot" /> Sesión: <strong>{cliente?.usuario || cliente?.nombre || 'admin'}</strong><button type="button" className="admin-logout" onClick={salir}>Cerrar sesión</button></div>
      </header>

      <main className="admin-content">
        <section className="admin-welcome">
          <div><p className="admin-eyebrow">Operaciones administrativas</p><h1>Depósitos y transferencias</h1><p>Selecciona un cliente o varios y opera sobre sus cuentas bancarias. Puedes abrir nuevas cuentas desde el módulo Crear cuentas.</p></div>
          <div className="admin-total"><strong>{catalogo.length}</strong><span>Clientes activos</span></div>
        </section>

        {error && <div className="admin-alert admin-alert-error" role="alert">{error}<button type="button" onClick={() => setError('')}>×</button></div>}
        {aviso && <div className="admin-alert admin-alert-success" role="status">{aviso}<button type="button" onClick={() => setAviso('')}>×</button></div>}

        <section className="admin-panel">
          <div className="admin-panel-heading"><div><h2>Tipo de operación</h2><p>Las operaciones administrativas se registran en el historial de las cuentas afectadas.</p></div></div>
          <div className="admin-tabs" role="tablist" aria-label="Tipo de operación">
            <button type="button" role="tab" aria-selected={tipo === 'deposito'} className={tipo === 'deposito' ? 'selected' : ''} onClick={() => cambiarTipo('deposito')}>Depósito a una o varias cuentas</button>
            <button type="button" role="tab" aria-selected={tipo === 'transferencia'} className={tipo === 'transferencia' ? 'selected' : ''} onClick={() => cambiarTipo('transferencia')}>Transferencia a uno o varios clientes</button>
          </div>

          {cargando ? <div className="admin-empty">Cargando clientes y cuentas...</div> : (
            <form className="admin-operation-form" onSubmit={ejecutarOperacion}>
              {tipo === 'transferencia' && (
                <label className="admin-operation-source">Cuenta de origen
                  <select value={cuentaOrigenId} onChange={(event) => setCuentaOrigenId(event.target.value)} required>
                    <option value="">Selecciona la cuenta que enviará los fondos</option>
                    {cuentasActivas.map((cuenta) => <option key={cuenta.id} value={cuenta.id}>{cuenta.clienteNombre} · {cuenta.numeroCuenta} · {money(cuenta.saldo, cuenta.moneda)} ({cuenta.moneda})</option>)}
                  </select>
                  {cuentaOrigen && <small>Saldo disponible: {money(cuentaOrigen.saldo, cuentaOrigen.moneda)}. Todos los destinatarios deben usar {cuentaOrigen.moneda}.</small>}
                </label>
              )}

              <div className="admin-selection-heading"><div><h3>1. Seleccionar clientes destinatarios</h3><p>Puedes marcar uno o varios clientes. Al marcarlos se seleccionan inicialmente sus cuentas activas.</p></div><input value={busquedaCliente} onChange={(event) => setBusquedaCliente(event.target.value)} placeholder="Buscar cliente o cédula" aria-label="Buscar cliente" /></div>

              {catalogo.length === 0 ? <div className="admin-empty">No hay clientes activos registrados.</div> : (
                <div className="admin-client-picker">
                  {clientesFiltrados.map((persona) => {
                    const cantidadCuentas = (persona.cuentas || []).filter((cuenta) => cuenta.activa).length;
                    return (
                      <label className="admin-client-choice" key={persona.id}>
                        <input type="checkbox" checked={clientesSeleccionados.includes(persona.id)} onChange={(event) => alternarCliente(persona.id, event.target.checked)} />
                        <span><strong>{persona.nombre} {persona.apellido}</strong><small>{formatCedula(persona.cedula)} · {cantidadCuentas} cuenta(s) activa(s)</small></span>
                      </label>
                    );
                  })}
                </div>
              )}

              <div className="admin-selection-heading admin-accounts-heading"><div><h3>2. Seleccionar cuentas y montos</h3><p>{tipo === 'deposito' ? 'Cada cuenta seleccionada recibirá el monto indicado en su fila.' : 'Cada cuenta seleccionada recibirá una transferencia desde la cuenta de origen.'}</p></div><span className="admin-selected-count">{cuentasMarcadas.length} seleccionada(s)</span></div>

              {clientesSeleccionados.length === 0 ? (
                <div className="admin-empty">Selecciona primero uno o varios clientes.</div>
              ) : cuentasDestinatarias.length === 0 ? (
                <div className="admin-empty">Los clientes seleccionados no tienen cuentas activas compatibles con esta operación.</div>
              ) : (
                <div className="admin-recipient-list">
                  {cuentasDestinatarias.map((cuenta) => (
                    <div className={`admin-recipient-row ${cuentasSeleccionadas.includes(cuenta.id) ? 'checked' : ''}`} key={cuenta.id}>
                      <label className="admin-recipient-check">
                        <input type="checkbox" checked={cuentasSeleccionadas.includes(cuenta.id)} onChange={(event) => alternarCuenta(cuenta.id, event.target.checked)} />
                        <span><strong>{cuenta.clienteNombre}</strong><small>{cuenta.tipoCuenta} · {cuenta.numeroCuenta} · Saldo: {money(cuenta.saldo, cuenta.moneda)}</small></span>
                      </label>
                      <label className="admin-recipient-amount">Monto ({cuenta.moneda})
                        <input type="number" min="0.01" max="9999999999999999.99" step="0.01" value={montos[cuenta.id] || ''} onChange={(event) => actualizarMonto(cuenta.id, event.target.value)} disabled={!cuentasSeleccionadas.includes(cuenta.id)} placeholder="0.00" />
                      </label>
                    </div>
                  ))}
                </div>
              )}

              <label className="admin-operation-description">Descripción del movimiento
                <input value={descripcion} onChange={(event) => setDescripcion(event.target.value)} maxLength={120} placeholder={tipo === 'deposito' ? 'Depósito administrativo' : 'Transferencia administrativa'} />
              </label>

              <div className="admin-operation-summary">
                <div><span>Cuentas destinatarias</span><strong>{cuentasMarcadas.length}</strong></div>
                <div><span>Total por moneda</span><strong className="admin-multicurrency-total">{Object.entries(totalesPorMoneda).length > 0 ? Object.entries(totalesPorMoneda).map(([moneda, monto]) => money(monto, moneda)).join(' · ') : '—'}</strong></div>
                <button className="admin-primary" type="submit" disabled={procesando || cargando || cuentasMarcadas.length === 0 || cuentasMarcadas.length > 100 || (tipo === 'transferencia' && !cuentaOrigen)}>
                  {procesando ? 'Procesando operación...' : tipo === 'deposito' ? 'Confirmar depósitos' : 'Confirmar transferencias'}
                </button>
              </div>
            </form>
          )}
        </section>

        {resultado?.cuentasActualizadas?.length > 0 && (
          <section className="admin-panel">
            <div className="admin-panel-heading"><div><h2>Saldos después de la operación</h2><p>Referencia: {resultado.referencia}</p></div></div>
            <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Cuenta ID</th><th>Número de cuenta</th><th>Nuevo saldo</th><th>Moneda</th></tr></thead><tbody>
              {resultado.cuentasActualizadas.map((cuenta) => <tr key={cuenta.cuentaId}><td>{cuenta.cuentaId}</td><td>{cuenta.numeroCuenta}</td><td><strong>{money(cuenta.saldo, cuenta.moneda)}</strong></td><td>{cuenta.moneda}</td></tr>)}
            </tbody></table></div>
          </section>
        )}

        <section className="admin-operation-note">
          <strong>Controles de seguridad de las operaciones</strong>
          <ul>
            <li>Solo el rol Administrador puede utilizar estas funciones.</li>
            <li>Las cuentas deben existir y estar activas. Para abrir cuentas nuevas, utiliza el módulo Crear cuentas.</li>
            <li>Los montos deben ser positivos y tener como máximo dos decimales.</li>
            <li>Las transferencias deben usar la misma moneda y no pueden superar el saldo disponible.</li>
            <li>Los lotes se ejecutan de forma atómica: si una línea no cumple las reglas, no se aplica ninguna.</li>
          </ul>
          <p>Este es un entorno académico de demostración: las operaciones modifican los saldos de la base de datos del proyecto, no dinero real.</p>
        </section>
      </main>
      <footer className="admin-footer">interNetBanking · Operaciones administrativas · Microsoft SQL Server 2025</footer>
    </div>
  );
}
