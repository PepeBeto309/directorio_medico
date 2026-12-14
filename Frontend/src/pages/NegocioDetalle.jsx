import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getNegocioById, getNegocios } from '../services/api.js';

const API = 'http://localhost:3000/api';

export default function NegocioDetalle() {
  const { id } = useParams();
  const [negocio, setNegocio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(async () => {
  const json = await getNegocioById(id);
  setNegocio(json.data ?? json);
    let cancel = false;

    async function cargar() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`${API}/negocios/${id}`);
        if (res.status === 404) throw new Error('Negocio no encontrado');
        if (!res.ok) throw new Error('No se pudo cargar el detalle');
        const json = await res.json();
        if (!cancel) setNegocio(json.data ?? json);
      } catch (e) {
        if (!cancel) setError(e.message);
      } finally {
        if (!cancel) setLoading(false);
      }
    }

    cargar();
    return () => { cancel = true; };
  }, [id]);

  if (loading) return <p>Cargando detalle…</p>;
  if (error) {
    return (
      <p style={{ color: '#b91c1c' }}>
        {error}. <Link to="/negocios">Volver al listado</Link>
      </p>
    );
  }
  if (!negocio) return null;

  return (
    <article>
      <h2>{negocio.nombre}</h2>
      <p>{negocio.giro} · {negocio.municipio}</p>
      {negocio.telefono && <p>Tel: {negocio.telefono}</p>}
      {negocio.descripcion && <p>{negocio.descripcion}</p>}
      <p><Link to="/negocios">← Volver</Link></p>
    </article>
  );
}
