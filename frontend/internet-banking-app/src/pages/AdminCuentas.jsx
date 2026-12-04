import { useCallback, useEffect, useMemo, useState } from 'react';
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

export default function AdminCuentas() {
  const { token, cliente, logout } = useAuth();
  const navigate = useNavigate();
  const [clientes, setClientes] = useState([]);
  const [cuentas, setCuentas] = useState([]);
  const [modo, setModo] = useState('individual');
  const [clienteId, setClienteId] = useState('');
  const [clientesSeleccionados, setClientesSeleccionados] = useState([]);
  const [tipoCuenta, setTipoCuenta] = useState('Ahorros');
  const [moneda, setMoneda] = useState('DOP');
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [creadas, setCreadas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const cargarDatos = useCallback(async () => {
    const [listaClientes, listaCuentas] = await Promise.all([
      apiRequest('/api/admin/clientes', { token }),
      apiRequest('/api/admin/cuentas', { token })
    ]);
    setClientes(listaClientes.filter((x) => x.activo));
    setCuentas(listaCuentas);
    if (!clienteId && listaClientes.length) setClienteId(String(listaClientes.find((x) => x.activo)?.id || ''));
  }, [token, clienteId]);

  useEffect(() => {
    let activo = true;
    async function iniciar() {
      setCargando(true);
      setError('');
      try {
        const [listaClientes, listaCuentas] = await Promise.all([
          apiRequest('/api/admin/clientes', { token }),
          apiRequest('/api/admin/cuentas', { token })
        ]);
        if (!activo) return;
        const activos = listaClientes.filter((x) => x.activo);
        setClientes(activos);
        setCuentas(listaCuentas);
        if (activos.length) setClienteId(String(activos[0].id));
      } catch (exception) {
        if (activo) setError(exception.message);
      } finally {
        if (activo) setCargando(false);
      }
    }
    iniciar();
    return () => { activo = false; };
  }, [token]);

  const clientesFiltrados = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    if (!term) return clientes;
    return clientes.filter((x) => `${x.nombre} ${x.apellido} ${x.cedula}`.toLowerCase().includes(term));
  }, [clientes, busqueda]);

  const cuentasFiltradas = useMemo(() => {
    const term = filtro.trim().toLowerCase();
    if (!term) return cuentas;
    return cuentas.filter((x) => `${x.clienteNombre} ${x.cedula} ${x.numeroCuenta} ${x.tipoCuenta}`.toLowerCase().includes(term));
  }, [cuentas, filtro]);

  function cambiarModo(valor) {
    setModo(valor);
    setError('');
    setAviso('');
    setCreadas([]);
    setClientesSeleccionados([]);
  }

  function alternarCliente(id, seleccionado) {
    setClientesSeleccionados((actuales) => seleccionado
      ? [...new Set([...actuales, id])]
      : actuales.filter((x) => x !== id));
  }

  async function crearCuentas(event) {
    event.preventDefault();
    setError('');
    setAviso('');
    setCreadas([]);

    const ids = modo === 'individual'
      ? (clienteId ? [Number(clienteId)] : [])
      : clientesSeleccionados;

    if (!ids.length) {
      setError(modo === 'individual' ? 'Selecciona un cliente.' : 'Selecciona uno o varios clientes.');
      return;
    }
    if (ids.length > 100) {
      setError('Puedes crear cuentas para un máximo de 100 clientes por operación.');
      return;
    }

    setGuardando(true);
    try {
      const body = { cuentas: ids.map((id) => ({ clienteId: Number(id), tipoCuenta, moneda })) };
      const result = await apiRequest('/api/admin/cuentas/lote', {
        token,
        method: 'POST',
        body: JSON.stringify(body)
      });
      setAviso(result.mensaje);
      setCreadas(result.cuentas || []);
      setClientesSeleccionados([]);
      await cargarDatos();
    } catch (exception) {
      setError(exception.message);
    } finally {
      setGuardando(false);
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
          <button type="button" className="active" onClick={() => navigate('/admin/cuentas')}>Crear cuentas</button>
          <button type="button" onClick={() => navigate('/admin/operaciones')}>Depósitos y transferencias</button>
        </nav>
        <div className="admin-user"><span className="admin-status-dot" /> Sesión: <strong>{cliente?.usuario || cliente?.nombre || 'admin'}</strong><button type="button" className="admin-logout" onClick={salir}>Cerrar sesión</button></div>
      </header>

      <main className="admin-content">
        <section className="admin-welcome">
          <div><p className="admin-eyebrow">Administración bancaria</p><h1>Creación de cuentas</h1><p>Abre cuentas de ahorro o corrientes para clientes existentes.</p></div>
          <div className="admin-total"><strong>{cuentas.length}</strong><span>Cuentas registradas</span></div>
        </section>

        {error && <div className="admin-alert admin-alert-error" role="alert">{error}<button type="button" onClick={() => setError('')}>×</button></div>}
        {aviso && <div className="admin-alert admin-alert-success" role="status">{aviso}<button type="button" onClick={() => setAviso('')}>×</button></div>}

        <section className="admin-panel">
          <div className="admin-panel-heading"><div><h2>Nueva cuenta bancaria</h2><p>La cuenta se crea con saldo cero. Para acreditarle fondos, utiliza después el módulo de depósitos.</p></div></div>
          <div className="admin-tabs" role="tablist" aria-label="Modo de creación">
            <button type="button" role="tab" aria-selected={modo === 'individual'} className={modo === 'individual' ? 'selected' : ''} onClick={() => cambiarModo('individual')}>Un cliente</button>
            <button type="button" role="tab" aria-selected={modo === 'lote'} className={modo === 'lote' ? 'selected' : ''} onClick={() => cambiarModo('lote')}>Varios clientes</button>
          </div>

          {cargando ? <div className="admin-empty">Cargando clientes y cuentas...</div> : clientes.length === 0 ? <div className="admin-empty">No hay clientes activos. Registra primero los clientes.</div> : (
            <form className="admin-account-create-form" onSubmit={crearCuentas}>
              {modo === 'individual' ? (
                <label className="admin-account-field">Cliente propietario
                  <select value={clienteId} onChange={(event) => setClienteId(event.target.value)} required>
                    <option value="">Selecciona un cliente</option>
                    {clientes.map((x) => <option key={x.id} value={x.id}>{x.nombre} {x.apellido} · {x.cedula}</option>)}
                  </select>
                </label>
              ) : (
                <>
                  <div className="admin-selection-heading"><div><h3>Seleccionar propietarios</h3><p>Se abrirá una cuenta del mismo tipo y moneda para cada cliente marcado.</p></div><input value={busqueda} onChange={(event) => setBusqueda(event.target.value)} placeholder="Buscar por nombre o cédula" aria-label="Buscar clientes" /></div>
                  <div className="admin-client-picker">
                    {clientesFiltrados.map((x) => (
                      <label className="admin-client-choice" key={x.id}>
                        <input type="checkbox" checked={clientesSeleccionados.includes(x.id)} onChange={(event) => alternarCliente(x.id, event.target.checked)} />
                        <span><strong>{x.nombre} {x.apellido}</strong><small>{x.cedula} · {x.cantidadCuentas ?? '—'} cuenta(s)</small></span>
                      </label>
                    ))}
                  </div>
                  <div className="admin-selected-count">{clientesSeleccionados.length} cliente(s) seleccionado(s)</div>
                </>
              )}

              <div className="admin-account-options">
                <label className="admin-account-field">Tipo de cuenta
                  <select value={tipoCuenta} onChange={(event) => setTipoCuenta(event.target.value)}>
                    <option value="Ahorros">Ahorros</option>
                    <option value="Corriente">Corriente</option>
                  </select>
                </label>
                <label className="admin-account-field">Moneda
                  <select value={moneda} onChange={(event) => setMoneda(event.target.value)}>
                    <option value="DOP">Peso dominicano (DOP)</option>
                    <option value="USD">Dólar estadounidense (USD)</option>
                    <option value="EUR">Euro (EUR)</option>
                  </select>
                </label>
              </div>
              <div className="admin-account-info"><strong>Importante:</strong> la apertura crea la cuenta con saldo RD$0.00 equivalente en su moneda. El saldo se modifica exclusivamente mediante depósitos o transferencias registradas.</div>
              <div className="admin-form-actions">
                <button className="admin-primary" type="submit" disabled={guardando || (modo === 'lote' && clientesSeleccionados.length === 0) || (modo === 'individual' && !clienteId)}>{guardando ? 'Creando cuentas...' : modo === 'individual' ? 'Crear cuenta' : `Crear ${clientesSeleccionados.length || ''} cuenta(s)`}</button>
              </div>
            </form>
          )}
        </section>

        {creadas.length > 0 && (
          <section className="admin-panel">
            <div className="admin-panel-heading"><div><h2>Cuentas creadas correctamente</h2><p>Guarda los números de cuenta. Ya puedes realizar depósitos.</p></div><button type="button" className="admin-primary" onClick={() => navigate('/admin/operaciones')}>Ir a depósitos</button></div>
            <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Cliente</th><th>Cédula</th><th>Número de cuenta</th><th>Tipo</th><th>Moneda</th><th>Saldo inicial</th></tr></thead><tbody>
              {creadas.map((x) => <tr key={x.id}><td><strong>{x.clienteNombre}</strong></td><td>{x.cedula}</td><td><strong>{x.numeroCuenta}</strong></td><td>{x.tipoCuenta}</td><td>{x.moneda}</td><td>{money(x.saldo, x.moneda)}</td></tr>)}
            </tbody></table></div>
          </section>
        )}

        <section className="admin-panel">
          <div className="admin-list-heading"><div><h2>Cuentas registradas</h2><p>Consulta los productos de todos los clientes.</p></div><input value={filtro} onChange={(event) => setFiltro(event.target.value)} placeholder="Buscar cliente, cédula o cuenta" aria-label="Buscar cuentas" /></div>
          {cargando ? <div className="admin-empty">Cargando cuentas...</div> : cuentasFiltradas.length === 0 ? <div className="admin-empty">No hay cuentas que coincidan con la búsqueda.</div> : (
            <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Cliente</th><th>Cédula</th><th>Número de cuenta</th><th>Tipo</th><th>Moneda</th><th>Saldo</th><th>Estado</th></tr></thead><tbody>
              {cuentasFiltradas.map((x) => <tr key={x.id}><td><strong>{x.clienteNombre}</strong></td><td>{x.cedula}</td><td>{x.numeroCuenta}</td><td>{x.tipoCuenta}</td><td>{x.moneda}</td><td><strong>{money(x.saldo, x.moneda)}</strong></td><td><span className={x.activa ? 'admin-active' : 'admin-inactive'}>{x.activa ? 'Activa' : 'Inactiva'}</span></td></tr>)}
            </tbody></table></div>
          )}
        </section>

        <section className="admin-operation-note"><strong>Reglas para la apertura de cuentas</strong><ul><li>Solo el administrador puede crear cuentas.</li><li>La cuenta debe pertenecer a un cliente existente y activo.</li><li>El número de cuenta se genera automáticamente y debe ser único.</li><li>Se admiten cuentas de Ahorros o Corriente en DOP, USD o EUR.</li><li>La cuenta inicia con saldo cero; los fondos se registran mediante depósitos.</li><li>Se pueden crear hasta 100 cuentas por lote.</li></ul><p>Entorno académico de demostración: no se crean cuentas bancarias reales.</p></section>
      </main>
      <footer className="admin-footer">interNetBanking · Administración de cuentas · Microsoft SQL Server 2025</footer>
    </div>
  );
}
