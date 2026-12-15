import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ConsultorioCard from '../components/ConsultorioCard.jsx';
import { ESPECIALIDADES, MUNICIPIOS } from '../constants/catalogo.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getConsultorios, getMiConsultorio } from '../services/api.js';

export default function ConsultoriosLista() {
  const { isAuthenticated, isMedico, isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [municipio, setMunicipio] = useState(searchParams.get('municipio') || '');
  const [especialidad, setEspecialidad] = useState(searchParams.get('especialidad') || '');
  const [aceptaSeguro, setAceptaSeguro] = useState(searchParams.get('aceptaSeguro') === 'true');

  const [consultorios, setConsultorios] = useState([]);
  const [miConsultorio, setMiConsultorio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !isMedico) return;

    let cancel = false;

    async function cargarMiConsultorio() {
      try {
        const json = await getMiConsultorio();
        if (!cancel) {
          setMiConsultorio(json?.data ?? null);
        }
      } catch {
        if (!cancel) {
          setMiConsultorio(null);
        }
      }
    }

    cargarMiConsultorio();
    return () => {
      cancel = true;
    };
  }, [isAuthenticated, isMedico]);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (municipio) nextParams.set('municipio', municipio);
    if (especialidad) nextParams.set('especialidad', especialidad);
    if (aceptaSeguro) nextParams.set('aceptaSeguro', 'true');
    setSearchParams(nextParams, { replace: true });
  }, [municipio, especialidad, aceptaSeguro, setSearchParams]);

  useEffect(() => {
    let cancel = false;

    async function cargar() {
      try {
        setLoading(true);
        setError(null);

        const json = await getConsultorios({
          municipio: municipio || undefined,
          especialidad: especialidad || undefined,
          aceptaSeguro: aceptaSeguro || undefined,
        });

        const lista = json.data ?? json;
        if (!cancel) {
          setConsultorios(Array.isArray(lista) ? lista : []);
        }
      } catch (e) {
        if (!cancel) {
          setError(e.message || 'No se pudo cargar el listado de consultorios');
          setConsultorios([]);
        }
      } finally {
        if (!cancel) setLoading(false);
      }
    }

    cargar();
    return () => {
      cancel = true;
    };
  }, [municipio, especialidad, aceptaSeguro, reloadKey]);

  const hayFiltros = Boolean(municipio || especialidad || aceptaSeguro);
  const miConsultorioActivo = isMedico ? miConsultorio : null;
  const miConsultorioId = miConsultorioActivo?._id || miConsultorioActivo?.id;
  const puedeCrear = isAdmin || (isMedico && !miConsultorioActivo);

  function limpiarFiltros() {
    setMunicipio('');
    setEspecialidad('');
    setAceptaSeguro(false);
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Consultorios médicos</h2>
          <p className="muted" style={{ fontSize: '0.92rem' }}>
            Filtra por especialidad, municipio o cobertura de seguro médico.
          </p>
        </div>
        {isAdmin && (
          <Link to="/consultorios/nuevo" className="btn btn-primary">
            + Registrar consultorio
          </Link>
        )}
        {isMedico && miConsultorioId && (
          <Link to={`/consultorios/${miConsultorioId}/editar`} className="btn btn-primary">
            Editar mi consultorio
          </Link>
        )}
        {isMedico && !miConsultorioId && (
          <Link to="/consultorios/nuevo" className="btn btn-primary">
            + Registrar mi consultorio
          </Link>
        )}
        {isAuthenticated && !isAdmin && !isMedico && (
          <Link to="/solicitar-medico" className="btn btn-secondary">
            ¿Eres médico? Solicitar alta
          </Link>
        )}
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <div className="field">
            <label htmlFor="filtro-especialidad">Especialidad</label>
            <select
              id="filtro-especialidad"
              value={especialidad}
              onChange={(e) => setEspecialidad(e.target.value)}
            >
              <option value="">Todas las especialidades</option>
              {ESPECIALIDADES.map((esp) => (
                <option key={esp} value={esp}>
                  {esp}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filtro-municipio">Municipio</label>
            <select
              id="filtro-municipio"
              value={municipio}
              onChange={(e) => setMunicipio(e.target.value)}
            >
              <option value="">Todos los municipios</option>
              {MUNICIPIOS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="checkbox-inline">
              <input
                type="checkbox"
                checked={aceptaSeguro}
                onChange={(e) => setAceptaSeguro(e.target.checked)}
              />
              Solo con seguro médico
            </label>
          </div>

          {hayFiltros && (
            <div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={limpiarFiltros}
                style={{ width: '100%' }}
              >
                Limpiar filtros
              </button>
            </div>
          )}
        </div>
      </div>

      {loading && (
        <div className="state-box" role="status">
          <p>
            <strong>Cargando consultorios…</strong>
          </p>
          <p className="muted" style={{ fontSize: '0.9rem' }}>
            Consultando especialistas disponibles en la Comarca Lagunera.
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="state-box state-error" role="alert">
          <p>
            <strong>Error al cargar consultorios:</strong> {error}
          </p>
          <p style={{ fontSize: '0.9rem' }}>
            Verifica que el servidor backend esté corriendo en el puerto 3000.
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

      {!loading && !error && consultorios.length === 0 && (
        <div className="state-box">
          <h3>No se encontraron consultorios</h3>
          <p className="muted" style={{ fontSize: '0.92rem' }}>
            {hayFiltros
              ? 'No hay resultados que coincidan con los filtros seleccionados.'
              : 'Todavía no hay consultorios registrados en el directorio.'}
          </p>
          <div className="hero-actions" style={{ marginTop: 6 }}>
            {hayFiltros && (
              <button type="button" className="btn btn-secondary" onClick={limpiarFiltros}>
                Ver todos
              </button>
            )}
            {puedeCrear && (
              <Link to="/consultorios/nuevo" className="btn btn-primary">
                Registrar el primero
              </Link>
            )}
          </div>
        </div>
      )}

      {!loading && !error && consultorios.length > 0 && (
        <>
          <p className="muted" style={{ marginBottom: 12, fontSize: '0.9rem' }}>
            Mostrando {consultorios.length}{' '}
            {consultorios.length === 1 ? 'consultorio' : 'consultorios'}
          </p>
          <div className="cards-grid">
            {consultorios.map((c) => {
              const id = c._id || c.id;
              return (
                <Link key={id} to={`/consultorios/${id}`} className="card-link">
                  <ConsultorioCard consultorio={c} />
                </Link>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
