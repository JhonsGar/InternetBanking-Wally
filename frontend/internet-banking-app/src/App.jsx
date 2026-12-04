import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AdminClientes from './pages/AdminClientes.jsx';
import AdminOperaciones from './pages/AdminOperaciones.jsx';
import AdminCuentas from './pages/AdminCuentas.jsx';
import { useAuth } from './context/AuthContext.jsx';

function ProtectedRoute({ children, requiredRole }) {
  const { token, rol, checking } = useAuth();

  if (checking) {
    return <main className="app-loading"><div className="loading-mark">iB</div><p>Verificando sesión...</p></main>;
  }

  if (!token) return <Navigate to="/" replace />;
  if (requiredRole && rol !== requiredRole) {
    return <Navigate to={rol === 'Administrador' ? '/admin/clientes' : '/dashboard'} replace />;
  }

  return children;
}

export default function App() {
  const { token, rol } = useAuth();
  const home = token ? (rol === 'Administrador' ? '/admin/clientes' : '/dashboard') : '/';

  return (
    <Routes>
      <Route path="/" element={token ? <Navigate to={home} replace /> : <Login />} />
      <Route path="/dashboard" element={<ProtectedRoute requiredRole="Cliente"><Dashboard /></ProtectedRoute>} />
      <Route path="/admin/clientes" element={<ProtectedRoute requiredRole="Administrador"><AdminClientes /></ProtectedRoute>} />
      <Route path="/admin/cuentas" element={<ProtectedRoute requiredRole="Administrador"><AdminCuentas /></ProtectedRoute>} />
      <Route path="/admin/operaciones" element={<ProtectedRoute requiredRole="Administrador"><AdminOperaciones /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
}
