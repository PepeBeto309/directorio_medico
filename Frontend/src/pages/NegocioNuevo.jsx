import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { crearNegocio } from '../services/api.js';

const MUNICIPIOS = ['Torreón', 'Gómez Palacio', 'Lerdo', 'Matamoros'];

const inicial = {
  nombre: '',
  giro: '',
  municipio: 'Torreón',
  telefono: '',
  descripcion: '',
};

export default function NegocioNuevo() {
  const navigate = useNavigate();
  const [form, setForm] = useState(inicial);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!form.nombre.trim() || !form.municipio) {
      setError('nombre y municipio son obligatorios');
      return;
    }

    try {
      setEnviando(true);
      const json = await crearNegocio({
        nombre: form.nombre.trim(),
        giro: form.giro.trim() || 'General',
        municipio: form.municipio,
        telefono: form.telefono.trim(),
        descripcion: form.descripcion.trim(),
      });
      const creado = json.data ?? json;
      const id = creado._id || creado.id;
      // Opción A: ir al detalle
      navigate(`/negocios/${id}`);
      // Opción B: navigate('/negocios');
    } catch (err) {
      setError(err.message || 'No se pudo crear');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section>
      <h2>Alta de negocio</h2>

      {error && (
        <p style={{ color: '#b91c1c' }}>{error}</p>
      )}

      <form onSubmit={onSubmit}>
        <p>
          <label>
            Nombre *{' '}
            <input
              name="nombre"
              value={form.nombre}
              onChange={onChange}
              placeholder="Tacos El Norte"
              required
            />
          </label>
        </p>

        <p>
          <label>
            Giro{' '}
            <input
              name="giro"
              value={form.giro}
              onChange={onChange}
              placeholder="Alimentos"
            />
          </label>
        </p>

        <p>
          <label>
            Municipio *{' '}
            <select
              name="municipio"
              value={form.municipio}
              onChange={onChange}
            >
              {MUNICIPIOS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </label>
        </p>

        <p>
          <label>
            Teléfono{' '}
            <input
              name="telefono"
              value={form.telefono}
              onChange={onChange}
              placeholder="8711234567"
            />
          </label>
        </p>

        <p>
          <label>
            Descripción{' '}
            <textarea
              name="descripcion"
              value={form.descripcion}
              onChange={onChange}
              rows={3}
            />
          </label>
        </p>

        <button type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar'}
        </button>
        {' '}
        <Link to="/negocios">Cancelar</Link>
      </form>
    </section>
  );
}
