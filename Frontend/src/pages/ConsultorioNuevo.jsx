import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MapaConsultorio from '../components/MapaConsultorio.jsx';
import {
  ESPECIALIDADES,
  LAGUNA_CENTER,
  METODOS_PAGO,
  MUNICIPIOS,
} from '../constants/catalogo.js';
import { useAuth } from '../context/AuthContext.jsx';
import { crearConsultorio, getMiConsultorio } from '../services/api.js';

const estadoInicial = {
  nombre: '',
  especialidad: ESPECIALIDADES[0],
  cedulaProfesional: '',
  calle: '',
  numero: '',
  colonia: '',
  municipio: MUNICIPIOS[0],
  lat: LAGUNA_CENTER.lat,
  lng: LAGUNA_CENTER.lng,
  telefono: '',
  horario: 'Lun-Vie 09:00 - 18:00, Sáb 09:00 - 14:00',
  costoConsulta: '',
  metodosPago: ['Efectivo'],
  aceptaSeguro: false,
  aseguradorasTexto: '',
};

export default function ConsultorioNuevo() {
  const navigate = useNavigate();
  const { isAuthenticated, isMedico, isAdmin, loading: authLoading } = useAuth();
  const [form, setForm] = useState(estadoInicial);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [miConsultorio, setMiConsultorio] = useState(null);
  const [consultorioVerificado, setConsultorioVerificado] = useState(false);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !isMedico) return;

    let cancel = false;

    async function verificarConsultorio() {
      try {
        const json = await getMiConsultorio();
        const data = json?.data ?? null;
        if (!cancel) {
          setMiConsultorio(data);
        }
      } catch {
        if (!cancel) {
          setMiConsultorio(null);
        }
      } finally {
        if (!cancel) {
          setConsultorioVerificado(true);
        }
      }
    }

    verificarConsultorio();
    return () => {
      cancel = true;
    };
  }, [authLoading, isAuthenticated, isMedico]);

  function onChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  function toggleMetodoPago(metodo) {
    setForm((prev) => {
      const existe = prev.metodosPago.includes(metodo);
      return {
        ...prev,
        metodosPago: existe
          ? prev.metodosPago.filter((m) => m !== metodo)
          : [...prev.metodosPago, metodo],
      };
    });
  }

  const handleMapSelect = useCallback(({ lat, lng }) => {
    setForm((prev) => ({ ...prev, lat, lng }));
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);

    const costo = Number(form.costoConsulta);
    const lat = Number(form.lat);
    const lng = Number(form.lng);

    if (!form.nombre.trim() || !form.especialidad || !form.municipio) {
      setError('Nombre, especialidad y municipio son obligatorios.');
      return;
    }

    if (!form.telefono.trim() || !form.horario.trim()) {
      setError('Teléfono y horario son obligatorios.');
      return;
    }

    if (form.costoConsulta === '' || Number.isNaN(costo) || costo < 0) {
      setError('Ingresa un costo de consulta válido en MXN.');
      return;
    }

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      setError('Selecciona o ingresa coordenadas válidas en el mapa.');
      return;
    }

    const aseguradoras = form.aceptaSeguro
      ? form.aseguradorasTexto
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const payload = {
      nombre: form.nombre.trim(),
      especialidad: form.especialidad,
      ...(form.cedulaProfesional.trim()
        ? { cedulaProfesional: form.cedulaProfesional.trim() }
        : {}),
      direccion: {
        calle: form.calle.trim(),
        numero: form.numero.trim(),
        colonia: form.colonia.trim(),
        municipio: form.municipio,
      },
      ubicacion: {
        lat,
        lng,
      },
      telefono: form.telefono.trim(),
      horario: form.horario.trim(),
      datosComerciales: {
        costoConsulta: costo,
        metodosPago: form.metodosPago,
        aceptaSeguro: form.aceptaSeguro,
        aseguradoras,
      },
    };

    try {
      setEnviando(true);
      const json = await crearConsultorio(payload);
      const creado = json.data ?? json;
      const id = creado._id || creado.id;
      navigate(id ? `/consultorios/${id}` : '/consultorios');
    } catch (err) {
      setError(err.message || 'No se pudo registrar el consultorio.');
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
        <h2>Inicia sesión para registrar un consultorio</h2>
        <p className="muted" style={{ fontSize: '0.92rem' }}>
          Necesitas una cuenta activa para dar de alta consultorios en Directorio Médico Laguna.
        </p>
        <div className="hero-actions" style={{ marginTop: 8 }}>
          <Link to="/login" state={{ from: '/consultorios/nuevo' }} className="btn btn-primary">
            Iniciar sesión
          </Link>
          <Link to="/registro" className="btn btn-secondary">
            Crear cuenta
          </Link>
        </div>
      </section>
    );
  }

  if (!isAdmin && !isMedico) {
    return (
      <section className="state-box">
        <h2>Solo médicos verificados pueden registrar un consultorio</h2>
        <p className="muted" style={{ fontSize: '0.92rem', maxWidth: 520 }}>
          Tu cuenta tiene el rol de usuario. Si eres médico y deseas publicar tu consultorio en el
          directorio, solicita tu alta acreditando tu cédula profesional.
        </p>
        <div className="hero-actions" style={{ marginTop: 8 }}>
          <Link to="/solicitar-medico" className="btn btn-primary">
            Solicitar alta como médico
          </Link>
          <Link to="/consultorios" className="btn btn-secondary">
            Explorar consultorios
          </Link>
        </div>
      </section>
    );
  }

  if (isMedico && !consultorioVerificado) {
    return (
      <div className="state-box" role="status">
        <p>
          <strong>Verificando si ya tienes un consultorio registrado…</strong>
        </p>
      </div>
    );
  }

  if (isMedico && miConsultorio) {
    const miConsultorioId = miConsultorio._id || miConsultorio.id;
    return (
      <section className="state-box">
        <h2>Ya tienes un consultorio registrado</h2>
        <p className="muted" style={{ fontSize: '0.92rem', maxWidth: 540 }}>
          Como médico puedes mantener únicamente una ficha propia en el directorio:{' '}
          <strong>{miConsultorio.nombre}</strong>. Puedes editarla cuando lo necesites.
        </p>
        <div className="hero-actions" style={{ marginTop: 8 }}>
          <Link to={`/consultorios/${miConsultorioId}/editar`} className="btn btn-primary">
            Editar mi consultorio
          </Link>
          <Link to={`/consultorios/${miConsultorioId}`} className="btn btn-secondary">
            Ver mi ficha
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Registrar consultorio</h2>
          <p className="muted" style={{ fontSize: '0.92rem' }}>
            Completa los datos del médico o clínica y marca su ubicación exacta en el mapa.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="form-section">
          <h3>Datos generales</h3>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="nombre">Nombre del médico o clínica *</label>
              <input
                id="nombre"
                name="nombre"
                value={form.nombre}
                onChange={onChange}
                placeholder="Ej. Dra. Sofía Ramírez — Cardiología"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="especialidad">Especialidad *</label>
              <select
                id="especialidad"
                name="especialidad"
                value={form.especialidad}
                onChange={onChange}
              >
                {ESPECIALIDADES.map((esp) => (
                  <option key={esp} value={esp}>
                    {esp}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="cedulaProfesional">Cédula profesional (opcional)</label>
              <input
                id="cedulaProfesional"
                name="cedulaProfesional"
                value={form.cedulaProfesional}
                onChange={onChange}
                placeholder="Ej. 8745123"
              />
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="telefono">Teléfono *</label>
              <input
                id="telefono"
                name="telefono"
                value={form.telefono}
                onChange={onChange}
                placeholder="Ej. 8711234567"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="horario">Horario de atención *</label>
              <input
                id="horario"
                name="horario"
                value={form.horario}
                onChange={onChange}
                placeholder="Lun-Vie 09:00 - 18:00"
                required
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Dirección y ubicación</h3>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="calle">Calle</label>
              <input
                id="calle"
                name="calle"
                value={form.calle}
                onChange={onChange}
                placeholder="Ej. Blvd. Independencia"
              />
            </div>

            <div className="field">
              <label htmlFor="numero">Número</label>
              <input
                id="numero"
                name="numero"
                value={form.numero}
                onChange={onChange}
                placeholder="Ej. 1420"
              />
            </div>

            <div className="field">
              <label htmlFor="colonia">Colonia</label>
              <input
                id="colonia"
                name="colonia"
                value={form.colonia}
                onChange={onChange}
                placeholder="Ej. Navarro"
              />
            </div>

            <div className="field">
              <label htmlFor="municipio">Municipio *</label>
              <select
                id="municipio"
                name="municipio"
                value={form.municipio}
                onChange={onChange}
              >
                {MUNICIPIOS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="lat">Latitud *</label>
              <input
                id="lat"
                name="lat"
                type="number"
                step="any"
                value={form.lat}
                onChange={onChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="lng">Longitud *</label>
              <input
                id="lng"
                name="lng"
                type="number"
                step="any"
                value={form.lng}
                onChange={onChange}
                required
              />
            </div>
          </div>

          <MapaConsultorio
            lat={form.lat}
            lng={form.lng}
            interactive
            onSelect={handleMapSelect}
            height={300}
          />
        </div>

        <div className="form-section">
          <h3>Datos comerciales</h3>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="costoConsulta">Costo de consulta (MXN) *</label>
              <input
                id="costoConsulta"
                name="costoConsulta"
                type="number"
                min="0"
                step="50"
                value={form.costoConsulta}
                onChange={onChange}
                placeholder="Ej. 800"
                required
              />
            </div>

            <div className="field">
              <label>Métodos de pago</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                {METODOS_PAGO.map((metodo) => (
                  <label key={metodo} className="checkbox-inline" style={{ padding: '4px 0' }}>
                    <input
                      type="checkbox"
                      checked={form.metodosPago.includes(metodo)}
                      onChange={() => toggleMetodoPago(metodo)}
                    />
                    {metodo}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="checkbox-inline">
              <input
                type="checkbox"
                name="aceptaSeguro"
                checked={form.aceptaSeguro}
                onChange={onChange}
              />
              Acepta seguro de gastos médicos
            </label>
          </div>

          {form.aceptaSeguro && (
            <div className="field">
              <label htmlFor="aseguradorasTexto">
                Aseguradoras aceptadas (separadas por coma)
              </label>
              <input
                id="aseguradorasTexto"
                name="aseguradorasTexto"
                value={form.aseguradorasTexto}
                onChange={onChange}
                placeholder="Ej. GNP, AXA, MetLife"
              />
            </div>
          )}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? 'Guardando consultorio…' : 'Guardar consultorio'}
          </button>
          <Link to="/consultorios" className="btn btn-secondary">
            Cancelar
          </Link>
        </div>
      </form>
    </section>
  );
}
