import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getSolicitudesMedico, resolverSolicitudMedico } from '../services/api.js';

const ESTATUS_FILTROS = ['Todas', 'Pendiente', 'Aprobada', 'Rechazada'];

function formatearFecha(fechaValor) {
  if (!fechaValor) return 'No disponible';
  const fecha = new Date(fechaValor);
  if (Number.isNaN(fecha.getTime())) return String(fechaValor);
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(fecha);
}

function claseEstatus(estatus) {
  if (estatus === 'Aprobada') return 'badge badge-success';
  if (estatus === 'Rechazada') return 'badge badge-danger';
  return 'badge badge-warning';
}

export default function AdminSolicitudes() {
  const { isAuthenticated, isAdmin, loading: authLoading } = useAuth();
  const [solicitudes, setSolicitudes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtroEstatus, setFiltroEstatus] = useState('Pendiente');
  const [procesandoId, setProcesandoId] = useState(null);
  const [rechazandoId, setRechazandoId] = useState(null);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [errorAccion, setErrorAccion] = useState(null);
  const [exitoAccion, setExitoAccion] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !isAdmin) return;

    let cancel = false;

    async function cargar() {
      try {
        setLoading(true);
        setError(null);
        const json = await getSolicitudesMedico();
        const lista = json?.data ?? json;
        if (!cancel) {
          setSolicitudes(Array.isArray(lista) ? lista : []);
        }
      } catch (err) {
        if (!cancel) {
          setError(err.message || 'No se pudieron cargar las solicitudes.');
          setSolicitudes([]);
        }
      } finally {
        if (!cancel) setLoading(false);
      }
    }

    cargar();
    return () => {
      cancel = true;
    };
  }, [authLoading, isAuthenticated, isAdmin, reloadKey]);

  async function handleResolver(solicitudId, estatus, motivo = '') {
    if (estatus === 'Aprobada') {
      const ok = window.confirm(
        '¿Aprobar esta solicitud? El usuario recibirá inmediatamente el rol de médico.',
      );
      if (!ok) return;
    }

    try {
      setProcesandoId(solicitudId);
      setErrorAccion(null);
      setExitoAccion(null);

      const json = await resolverSolicitudMedico(solicitudId, {
        estatus,
        ...(estatus === 'Rechazada' && motivo.trim() ? { motivoRechazo: motivo.trim() } : {}),
      });
      const actualizada = json?.data ?? json;

      setSolicitudes((prev) =>
        prev.map((item) => {
          const currentId = item._id || item.id;
          if (currentId !== solicitudId) return item;
          return actualizada && typeof actualizada === 'object'
            ? actualizada
            : { ...item, estatus, motivoRechazo: motivo.trim() };
        }),
      );

      if (rechazandoId === solicitudId) {
        setRechazandoId(null);
        setMotivoRechazo('');
      }

      setExitoAccion(
        estatus === 'Aprobada'
          ? 'Solicitud aprobada. El usuario ahora tiene el rol de médico.'
          : 'Solicitud rechazada correctamente.',
      );
    } catch (err) {
      setErrorAccion(err.message || 'No se pudo resolver la solicitud.');
    } finally {
      setProcesandoId(null);
    }
  }

  function abrirRechazo(solicitudId) {
    setRechazandoId(solicitudId);
    setMotivoRechazo('');
    setErrorAccion(null);
  }

  function cancelarRechazo() {
    setRechazandoId(null);
    setMotivoRechazo('');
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
        <h2>Inicia sesión como administrador</h2>
        <p className="muted" style={{ fontSize: '0.92rem' }}>
          Accede con una cuenta de administrador para revisar las solicitudes de alta como médico.
        </p>
        <div className="hero-actions" style={{ marginTop: 8 }}>
          <Link to="/login" state={{ from: '/admin/solicitudes' }} className="btn btn-primary">
            Iniciar sesión
          </Link>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="state-box state-error">
        <h2>Acceso restringido</h2>
        <p style={{ fontSize: '0.92rem' }}>
          Esta sección es exclusiva para administradores del directorio.
        </p>
        <Link to="/consultorios" className="btn btn-secondary" style={{ marginTop: 6 }}>
          Volver al directorio
        </Link>
      </section>
    );
  }

  const conteos = {
    Todas: solicitudes.length,
    Pendiente: solicitudes.filter((s) => s.estatus === 'Pendiente').length,
    Aprobada: solicitudes.filter((s) => s.estatus === 'Aprobada').length,
    Rechazada: solicitudes.filter((s) => s.estatus === 'Rechazada').length,
  };

  const solicitudesFiltradas =
    filtroEstatus === 'Todas'
      ? solicitudes
      : solicitudes.filter((s) => s.estatus === filtroEstatus);

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Solicitudes de alta como médico</h2>
          <p className="muted" style={{ fontSize: '0.92rem', marginTop: 4 }}>
            Revisa la cédula profesional de los solicitantes y aprueba o rechaza su cambio a rol de
            médico.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setReloadKey((k) => k + 1)}
          disabled={loading}
        >
          Recargar
        </button>
      </div>

      <div className="chip-grid" style={{ marginBottom: 18 }}>
        {ESTATUS_FILTROS.map((est) => (
          <button
            key={est}
            type="button"
            className={`btn btn-sm ${filtroEstatus === est ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFiltroEstatus(est)}
          >
            {est} ({conteos[est]})
          </button>
        ))}
      </div>

      {errorAccion && (
        <div className="alert-error" role="alert">
          {errorAccion}
        </div>
      )}

      {exitoAccion && (
        <div className="alert-success" role="status">
          {exitoAccion}
        </div>
      )}

      {loading && (
        <div className="state-box" role="status">
          <p>
            <strong>Cargando solicitudes…</strong>
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="state-box state-error" role="alert">
          <p>
            <strong>Error al cargar solicitudes:</strong> {error}
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && solicitudesFiltradas.length === 0 && (
        <div className="state-box">
          <h3>No hay solicitudes para mostrar</h3>
          <p className="muted" style={{ fontSize: '0.92rem' }}>
            {filtroEstatus === 'Todas'
              ? 'Todavía no se ha registrado ninguna solicitud de alta como médico.'
              : `No hay solicitudes con estatus "${filtroEstatus}".`}
          </p>
        </div>
      )}

      {!loading && !error && solicitudesFiltradas.length > 0 && (
        <div style={{ display: 'grid', gap: 14 }}>
          {solicitudesFiltradas.map((sol) => {
            const solId = sol._id || sol.id;
            const solicitante =
              sol.usuario && typeof sol.usuario === 'object' ? sol.usuario : null;
            const revisor =
              sol.revisadoPor && typeof sol.revisadoPor === 'object' ? sol.revisadoPor : null;
            const estaProcesando = procesandoId === solId;
            const mostrandoRechazo = rechazandoId === solId;
            const esPendiente = sol.estatus === 'Pendiente';

            return (
              <article key={solId} className="card">
                <div className="consultorio-card-header">
                  <div>
                    <h3>{solicitante?.nombre || 'Usuario solicitante'}</h3>
                    {solicitante?.email && (
                      <p className="muted" style={{ fontSize: '0.88rem', marginTop: 2 }}>
                        {solicitante.email}
                      </p>
                    )}
                  </div>
                  <div className="badge-row">
                    {solicitante?.rol && (
                      <span className="badge badge-neutral">Rol actual: {solicitante.rol}</span>
                    )}
                    <span className={claseEstatus(sol.estatus)}>{sol.estatus}</span>
                  </div>
                </div>

                <div className="consultorio-card-meta">
                  <span>
                    <strong>Cédula profesional:</strong> {sol.cedulaProfesional}
                  </span>
                  {sol.especialidad && (
                    <span>
                      <strong>Especialidad:</strong> {sol.especialidad}
                    </span>
                  )}
                  {sol.notas && (
                    <span>
                      <strong>Notas:</strong> {sol.notas}
                    </span>
                  )}
                  <span>
                    <strong>Fecha de solicitud:</strong> {formatearFecha(sol.createdAt)}
                  </span>
                  {revisor?.nombre && (
                    <span>
                      <strong>Revisado por:</strong> {revisor.nombre}
                    </span>
                  )}
                  {sol.estatus === 'Rechazada' && sol.motivoRechazo && (
                    <span style={{ color: 'var(--danger)' }}>
                      <strong>Motivo de rechazo:</strong> {sol.motivoRechazo}
                    </span>
                  )}
                </div>

                {esPendiente && !mostrandoRechazo && (
                  <div className="cita-card-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={estaProcesando}
                      onClick={() => handleResolver(solId, 'Aprobada')}
                    >
                      {estaProcesando ? 'Procesando…' : 'Aprobar'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={estaProcesando}
                      onClick={() => abrirRechazo(solId)}
                    >
                      Rechazar
                    </button>
                  </div>
                )}

                {esPendiente && mostrandoRechazo && (
                  <div className="resena-form-box" style={{ marginTop: 8 }}>
                    <div className="field" style={{ marginBottom: 12 }}>
                      <label htmlFor={`motivo-${solId}`}>Motivo de rechazo (opcional)</label>
                      <textarea
                        id={`motivo-${solId}`}
                        rows={2}
                        placeholder="Indica brevemente por qué se rechaza la solicitud (ej. cédula no verificable)."
                        value={motivoRechazo}
                        onChange={(e) => setMotivoRechazo(e.target.value)}
                        disabled={estaProcesando}
                      />
                    </div>
                    <div className="cita-card-actions" style={{ borderTop: 'none', paddingTop: 0 }}>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={estaProcesando}
                        onClick={() => handleResolver(solId, 'Rechazada', motivoRechazo)}
                      >
                        {estaProcesando ? 'Rechazando…' : 'Confirmar rechazo'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={estaProcesando}
                        onClick={cancelarRechazo}
                      >
                        Cancelar
                      </button>
                    </div>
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
