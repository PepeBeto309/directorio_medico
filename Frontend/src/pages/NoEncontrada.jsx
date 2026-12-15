import { Link } from 'react-router-dom';

export default function NoEncontrada() {
  return (
    <section className="state-box">
      <h2>Página no encontrada (404)</h2>
      <p className="muted">
        La ruta que buscas no existe en Directorio Médico Laguna.
      </p>
      <div className="hero-actions" style={{ marginTop: 8 }}>
        <Link to="/" className="btn btn-primary">
          Ir al inicio
        </Link>
        <Link to="/consultorios" className="btn btn-secondary">
          Ver consultorios
        </Link>
      </div>
    </section>
  );
}
