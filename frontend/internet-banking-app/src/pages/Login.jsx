import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import CedulaInput from '../components/CedulaInput.jsx';

export default function Login() {
  const [modo, setModo] = useState('cliente');
  const [cedula, setCedula] = useState('');
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, loginAdmin } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (modo === 'admin') {
        await loginAdmin(usuario, contrasena);
        navigate('/admin/clientes', { replace: true });
      } else {
        await login(cedula);
        navigate('/dashboard', { replace: true });
      }
    } catch (exception) {
      setError(exception.message || 'No fue posible iniciar sesión.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-layout">
        <section className="welcome-panel" aria-labelledby="welcome-title">
          <p className="welcome-eyebrow">Banca Digital Segura</p>
          <h1 id="welcome-title" className="welcome-title">
            Bienvenido a <span>interNetBanking</span>
          </h1>
          <p className="welcome-description">
            Gestiona tus cuentas multi-moneda, consulta tus saldos y transacciones,
            realiza transferencias entre tus cuentas y mantén el control de tus finanzas.
          </p>
        </section>

        <section className="login-card" aria-labelledby="login-title">
          <div className="login-card-heading">
            <div className="login-logo" aria-hidden="true">iB</div>
            <div>
              <h2 id="login-title">{modo === 'admin' ? 'Administración' : 'Acceso a tu Cuenta'}</h2>
              <p>{modo === 'admin' ? 'Ingresa con las credenciales administrativas' : 'Introduce tu número de cédula para continuar'}</p>
            </div>
          </div>

          <div className="login-mode-switch" role="group" aria-label="Tipo de acceso">
            <button type="button" className={modo === 'cliente' ? 'active' : ''} onClick={() => { setModo('cliente'); setError(''); }}>Cliente</button>
            <button type="button" className={modo === 'admin' ? 'active' : ''} onClick={() => { setModo('admin'); setError(''); }}>Administrador</button>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            {modo === 'cliente' ? (
              <div className="login-field">
                <label htmlFor="cedula">Cédula de Identidad</label>
                <CedulaInput
                  id="cedula"
                  value={cedula}
                  onChange={(event) => setCedula(event.target.value)}
                  required
                  className="login-input"
                />
              </div>
            ) : (
              <>
                <div className="login-field">
                  <label htmlFor="admin-user">Usuario administrativo</label>
                  <input id="admin-user" className="login-input" autoComplete="username" value={usuario} onChange={(event) => setUsuario(event.target.value)} required />
                </div>
                <div className="login-field">
                  <label htmlFor="admin-password">Contraseña</label>
                  <input id="admin-password" className="login-input" type="password" autoComplete="current-password" value={contrasena} onChange={(event) => setContrasena(event.target.value)} required />
                </div>
              </>
            )}

            {error && <div className="login-error" role="alert">{error}</div>}

            <button type="submit" disabled={loading} className="login-submit">
              {loading ? 'Verificando...' : modo === 'admin' ? 'Entrar a Administración' : 'Ingresar al Sistema'}
            </button>
          </form>

          <footer className="login-footer">
            Protegido con estándares de seguridad bancaria
            <span aria-hidden="true"> • </span>
            interNetBanking © 2026
          </footer>

          {modo === 'cliente' ? (
            <p className="demo-note">Acceso académico de demostración. Cédula de prueba: <strong>001-1234567-8</strong></p>
          ) : (
            <p className="demo-note">Administrador de demostración: <strong>admin</strong> · Contraseña: <strong>Admin@2026!</strong></p>
          )}
        </section>
      </div>
    </main>
  );
}
