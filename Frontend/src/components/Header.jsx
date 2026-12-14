import { NavLink } from 'react-router-dom';

const linkStyle = ({ isActive }) => ({
  marginRight: 12,
  textDecoration: 'none',
  color: isActive ? '#24467b' : '#334155',
  fontWeight: isActive ? 700 : 400,
});

export default function Header() 
{
  return (
    <header style={{ marginBottom: '1.5rem' }}>
      <h1 style={{ margin: 0 }}>Directorio Laguna</h1>
      <p>&nbsp;</p>
      <p style={{ margin: '0.25rem 0 0', color: '#475569' }}>
        Negocios y servicios de la Comarca Lagunera
      </p>
      <nav>
        <NavLink to="/" style={linkStyle} end>Inicio</NavLink>
        <NavLink to="/negocios" style={linkStyle}> Negocios</NavLink>
        <NavLink to="/negocios/nuevo" style={linkStyle}>Alta</NavLink>
      </nav>
    </header>
  );
}