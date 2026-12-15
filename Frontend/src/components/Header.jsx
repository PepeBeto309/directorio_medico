import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getMiConsultorio } from '../services/api.js';

const navClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

export default function Header() {
  const { user, isAuthenticated, isAdmin, isMedico, loading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [miConsultorioId, setMiConsultorioId] = useState(null);

  useEffect(() => {
    setMenuAbierto(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuAbierto) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setMenuAbierto(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuAbierto]);

  useEffect(() => {
    if (!isAuthenticated || !isMedico) {
      setMiConsultorioId(null);
      return undefined;
    }

    let cancel = false;
    async function cargarMiConsultorio() {
      try {
        const json = await getMiConsultorio();
        const consultorio = json?.data ?? null;
        if (!cancel) {
          setMiConsultorioId(consultorio?._id || consultorio?.id || null);
        }
      } catch {
        if (!cancel) setMiConsultorioId(null);
      }
    }

    cargarMiConsultorio();
    return () => {
      cancel = true;
    };
  }, [isAuthenticated, isMedico, location.pathname]);

  function handleLogout() {
    setMenuAbierto(false);
    logout();
    navigate('/');
  }

  const esUsuarioNormal = isAuthenticated && !isAdmin && !isMedico;
  const rolEtiqueta = isAdmin ? 'Admin' : isMedico ? 'Médico' : 'Usuario';
  const rolBadgeClass = isAdmin
    ? 'badge-primary'
    : isMedico
      ? 'badge-info'
      : 'badge-neutral';

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="site-header-top">
          <Link to="/" className="brand-link">
            <span className="brand-title">Directorio Médico Laguna</span>
            <span className="brand-subtitle">
              Consultorios y especialistas de la Comarca Lagunera
            </span>
          </Link>

          <button
            type="button"
            className={`menu-toggle ${menuAbierto ? 'is-open' : ''}`}
            aria-expanded={menuAbierto}
            aria-controls="header-menu-panel"
            aria-label={menuAbierto ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            onClick={() => setMenuAbierto((prev) => !prev)}
          >
            <span className="menu-toggle-bar" aria-hidden="true" />
            <span className="menu-toggle-bar" aria-hidden="true" />
            <span className="menu-toggle-bar" aria-hidden="true" />
          </button>
        </div>

        <div id="header-menu-panel" className={`header-menu ${menuAbierto ? 'is-open' : ''}`}>
          <nav className="site-nav" aria-label="Navegación principal">
            <NavLink to="/" className={navClass} end>
              Inicio
            </NavLink>
            <NavLink to="/consultorios" className={navClass} end>
              Consultorios
            </NavLink>

            {isAdmin && (
              <NavLink to="/consultorios/nuevo" className={navClass}>
                Registrar consultorio
              </NavLink>
            )}

            {isMedico &&
              (miConsultorioId ? (
                <NavLink to={`/consultorios/${miConsultorioId}`} className={navClass}>
                  Mi consultorio
                </NavLink>
              ) : (
                <NavLink to="/consultorios/nuevo" className={navClass}>
                  Registrar consultorio
                </NavLink>
              ))}

            {isAuthenticated && (
              <NavLink to="/mis-citas" className={navClass}>
                {isAdmin ? 'Gestión de citas' : 'Mis citas'}
              </NavLink>
            )}

            {esUsuarioNormal && (
              <NavLink to="/solicitar-medico" className={navClass}>
                Ser médico
              </NavLink>
            )}

            {isAdmin && (
              <NavLink to="/admin/solicitudes" className={navClass}>
                Solicitudes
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
                  <span className={`badge ${rolBadgeClass}`}>{rolEtiqueta}</span>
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
      </div>
    </header>
  );
}
