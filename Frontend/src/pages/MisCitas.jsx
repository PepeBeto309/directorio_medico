import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { cambiarEstatusCita, getMisCitas } from '../services/api.js';

const ESTATUS_FILTROS = ['Todas', 'Pendiente', 'Confirmada', 'Cancelada'];

function formatearFecha(fechaValor) {
  if (!fechaValor) return 'Fecha no especificada';
  const fecha = new Date(fechaValor);
  if (Number.isNaN(fecha.getTime())) return String(fechaValor);
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(fecha);
}

function claseEstatus(estatus) {
  if (estatus === 'Confirmada') return 'badge badge-success';
  if (estatus === 'Cancelada') return 'badge badge-danger';
  return 'badge badge-warning';
}

export default function MisCitas() {
  const { isAuthenticated, isAdmin, loading: authLoading } = useAuth();
  const [citas, setCitas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtroEstatus, setFiltroEstatus] = useState('Todas');
  const [procesandoId, setProcesandoId] = useState(null);
  const [errorAccion, setErrorAccion] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    let cancel = false;

    async function cargar() {
      try {
        setLoading(true);
        setError(null);
        const json = await getMisCitas();
        const lista = json.data ?? json;
        if (!cancel) {
          setCitas(Array.isArray(lista) ? lista : []);
        }
      } catch (e) {
        if (!cancel) {
          setError(e.message || 'No se pudieron cargar las citas.');
          setCitas([]);
        }
      } finally {
        if (!cancel) setLoading(false);
      }
    }

    cargar();
    return () => {
      cancel = true;
    };
  }, [authLoading, isAuthenticated, reloadKey]);

  async function handleCambiarEstatus(citaId, nuevoEstatus) {
    if (nuevoEstatus === 'Cancelada') {
      const ok = window.confirm('¿Seguro que deseas cancelar esta cita?');
      if (!ok) return;
    }

    try {
      setProcesandoId(citaId);
      setErrorAccion(null);
      const json = await cambiarEstatusCita(citaId, nuevoEstatus);
      const actualizada = json.data ?? json;

      setCitas((prev) =>
        prev.map((c) => {
          const currentId = c._id || c.id;
          if (currentId !== citaId) return c;
          return {
            ...c,
            ...(actualizada && typeof actualizada === 'object' ? actualizada : {}),
            estatus: actualizada?.estatus || nuevoEstatus,
          };
        }),
      );
    } catch (err) {
      setErrorAccion(err.message || 'No se pudo actualizar el estatus de la cita.');
    } finally {
      setProcesandoId(null);
    }
  }

  if (authLoading) {
    return (
      <div className="state-box" role="status">
        <p>
          <strong>Verificando sesión…</strong>
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="state-box">
        <h2>Inicia sesión para ver tus citas</h2>
        <p className="muted" style={{ fontSize: '0.92rem' }}>
          Accede a tu cuenta para consultar, agendar o gestionar citas médicas.
        </p>
        <div className="hero-actions" style={{ marginTop: 8 }}>
          <Link to="/login" state={{ from: '/mis-citas' }} className="btn btn-primary">
            Iniciar sesión
          </Link>
          <Link to="/registro" className="btn btn-secondary">
            Crear cuenta
          </Link>
        </div>
      </section>
    );
  }

  const citasFiltradas =
    filtroEstatus === 'Todas' ? citas : citas.filter((c) => c.estatus === filtroEstatus);

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>{isAdmin ? 'Gestión de citas' : 'Mis citas'}</h2>
          <p className="muted" style={{ fontSize: '0.92rem' }}>
            {isAdmin
              ? 'Visualiza todas las citas registradas y confirma o cancela solicitudes.'
              : 'Consulta el historial de tus citas médicas y cancela si lo necesitas.'}
          </p>
        </div>
        <Link to="/consultorios" className="btn btn-primary">
          Explorar consultorios
        </Link>
      </div>

      <div className="chip-grid" style={{ marginBottom: 18 }}>
        {ESTATUS_FILTROS.map((est) => (
          <button
            key={est}
            type="button"
            className={`btn btn-sm ${filtroEstatus === est ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFiltroEstatus(est)}
          >
            {est}
          </button>
        ))}
      </div>

      {errorAccion && (
        <div className="alert-error" role="alert">
          {errorAccion}
        </div>
      )}

      {loading && (
        <div className="state-box" role="status">
          <p>
            <strong>Cargando citas…</strong>
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="state-box state-error" role="alert">
          <p>
            <strong>Error al cargar citas:</strong> {error}
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && citasFiltradas.length === 0 && (
        <div className="state-box">
          <h3>No hay citas para mostrar</h3>
          <p className="muted" style={{ fontSize: '0.92rem' }}>
            {filtroEstatus === 'Todas'
              ? 'Todavía no hay citas agendadas.'
              : `No hay citas con estatus "${filtroEstatus}".`}
          </p>
          <Link to="/consultorios" className="btn btn-primary" style={{ marginTop: 6 }}>
            Buscar un consultorio
          </Link>
        </div>
      )}

      {!loading && !error && citasFiltradas.length > 0 && (
        <div style={{ display: 'grid', gap: 14 }}>
          {citasFiltradas.map((cita) => {
            const citaId = cita._id || cita.id;
            const consultorioObj =
              cita.consultorio && typeof cita.consultorio === 'object' ? cita.consultorio : null;
            const consultorioId = consultorioObj?._id || consultorioObj?.id || cita.consultorio;
            const pacienteObj =
              cita.paciente && typeof cita.paciente === 'object' ? cita.paciente : null;
            const estaProcesando = procesandoId === citaId;
            const puedeConfirmar = isAdmin && cita.estatus === 'Pendiente';
            const puedeCancelar = cita.estatus !== 'Cancelada';

            return (
              <article key={citaId} className="card">
                <div className="consultorio-card-header">
                  <div>
                    <h3>
                      {consultorioObj?.nombre ? (
                        <Link to={`/consultorios/${consultorioId}`}>{consultorioObj.nombre}</Link>
                      ) : (
                        'Consultorio médico'
                      )}
                    </h3>
                    {consultorioObj?.especialidad && (
                      <p className="muted" style={{ fontSize: '0.88rem', marginTop: 2 }}>
                        {consultorioObj.especialidad}
                      </p>
                    )}
                  </div>
                  <span className={claseEstatus(cita.estatus)}>{cita.estatus}</span>
                </div>

                <div className="consultorio-card-meta">
                  <span>
                    <strong>Fecha y hora:</strong> {formatearFecha(cita.fecha)} · {cita.hora}
                  </span>
                  <span>
                    <strong>Motivo:</strong> {cita.motivo}
                  </span>
                  {isAdmin && pacienteObj && (
                    <span>
                      <strong>Paciente:</strong> {pacienteObj.nombre}
                      {pacienteObj.email ? ` (${pacienteObj.email})` : ''}
                    </span>
                  )}
                </div>

                {(puedeConfirmar || puedeCancelar) && (
                  <div className="cita-card-actions">
                    {puedeConfirmar && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={estaProcesando}
                        onClick={() => handleCambiarEstatus(citaId, 'Confirmada')}
                      >
                        {estaProcesando ? 'Actualizando…' : 'Confirmar cita'}
                      </button>
                    )}

                    {puedeCancelar && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={estaProcesando}
                        onClick={() => handleCambiarEstatus(citaId, 'Cancelada')}
                      >
                        {estaProcesando ? 'Actualizando…' : 'Cancelar cita'}
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
