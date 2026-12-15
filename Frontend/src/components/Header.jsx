import { Link, NavLink } from 'react-router-dom';

const navClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

export default function Header() {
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
        </nav>
      </div>
    </header>
  );
}
