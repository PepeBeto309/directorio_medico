import { Link } from 'react-router-dom';
import { ESPECIALIDADES, MUNICIPIOS } from '../constants/catalogo.js';

export default function Inicio() {
  return (
    <section>
      <div className="hero">
        <h2>Encuentra especialistas médicos en la Comarca Lagunera</h2>
        <p>
          Consulta consultorios verificados en {MUNICIPIOS.join(', ')}. Filtra por especialidad,
          municipio y cobertura de seguros, revisa costos y ubica cada consultorio en el mapa.
        </p>
        <div className="hero-actions">
          <Link to="/consultorios" className="btn btn-primary">
            Explorar consultorios
          </Link>
          <Link to="/consultorios/nuevo" className="btn btn-secondary">
            Registrar consultorio
          </Link>
        </div>
      </div>

      <div className="card">
        <h3>Explorar por especialidad</h3>
        <p className="muted" style={{ marginTop: 4, fontSize: '0.92rem' }}>
          Selecciona una especialidad para ver los consultorios disponibles.
        </p>
        <div className="chip-grid">
          {ESPECIALIDADES.map((esp) => (
            <Link
              key={esp}
              to={`/consultorios?especialidad=${encodeURIComponent(esp)}`}
              className="chip-link"
            >
              {esp}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
