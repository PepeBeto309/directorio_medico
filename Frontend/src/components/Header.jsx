import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const navClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

export default function Header() {
  const { user, isAuthenticated, isAdmin, loading, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="brand-link">
          <span className="brand-title">Directorio Médico Laguna</span>
          <span className="brand-subtitle">
            Consultorios y especialistas de la Comarca Lagunera
          </span>
        </Link>

        <nav className="site-nav" aria-label="Navegación principal">
          <NavLink to="/" className={navClass} end>
            Inicio
          </NavLink>
          <NavLink to="/consultorios" className={navClass} end>
            Consultorios
          </NavLink>
          <NavLink to="/consultorios/nuevo" className={navClass}>
            Registrar consultorio
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/mis-citas" className={navClass}>
              Mis citas
            </NavLink>
          )}
        </nav>

        <div className="header-auth">
          {loading ? (
            <span className="muted" style={{ fontSize: '0.85rem' }}>
              Verificando sesión…
            </span>
          ) : isAuthenticated ? (
            <>
              <span className="user-pill">
                <strong>{user.nombre}</strong>
                <span className={`badge ${isAdmin ? 'badge-primary' : 'badge-neutral'}`}>
                  {isAdmin ? 'Admin' : 'Usuario'}
                </span>
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                Cerrar sesión
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navClass}>
                Iniciar sesión
              </NavLink>
              <Link to="/registro" className="btn btn-primary btn-sm">
                Registro
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
