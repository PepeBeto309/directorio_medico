import { useEffect, useState } from 'react';
import Header from '../components/Header.jsx';
import NegocioCard from '../components/NegocioCard.jsx';
import { Link } from 'react-router-dom';
import { getNegocios } from '../services/api.js';

const API = 'http://localhost:3000/api';

export default function App() {
  const [negocios, setNegocios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [municipio, setMunicipio] = useState(''); // '' = todos

  useEffect(async () => {
    const json = await getNegocios({ municipios: municipio || undefined });
    setNegocios(json.data ?? json);
    let cancel = false;

    async function cargar() {
      try {
        setLoading(true);
        setError(null);

        const url = municipio
          ? `${API}/negocios?municipio=${encodeURIComponent(municipio)}`
          : `${API}/negocios`;

        const res = await fetch(url);
        if (!res.ok) throw new Error('No se pudo cargar la lista');

        const json = await res.json();
        const lista = json.data ?? json;

        if (!cancel) setNegocios(Array.isArray(lista) ? lista : []);
      } catch (e) {
        if (!cancel) {
          setError(e.message || 'Error de red');
          setNegocios([]);
        }
      } finally {
        if (!cancel) setLoading(false);
      }
    }

    cargar();
    return () => { cancel = true; };
  }, [municipio]); // al cambiar el select, vuelve a pedir

  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: 16 }}>
      <Header />

      <label style={{ display: 'block', marginBottom: 16 }}>
        Filtrar por municipio:{' '}
        <select
          value={municipio}
          onChange={(e) => setMunicipio(e.target.value)}
        >
          <option value="">Todos</option>
          <option value="Torreón">Torreón</option>
          <option value="Gómez Palacio">Gómez Palacio</option>
          <option value="Lerdo">Lerdo</option>
          <option value="Matamoros">Matamoros</option>
        </select>
      </label>

      {loading && <p>Cargando negocios…</p>}

      {error && (
        <p style={{ color: '#b91c1c' }}>
          Error: {error}. ¿Está el backend en el puerto 3000?
        </p>
      )}

      {!loading && !error && negocios.length === 0 && (
        <p>No hay negocios para mostrar.</p>
      )}

      {!loading && !error && negocios.map((n) => (
        <Link
          key={n._id || n.id}
          to={`/negocios/${n._id || n.id}`}
          style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
        >
          <NegocioCard negocio={n} />
        </Link>
      ))}
    </main>
  );
}
