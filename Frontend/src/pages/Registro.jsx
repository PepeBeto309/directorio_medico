import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Registro() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/consultorios" replace />;
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!nombre.trim() || !email.trim() || !password) {
      setError('Todos los campos son obligatorios.');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmar) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    try {
      setEnviando(true);
      await register({
        nombre: nombre.trim(),
        email: email.trim(),
        password,
      });
      navigate('/consultorios', { replace: true });
    } catch (err) {
      setError(
        err.status === 409
          ? 'Ya existe una cuenta registrada con ese correo electrónico.'
          : err.message || 'No se pudo completar el registro.',
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="auth-container">
      <div className="card">
        <h2 style={{ marginBottom: 6 }}>Crear cuenta</h2>
        <p className="muted" style={{ fontSize: '0.92rem', marginBottom: 18 }}>
          Regístrate para registrar consultorios, agendar citas y publicar reseñas.
        </p>

        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="reg-nombre">Nombre completo</label>
            <input
              id="reg-nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. María López"
              autoComplete="name"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="reg-email">Correo electrónico</label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@ejemplo.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="reg-password">Contraseña</label>
            <input
              id="reg-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              autoComplete="new-password"
              minLength={6}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="reg-confirmar">Confirmar contraseña</label>
            <input
              id="reg-confirmar"
              type="password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              placeholder="Repite tu contraseña"
              autoComplete="new-password"
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? 'Creando cuenta…' : 'Registrarme'}
          </button>
        </form>

        <p className="muted" style={{ marginTop: 16, fontSize: '0.9rem', textAlign: 'center' }}>
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
      </div>
    </section>
  );
}
