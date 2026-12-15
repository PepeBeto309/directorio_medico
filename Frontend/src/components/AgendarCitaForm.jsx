import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { crearCita } from '../services/api.js';

function hoyISO() {
  const ahora = new Date();
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, '0');
  const d = String(ahora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function AgendarCitaForm({ consultorioId, consultorioNombre }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('10:00');
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  if (authLoading) {
    return (
      <div className="card" style={{ marginTop: 20 }}>
        <h3>Agendar cita</h3>
        <p className="muted" style={{ marginTop: 8 }}>
          Verificando sesión…
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="card" style={{ marginTop: 20 }}>
        <h3>Agendar cita</h3>
        <p className="muted" style={{ marginTop: 6, marginBottom: 14, fontSize: '0.92rem' }}>
          Inicia sesión para agendar una consulta en{' '}
          <strong>{consultorioNombre || 'este consultorio'}</strong>.
        </p>
        <div className="hero-actions">
          <Link
            to="/login"
            state={{ from: `/consultorios/${consultorioId}` }}
            className="btn btn-primary"
          >
            Iniciar sesión
          </Link>
          <Link to="/registro" className="btn btn-secondary">
            Crear cuenta
          </Link>
        </div>
      </div>
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setExito(null);

    if (!fecha || !hora || !motivo.trim()) {
      setError('Fecha, hora y motivo de consulta son obligatorios.');
      return;
    }

    try {
      setEnviando(true);
      await crearCita({
        consultorio: consultorioId,
        fecha,
        hora,
        motivo: motivo.trim(),
      });
      setExito('Tu cita se agendó con estatus Pendiente.');
      setFecha('');
      setHora('10:00');
      setMotivo('');
    } catch (err) {
      setError(err.message || 'No se pudo agendar la cita.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="card" style={{ marginTop: 20 }}>
      <h3 style={{ marginBottom: 4 }}>Agendar cita</h3>
      <p className="muted" style={{ fontSize: '0.9rem', marginBottom: 16 }}>
        Solicita tu cita en {consultorioNombre || 'este consultorio'}. Quedará registrada como{' '}
        <strong>Pendiente</strong> hasta ser confirmada.
      </p>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      {exito && (
        <div className="alert-success" role="status">
          <span>{exito}</span>{' '}
          <Link to="/mis-citas" style={{ fontWeight: 600 }}>
            Ver mis citas →
          </Link>
        </div>
      )}

      <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="cita-fecha">Fecha *</label>
            <input
              id="cita-fecha"
              type="date"
              min={hoyISO()}
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="cita-hora">Hora *</label>
            <input
              id="cita-hora"
              type="time"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="cita-motivo">Motivo de la consulta *</label>
          <textarea
            id="cita-motivo"
            rows={3}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ej. Consulta de revisión general o seguimiento"
            required
          />
        </div>

        <div>
          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? 'Agendando cita…' : 'Confirmar solicitud de cita'}
          </button>
        </div>
      </form>
    </div>
  );
}
