import { Link } from 'react-router-dom';

export default function NoEncontrada() {
  return (
    <section>
      <h2>Página no encontrada</h2>
      <p>Esa ruta no existe en Directorio Laguna.</p>
      <Link to="/">Ir al inicio</Link>
    </section>
  );
}
