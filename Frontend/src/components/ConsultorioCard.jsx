import { formatearDireccion, formatearMoneda } from '../constants/catalogo.js';

export default function ConsultorioCard({ consultorio }) {
  const {
    nombre,
    especialidad,
    direccion,
    municipio,
    telefono,
    horario,
    datosComerciales = {},
    calificacionPromedio,
  } = consultorio;

  const municipioMostrar = direccion?.municipio || municipio || 'Comarca Lagunera';
  const metodosPago = Array.isArray(datosComerciales.metodosPago)
    ? datosComerciales.metodosPago
    : [];
  const aceptaSeguro = Boolean(datosComerciales.aceptaSeguro);
  const costo = datosComerciales.costoConsulta;

  return (
    <article className="card consultorio-card">
      <div className="consultorio-card-header">
        <div>
          <h3>{nombre}</h3>
          <p className="muted" style={{ fontSize: '0.88rem', marginTop: 2 }}>
            {municipioMostrar}
          </p>
        </div>
        {especialidad && <span className="badge badge-primary">{especialidad}</span>}
      </div>

      <div className="consultorio-card-meta">
        <span>
          <strong>Dirección:</strong> {formatearDireccion(direccion)}
        </span>
        {horario && (
          <span>
            <strong>Horario:</strong> {horario}
          </span>
        )}
        {telefono && (
          <span>
            <strong>Teléfono:</strong> {telefono}
          </span>
        )}
      </div>

      <div className="consultorio-card-footer">
        <div>
          <span className="price-tag">{formatearMoneda(costo)}</span>
          {typeof calificacionPromedio === 'number' && calificacionPromedio > 0 && (
            <span className="muted" style={{ marginLeft: 8, fontSize: '0.85rem' }}>
              ★ {calificacionPromedio.toFixed(1)}
            </span>
          )}
        </div>

        <div className="badge-row">
          {aceptaSeguro && <span className="badge badge-success">Acepta seguro</span>}
          {metodosPago.map((metodo) => (
            <span key={metodo} className="badge badge-neutral">
              {metodo}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
