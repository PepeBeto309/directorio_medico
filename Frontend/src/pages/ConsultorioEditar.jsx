import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import MapaConsultorio from '../components/MapaConsultorio.jsx';
import {
  ESPECIALIDADES,
  LAGUNA_CENTER,
  METODOS_PAGO,
  MUNICIPIOS,
} from '../constants/catalogo.js';
import { useAuth } from '../context/AuthContext.jsx';
import { actualizarConsultorio, getConsultorioById } from '../services/api.js';

function mapearConsultorioAForm(c) {
  const dir = c?.direccion || {};
  const ubi = c?.ubicacion || {};
  const dc = c?.datosComerciales || {};
  const metodos = Array.isArray(dc.metodosPago) && dc.metodosPago.length > 0
    ? dc.metodosPago
    : ['Efectivo'];
  const aseguradoras = Array.isArray(dc.aseguradoras) ? dc.aseguradoras : [];

  return {
    nombre: c?.nombre || '',
    especialidad: c?.especialidad || ESPECIALIDADES[0],
    cedulaProfesional: c?.cedulaProfesional || '',
    calle: dir.calle || '',
    numero: dir.numero || '',
    colonia: dir.colonia || '',
    municipio: dir.municipio || MUNICIPIOS[0],
    lat: ubi.lat ?? LAGUNA_CENTER.lat,
    lng: ubi.lng ?? LAGUNA_CENTER.lng,
    telefono: c?.telefono || '',
    horario: c?.horario || '',
    costoConsulta: dc.costoConsulta != null ? String(dc.costoConsulta) : '',
    metodosPago: metodos,
    aceptaSeguro: Boolean(dc.aceptaSeguro),
    aseguradorasTexto: aseguradoras.join(', '),
  };
}

function obtenerPropietarioId(consultorio) {
  const owner = consultorio?.administradoPor;
  if (!owner) return null;
  if (typeof owner === 'object') return owner._id || owner.id || null;
  return owner;
}

export default function ConsultorioEditar() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isMedico, isAdmin, loading: authLoading } = useAuth();

  const [consultorio, setConsultorio] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [errorForm, setErrorForm] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const puedeAcceder = isAdmin || isMedico;

  useEffect(() => {
    if (authLoading || !isAuthenticated || !puedeAcceder) return;

    let cancel = false;

    async function cargar() {
      try {
        setLoading(true);
        setErrorCarga(null);
        const json = await getConsultorioById(id);
        const data = json?.data ?? json;
        if (!cancel) {
          setConsultorio(data);
          setForm(mapearConsultorioAForm(data));
        }
      } catch (e) {
        if (!cancel) {
          setErrorCarga(
            e.status === 404
              ? 'Consultorio no encontrado'
              : e.message || 'No se pudo cargar la información del consultorio.',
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
  }, [id, authLoading, isAuthenticated, puedeAcceder]);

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
    setForm((prev) => (prev ? { ...prev, lat, lng } : prev));
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    if (!form) return;
    setErrorForm(null);

    const costo = Number(form.costoConsulta);
    const lat = Number(form.lat);
    const lng = Number(form.lng);

    if (!form.nombre.trim() || !form.especialidad || !form.municipio) {
      setErrorForm('Nombre, especialidad y municipio son obligatorios.');
      return;
    }

    if (!form.calle.trim() || !form.numero.trim() || !form.colonia.trim()) {
      setErrorForm('Calle, número y colonia son obligatorios.');
      return;
    }

    if (!form.telefono.trim() || !form.horario.trim()) {
      setErrorForm('Teléfono y horario son obligatorios.');
      return;
    }

    if (form.costoConsulta === '' || Number.isNaN(costo) || costo < 0) {
      setErrorForm('Ingresa un costo de consulta válido en MXN.');
      return;
    }

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      setErrorForm('Selecciona o ingresa coordenadas válidas en el mapa.');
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
      cedulaProfesional: form.cedulaProfesional.trim(),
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
      await actualizarConsultorio(id, payload);
      navigate(`/consultorios/${id}`);
    } catch (err) {
      setErrorForm(err.message || 'No se pudieron guardar los cambios del consultorio.');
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
        <h2>Inicia sesión para editar un consultorio</h2>
        <p className="muted" style={{ fontSize: '0.92rem' }}>
          Necesitas una cuenta de médico propietario o administrador para editar esta ficha.
        </p>
        <div className="hero-actions" style={{ marginTop: 8 }}>
          <Link
            to="/login"
            state={{ from: `/consultorios/${id}/editar` }}
            className="btn btn-primary"
          >
            Iniciar sesión
          </Link>
        </div>
      </section>
    );
  }

  if (!puedeAcceder) {
    return (
      <section className="state-box state-error">
        <h2>Permisos insuficientes</h2>
        <p style={{ fontSize: '0.92rem' }}>
          Solo los médicos verificados (sobre su propia ficha) y los administradores pueden editar
          consultorios.
        </p>
        <div className="hero-actions" style={{ marginTop: 8 }}>
          <Link to="/solicitar-medico" className="btn btn-primary">
            Solicitar alta como médico
          </Link>
          <Link to={`/consultorios/${id}`} className="btn btn-secondary">
            Volver a la ficha
          </Link>
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <div className="state-box" role="status">
        <p>
          <strong>Cargando datos del consultorio…</strong>
        </p>
      </div>
    );
  }

  if (errorCarga) {
    return (
      <div className="state-box state-error" role="alert">
        <p>
          <strong>{errorCarga}</strong>
        </p>
        <Link to="/consultorios" className="btn btn-secondary">
          ← Volver al listado
        </Link>
      </div>
    );
  }

  if (!consultorio || !form) return null;

  const userId = user?._id || user?.id;
  const ownerId = obtenerPropietarioId(consultorio);
  const esPropietario = Boolean(userId && ownerId && String(ownerId) === String(userId));

  if (!isAdmin && !esPropietario) {
    return (
      <section className="state-box state-error">
        <h2>No tienes permiso para editar este consultorio</h2>
        <p style={{ fontSize: '0.92rem' }}>
          Como médico solo puedes modificar la ficha de tu propio consultorio.
        </p>
        <Link to={`/consultorios/${id}`} className="btn btn-secondary" style={{ marginTop: 6 }}>
          ← Volver al detalle
        </Link>
      </section>
    );
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Editar consultorio</h2>
          <p className="muted" style={{ fontSize: '0.92rem' }}>
            Actualiza los datos de <strong>{consultorio.nombre}</strong> o ajusta su ubicación en el
            mapa.
          </p>
        </div>
        <Link to={`/consultorios/${id}`} className="btn btn-secondary">
          ← Volver a la ficha
        </Link>
      </div>

      {errorForm && (
        <div className="alert-error" role="alert">
          {errorForm}
        </div>
      )}

      <form
        onSubmit={onSubmit}
        className="card"
        style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
      >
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
              <label htmlFor="calle">Calle *</label>
              <input
                id="calle"
                name="calle"
                value={form.calle}
                onChange={onChange}
                placeholder="Ej. Blvd. Independencia"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="numero">Número *</label>
              <input
                id="numero"
                name="numero"
                value={form.numero}
                onChange={onChange}
                placeholder="Ej. 1420"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="colonia">Colonia *</label>
              <input
                id="colonia"
                name="colonia"
                value={form.colonia}
                onChange={onChange}
                placeholder="Ej. Navarro"
                required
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
            {enviando ? 'Guardando cambios…' : 'Guardar cambios'}
          </button>
          <Link to={`/consultorios/${id}`} className="btn btn-secondary">
            Cancelar
          </Link>
        </div>
      </form>
    </section>
  );
}
