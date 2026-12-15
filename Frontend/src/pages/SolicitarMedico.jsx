import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ESPECIALIDADES } from '../constants/catalogo.js';
import { crearSolicitudMedico, getMiSolicitudMedico } from '../services/api.js';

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

export default function SolicitarMedico() {
  const {
    user,
    isAuthenticated,
    isMedico,
    isAdmin,
    loading: authLoading,
    refreshUser,
  } = useAuth();

  const [solicitud, setSolicitud] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [cedulaProfesional, setCedulaProfesional] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [notas, setNotas] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorForm, setErrorForm] = useState(null);
  const [exitoForm, setExitoForm] = useState(null);

  useEffect(() => {
    if (authLoading || !isAuthenticated || isAdmin) return;

    let cancel = false;

    async function cargarSolicitud() {
      try {
        setLoading(true);
        setErrorCarga(null);
        const json = await getMiSolicitudMedico();
        const data = json?.data ?? null;
        if (!cancel) {
          setSolicitud(data);
          if (data?.estatus === 'Aprobada' && !isMedico) {
            await refreshUser();
          }
        }
      } catch (err) {
        if (!cancel) {
          setErrorCarga(err.message || 'No se pudo consultar el estado de tu solicitud.');
        }
      } finally {
        if (!cancel) setLoading(false);
      }
    }

    cargarSolicitud();
    return () => {
      cancel = true;
    };
  }, [authLoading, isAuthenticated, isAdmin, isMedico, reloadKey, refreshUser]);

  async function handleActualizarEstado() {
    await refreshUser();
    setReloadKey((k) => k + 1);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorForm(null);
    setExitoForm(null);

    const cedulaLimpia = cedulaProfesional.trim();
    if (!cedulaLimpia) {
      setErrorForm('Ingresa tu número de cédula profesional o identificación médica.');
      return;
    }

    try {
      setEnviando(true);
      const json = await crearSolicitudMedico({
        cedulaProfesional: cedulaLimpia,
        especialidad: especialidad.trim(),
        notas: notas.trim(),
      });
      const creada = json?.data ?? json;
      setSolicitud(creada);
      setCedulaProfesional('');
      setEspecialidad('');
      setNotas('');
      setExitoForm(
        'Tu solicitud fue enviada correctamente. Un administrador la revisará pronto.',
      );
    } catch (err) {
      setErrorForm(err.message || 'No se pudo enviar la solicitud.');
    } finally {
      setEnviando(false);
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
        <h2>Inicia sesión para solicitar el rol de médico</h2>
        <p className="muted" style={{ fontSize: '0.92rem' }}>
          Necesitas una cuenta activa para acreditar tu cédula profesional y publicar tu consultorio.
        </p>
        <div className="hero-actions" style={{ marginTop: 8 }}>
          <Link to="/login" state={{ from: '/solicitar-medico' }} className="btn btn-primary">
            Iniciar sesión
          </Link>
          <Link to="/registro" className="btn btn-secondary">
            Crear cuenta
          </Link>
        </div>
      </section>
    );
  }

  if (isAdmin) {
    return (
      <section className="card">
        <div className="page-header" style={{ marginBottom: 10 }}>
          <h2>Cuenta de administrador</h2>
          <span className="badge badge-primary">Admin</span>
        </div>
        <p className="muted" style={{ marginBottom: 16 }}>
          Tu cuenta ya cuenta con permisos de administrador. Puedes gestionar las solicitudes de
          médicos o administrar directamente los consultorios del directorio.
        </p>
        <div className="hero-actions">
          <Link to="/admin/solicitudes" className="btn btn-primary">
            Ir al panel de solicitudes
          </Link>
          <Link to="/consultorios" className="btn btn-secondary">
            Ver consultorios
          </Link>
        </div>
      </section>
    );
  }

  if (isMedico) {
    return (
      <section className="card">
        <div className="page-header" style={{ marginBottom: 10 }}>
          <div>
            <h2>¡Ya eres médico verificado!</h2>
            <p className="muted" style={{ fontSize: '0.92rem', marginTop: 4 }}>
              Hola, {user?.nombre}. Tu cuenta tiene el rol de médico activo.
            </p>
          </div>
          <span className="badge badge-success">Médico</span>
        </div>

        <p style={{ marginBottom: 16 }}>
          Ya puedes registrar y administrar la ficha de tu consultorio médico en el directorio de La
          Laguna.
        </p>

        {solicitud && (
          <div className="detail-list" style={{ marginBottom: 18 }}>
            <div className="detail-row">
              <span className="detail-label">Cédula profesional acreditada</span>
              <span>{solicitud.cedulaProfesional}</span>
            </div>
            {solicitud.especialidad && (
              <div className="detail-row">
                <span className="detail-label">Especialidad</span>
                <span>{solicitud.especialidad}</span>
              </div>
            )}
          </div>
        )}

        <div className="hero-actions">
          <Link to="/consultorios/nuevo" className="btn btn-primary">
            Registrar mi consultorio
          </Link>
          <Link to="/consultorios" className="btn btn-secondary">
            Explorar directorio
          </Link>
        </div>
      </section>
    );
  }

  const tienePendiente = solicitud?.estatus === 'Pendiente';
  const puedeEnviar = !tienePendiente;

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Solicitar alta como médico</h2>
          <p className="muted" style={{ fontSize: '0.92rem', marginTop: 4 }}>
            Acredita tu cédula profesional para obtener el rol de médico y publicar tu consultorio.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleActualizarEstado}
          disabled={loading}
        >
          Actualizar estado
        </button>
      </div>

      {loading && (
        <div className="state-box" role="status">
          <p>
            <strong>Consultando el estado de tu solicitud…</strong>
          </p>
        </div>
      )}

      {!loading && errorCarga && (
        <div className="state-box state-error" role="alert" style={{ marginBottom: 18 }}>
          <p>
            <strong>Error:</strong> {errorCarga}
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

      {exitoForm && (
        <div className="alert-success" role="status">
          {exitoForm}
        </div>
      )}

      {!loading && solicitud && (
        <article className="card" style={{ marginBottom: 20 }}>
          <div className="consultorio-card-header">
            <div>
              <h3>Estado de tu última solicitud</h3>
              <p className="muted" style={{ fontSize: '0.88rem', marginTop: 2 }}>
                Enviada el {formatearFecha(solicitud.createdAt)}
              </p>
            </div>
            <span className={claseEstatus(solicitud.estatus)}>{solicitud.estatus}</span>
          </div>

          <div className="consultorio-card-meta">
            <span>
              <strong>Cédula profesional:</strong> {solicitud.cedulaProfesional}
            </span>
            {solicitud.especialidad && (
              <span>
                <strong>Especialidad:</strong> {solicitud.especialidad}
              </span>
            )}
            {solicitud.notas && (
              <span>
                <strong>Notas:</strong> {solicitud.notas}
              </span>
            )}
            {solicitud.revisadoPor?.nombre && (
              <span>
                <strong>Revisado por:</strong> {solicitud.revisadoPor.nombre}
              </span>
            )}
            {solicitud.estatus === 'Rechazada' && solicitud.motivoRechazo && (
              <span style={{ color: 'var(--danger)' }}>
                <strong>Motivo del rechazo:</strong> {solicitud.motivoRechazo}
              </span>
            )}
          </div>

          {tienePendiente && (
            <p className="muted" style={{ fontSize: '0.9rem' }}>
              Tu solicitud está en revisión por un administrador. Cuando sea aprobada, tu rol se
              actualizará automáticamente a <strong>Médico</strong>.
            </p>
          )}

          {solicitud.estatus === 'Rechazada' && (
            <p className="muted" style={{ fontSize: '0.9rem' }}>
              Puedes corregir tus datos y enviar una nueva solicitud usando el formulario de abajo.
            </p>
          )}
        </article>
      )}

      {!loading && puedeEnviar && (
        <form className="card" onSubmit={handleSubmit} noValidate>
          <div className="form-section">
            <h3>Datos de acreditación médica</h3>

            {errorForm && (
              <div className="alert-error" role="alert" style={{ marginBottom: 0 }}>
                {errorForm}
              </div>
            )}

            <div className="form-grid">
              <div className="field">
                <label htmlFor="cedulaProfesional">
                  Cédula profesional / Identificación médica *
                </label>
                <input
                  id="cedulaProfesional"
                  name="cedulaProfesional"
                  type="text"
                  required
                  placeholder="Ej. 12345678"
                  value={cedulaProfesional}
                  onChange={(e) => setCedulaProfesional(e.target.value)}
                  disabled={enviando}
                />
              </div>

              <div className="field">
                <label htmlFor="especialidad">Especialidad (opcional)</label>
                <input
                  id="especialidad"
                  name="especialidad"
                  type="text"
                  list="especialidades-catalogo"
                  placeholder="Ej. Medicina General, Cardiología…"
                  value={especialidad}
                  onChange={(e) => setEspecialidad(e.target.value)}
                  disabled={enviando}
                />
                <datalist id="especialidades-catalogo">
                  {ESPECIALIDADES.map((esp) => (
                    <option key={esp} value={esp} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="field">
              <label htmlFor="notas">Notas adicionales (opcional)</label>
              <textarea
                id="notas"
                name="notas"
                rows={3}
                placeholder="Hospital, clínica, años de experiencia o cualquier dato que facilite la validación."
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                disabled={enviando}
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={enviando}>
                {enviando ? 'Enviando solicitud…' : 'Enviar solicitud'}
              </button>
              <Link to="/consultorios" className="btn btn-secondary">
                Cancelar
              </Link>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
