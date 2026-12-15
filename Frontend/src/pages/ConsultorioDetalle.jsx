import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AgendarCitaForm from '../components/AgendarCitaForm.jsx';
import MapaConsultorio from '../components/MapaConsultorio.jsx';
import ResenasSeccion from '../components/ResenasSeccion.jsx';
import { formatearDireccion, formatearMoneda } from '../constants/catalogo.js';
import { useAuth } from '../context/AuthContext.jsx';
import { eliminarConsultorio, getConsultorioById } from '../services/api.js';

export default function ConsultorioDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, isMedico } = useAuth();
  const [consultorio, setConsultorio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState(null);

  useEffect(() => {
    let cancel = false;

    async function cargar() {
      try {
        setLoading(true);
        setError(null);
        const json = await getConsultorioById(id);
        if (!cancel) {
          setConsultorio(json.data ?? json);
        }
      } catch (e) {
        if (!cancel) {
          setError(
            e.status === 404
              ? 'Consultorio no encontrado'
              : e.message || 'No se pudo cargar el detalle del consultorio',
          );
        }
      } finally {
        if (!cancel) setLoading(false);
      }
    }

    cargar();
    return () => {
      cancel = true;
    };
  }, [id]);

  const handlePromedioActualizado = useCallback((nuevoPromedio) => {
    setConsultorio((prev) =>
      prev ? { ...prev, calificacionPromedio: nuevoPromedio } : prev,
    );
  }, []);

  if (loading) {
    return (
      <div className="state-box" role="status">
        <p>
          <strong>Cargando detalle del consultorio…</strong>
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="state-box state-error" role="alert">
        <p>
          <strong>{error}</strong>
        </p>
        <Link to="/consultorios" className="btn btn-secondary">
          ← Volver al listado
        </Link>
      </div>
    );
  }

  if (!consultorio) return null;

  const {
    nombre,
    especialidad,
    cedulaProfesional,
    direccion,
    ubicacion,
    telefono,
    horario,
    datosComerciales = {},
    calificacionPromedio,
  } = consultorio;

  const direccionTexto = formatearDireccion(direccion);
  const metodosPago = Array.isArray(datosComerciales.metodosPago)
    ? datosComerciales.metodosPago
    : [];
  const aseguradoras = Array.isArray(datosComerciales.aseguradoras)
    ? datosComerciales.aseguradoras
    : [];

  const consultorioId = consultorio._id || id;
  const userId = user?._id || user?.id;
  const owner = consultorio.administradoPor;
  const ownerId =
    owner && typeof owner === 'object' ? owner._id || owner.id || null : owner || null;
  const esPropietario = Boolean(userId && ownerId && String(ownerId) === String(userId));
  const puedeEditar = isAdmin || (isMedico && esPropietario);

  async function handleEliminar() {
    if (!isAdmin) return;
    const confirmado = window.confirm(
      `¿Seguro que deseas eliminar "${nombre}"? Esta acción no se puede deshacer.`,
    );
    if (!confirmado) return;

    try {
      setEliminando(true);
      setErrorEliminar(null);
      await eliminarConsultorio(id);
      navigate('/consultorios', { replace: true });
    } catch (err) {
      setErrorEliminar(err.message || 'No se pudo eliminar el consultorio.');
    } finally {
      setEliminando(false);
    }
  }

  return (
    <article>
      <div className="page-header" style={{ marginBottom: 14 }}>
        <Link to="/consultorios" className="btn btn-secondary">
          ← Volver al listado
        </Link>

        {(puedeEditar || isAdmin) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {puedeEditar && (
              <Link to={`/consultorios/${consultorioId}/editar`} className="btn btn-primary">
                Editar consultorio
              </Link>
            )}

            {isAdmin && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleEliminar}
                disabled={eliminando}
              >
                {eliminando ? 'Eliminando…' : 'Eliminar consultorio'}
              </button>
            )}
          </div>
        )}
      </div>

      {errorEliminar && (
        <div className="alert-error" role="alert">
          {errorEliminar}
        </div>
      )}

      <div className="card">
        <div className="consultorio-card-header">
          <div>
            <h2>{nombre}</h2>
            {cedulaProfesional && (
              <p className="muted" style={{ fontSize: '0.9rem', marginTop: 4 }}>
                Cédula profesional: {cedulaProfesional}
              </p>
            )}
          </div>
          <div className="badge-row">
            {especialidad && <span className="badge badge-primary">{especialidad}</span>}
            {typeof calificacionPromedio === 'number' && calificacionPromedio > 0 && (
              <span className="badge badge-info">★ {calificacionPromedio.toFixed(1)}</span>
            )}
          </div>
        </div>

        <div className="detail-grid">
          <div>
            <h3>Información del consultorio</h3>
            <div className="detail-list">
              <div className="detail-row">
                <span className="detail-label">Dirección</span>
                <span>{direccionTexto}</span>
              </div>
              {telefono && (
                <div className="detail-row">
                  <span className="detail-label">Teléfono</span>
                  <span>{telefono}</span>
                </div>
              )}
              {horario && (
                <div className="detail-row">
                  <span className="detail-label">Horario de atención</span>
                  <span>{horario}</span>
                </div>
              )}
            </div>
          </div>

          <div>
            <h3>Datos comerciales</h3>
            <div className="detail-list">
              <div className="detail-row">
                <span className="detail-label">Costo de consulta</span>
                <span className="price-tag">{formatearMoneda(datosComerciales.costoConsulta)}</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Métodos de pago</span>
                {metodosPago.length > 0 ? (
                  <div className="badge-row" style={{ marginTop: 4 }}>
                    {metodosPago.map((m) => (
                      <span key={m} className="badge badge-neutral">
                        {m}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="muted">No especificados</span>
                )}
              </div>

              <div className="detail-row">
                <span className="detail-label">Seguro médico</span>
                {datosComerciales.aceptaSeguro ? (
                  <div>
                    <span className="badge badge-success" style={{ marginTop: 4 }}>
                      Acepta seguro médico
                    </span>
                    {aseguradoras.length > 0 && (
                      <p className="muted" style={{ fontSize: '0.9rem', marginTop: 6 }}>
                        Aseguradoras: {aseguradoras.join(', ')}
                      </p>
                    )}
                  </div>
                ) : (
                  <span className="muted">No acepta seguro médico</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h3 style={{ marginBottom: 12 }}>Ubicación en el mapa</h3>
        <MapaConsultorio
          lat={ubicacion?.lat}
          lng={ubicacion?.lng}
          nombre={nombre}
          direccion={direccionTexto}
          height={340}
        />
        {ubicacion?.lat != null && ubicacion?.lng != null && (
          <p className="map-hint">
            Coordenadas: {ubicacion.lat}, {ubicacion.lng}
          </p>
        )}
      </div>

      <AgendarCitaForm consultorioId={consultorio._id || id} consultorioNombre={nombre} />

      <ResenasSeccion
        consultorioId={consultorio._id || id}
        resenasIniciales={consultorio.resenas}
        onPromedioActualizado={handlePromedioActualizado}
      />
    </article>
  );
}
