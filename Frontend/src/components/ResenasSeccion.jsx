import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { crearResena, getResenas } from '../services/api.js';

function formatearFecha(fechaValor) {
  if (!fechaValor) return '';
  const fecha = new Date(fechaValor);
  if (Number.isNaN(fecha.getTime())) return '';
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
  }).format(fecha);
}

function calcularPromedio(lista) {
  if (!Array.isArray(lista) || lista.length === 0) return 0;
  const suma = lista.reduce((acc, item) => acc + (Number(item.calificacion) || 0), 0);
  return Number((suma / lista.length).toFixed(1));
}

function Estrellas({ valor }) {
  const llenas = Math.round(Number(valor) || 0);
  return (
    <span className="stars-display" aria-label={`${llenas} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= llenas ? 'star-filled' : 'star-empty'}>
          ★
        </span>
      ))}
    </span>
  );
}

export default function ResenasSeccion({
  consultorioId,
  resenasIniciales,
  onPromedioActualizado,
}) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [resenas, setResenas] = useState(Array.isArray(resenasIniciales) ? resenasIniciales : []);
  const [loading, setLoading] = useState(!Array.isArray(resenasIniciales));
  const [errorCarga, setErrorCarga] = useState(null);

  const [calificacion, setCalificacion] = useState(5);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorForm, setErrorForm] = useState(null);
  const [exito, setExito] = useState(null);

  useEffect(() => {
    let cancel = false;

    async function cargar() {
      try {
        if (!Array.isArray(resenasIniciales)) {
          setLoading(true);
        }
        setErrorCarga(null);
        const json = await getResenas(consultorioId);
        const lista = json.data ?? json;
        if (!cancel && Array.isArray(lista)) {
          setResenas(lista);
        }
      } catch (err) {
        if (!cancel && !Array.isArray(resenasIniciales)) {
          setErrorCarga(err.message || 'No se pudieron cargar las reseñas.');
        }
      } finally {
        if (!cancel) setLoading(false);
      }
    }

    cargar();
    return () => {
      cancel = true;
    };
  }, [consultorioId, resenasIniciales]);

  async function onSubmit(e) {
    e.preventDefault();
    setErrorForm(null);
    setExito(null);

    if (calificacion < 1 || calificacion > 5) {
      setErrorForm('Selecciona una calificación entre 1 y 5 estrellas.');
      return;
    }

    if (!comentario.trim()) {
      setErrorForm('Escribe un comentario sobre tu experiencia.');
      return;
    }

    try {
      setEnviando(true);
      const json = await crearResena(consultorioId, {
        calificacion,
        comentario: comentario.trim(),
      });

      const creadaRaw = json.data?.resena ?? json.data ?? json;
      const nuevaResena = {
        _id: creadaRaw?._id || `tmp-${Date.now()}`,
        calificacion: creadaRaw?.calificacion ?? calificacion,
        comentario: creadaRaw?.comentario ?? comentario.trim(),
        createdAt: creadaRaw?.createdAt || new Date().toISOString(),
        usuario:
          creadaRaw?.usuario && typeof creadaRaw.usuario === 'object'
            ? creadaRaw.usuario
            : { nombre: user?.nombre || 'Paciente' },
      };

      const siguienteLista = [nuevaResena, ...resenas];
      setResenas(siguienteLista);

      const promedioBackend =
        typeof json.calificacionPromedio === 'number'
          ? json.calificacionPromedio
          : typeof json.data?.calificacionPromedio === 'number'
            ? json.data.calificacionPromedio
            : null;

      onPromedioActualizado?.(
        promedioBackend !== null ? promedioBackend : calcularPromedio(siguienteLista),
      );

      setCalificacion(5);
      setComentario('');
      setExito('¡Gracias! Tu reseña ha sido publicada.');
    } catch (err) {
      setErrorForm(err.message || 'No se pudo publicar la reseña.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="card" style={{ marginTop: 20 }}>
      <div className="consultorio-card-header" style={{ marginBottom: 16 }}>
        <div>
          <h3>Reseñas de pacientes</h3>
          <p className="muted" style={{ fontSize: '0.9rem', marginTop: 2 }}>
            {resenas.length === 0
              ? 'Aún no hay reseñas para este consultorio.'
              : `${resenas.length} ${resenas.length === 1 ? 'reseña publicada' : 'reseñas publicadas'}`}
          </p>
        </div>
        {resenas.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Estrellas valor={calcularPromedio(resenas)} />
            <strong>{calcularPromedio(resenas).toFixed(1)}</strong>
          </div>
        )}
      </div>

      {/* Formulario de nueva reseña */}
      <div className="resena-form-box">
        {authLoading ? (
          <p className="muted" style={{ fontSize: '0.9rem' }}>
            Verificando sesión…
          </p>
        ) : !isAuthenticated ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
            <p className="muted" style={{ fontSize: '0.92rem' }}>
              Inicia sesión para calificar este consultorio y compartir tu experiencia.
            </p>
            <Link
              to="/login"
              state={{ from: `/consultorios/${consultorioId}` }}
              className="btn btn-primary btn-sm"
            >
              Iniciar sesión
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h4 style={{ fontSize: '1rem' }}>Escribir una reseña</h4>

            {errorForm && (
              <div className="alert-error" role="alert" style={{ marginBottom: 0 }}>
                {errorForm}
              </div>
            )}

            {exito && (
              <div className="alert-success" role="status" style={{ marginBottom: 0 }}>
                {exito}
              </div>
            )}

            <div className="field">
              <label>Calificación *</label>
              <div className="star-picker" role="radiogroup" aria-label="Calificación en estrellas">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`star-btn ${n <= calificacion ? 'active' : ''}`}
                    onClick={() => setCalificacion(n)}
                    aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
                    aria-pressed={n <= calificacion}
                  >
                    ★
                  </button>
                ))}
                <span className="muted" style={{ fontSize: '0.88rem', marginLeft: 6 }}>
                  {calificacion} / 5
                </span>
              </div>
            </div>

            <div className="field">
              <label htmlFor="resena-comentario">Comentario *</label>
              <textarea
                id="resena-comentario"
                rows={3}
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                placeholder="Cuéntanos cómo fue la atención, puntualidad e instalaciones…"
                required
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={enviando}>
                {enviando ? 'Publicando…' : 'Publicar reseña'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Listado de reseñas */}
      {loading && (
        <p className="muted" style={{ marginTop: 16 }}>
          Cargando reseñas…
        </p>
      )}

      {!loading && errorCarga && (
        <div className="alert-error" role="alert" style={{ marginTop: 16, marginBottom: 0 }}>
          {errorCarga}
        </div>
      )}

      {!loading && !errorCarga && resenas.length > 0 && (
        <div className="resenas-list">
          {resenas.map((r) => {
            const resenaId = r._id || r.id;
            const autor =
              r.usuario && typeof r.usuario === 'object' ? r.usuario.nombre : 'Paciente';
            const fecha = formatearFecha(r.createdAt);

            return (
              <article key={resenaId} className="resena-item">
                <div className="resena-item-header">
                  <div>
                    <strong>{autor || 'Paciente'}</strong>
                    {fecha && (
                      <span className="muted" style={{ fontSize: '0.82rem', marginLeft: 8 }}>
                        {fecha}
                      </span>
                    )}
                  </div>
                  <Estrellas valor={r.calificacion} />
                </div>
                <p style={{ marginTop: 6, fontSize: '0.95rem' }}>{r.comentario}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
