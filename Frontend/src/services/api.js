const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(json.error || `Error HTTP ${res.status}`);
  }
  return json;
}

export function getNegocios({ municipio } = {}) {
  const q = municipio ? `?municipio=${encodeURIComponent(municipio)}` : '';
  return request(`/negocios${q}`);
}

export function getNegocioById(id) {
  return request(`/negocios/${id}`);
}

export function crearNegocio(payload) {
  return request('/negocios', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// Opcional si alcanza el tiempo:
export function actualizarNegocio(id, payload) {
  return request(`/negocios/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function eliminarNegocio(id) {
  return request(`/negocios/${id}`, { method: 'DELETE' });
}
