const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

async function request(path, options = {}) {
  const token = typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(json.error || json.message || `Error HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }

  return json;
}

export function checkHealth() {
  return request('/health');
}

export function getConsultorios({ municipio, especialidad, aceptaSeguro } = {}) {
  const params = new URLSearchParams();
  if (municipio) params.set('municipio', municipio);
  if (especialidad) params.set('especialidad', especialidad);
  if (aceptaSeguro) params.set('aceptaSeguro', 'true');

  const query = params.toString();
  return request(`/consultorios${query ? `?${query}` : ''}`);
}

export function getConsultorioById(id) {
  return request(`/consultorios/${encodeURIComponent(id)}`);
}

export function getMiConsultorio() {
  return request('/consultorios/mi-consultorio');
}

export function crearConsultorio(payload) {
  return request('/consultorios', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function actualizarConsultorio(id, payload) {
  return request(`/consultorios/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function eliminarConsultorio(id) {
  return request(`/consultorios/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// --- Autenticación ---

export function loginUsuario(credenciales) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credenciales),
  });
}

export function registrarUsuario(datos) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export function getPerfil() {
  return request('/auth/me');
}

// --- Citas ---

export function getMisCitas() {
  return request('/citas/mis-citas');
}

export function crearCita(payload) {
  return request('/citas', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function cambiarEstatusCita(id, estatus) {
  return request(`/citas/${encodeURIComponent(id)}/estatus`, {
    method: 'PATCH',
    body: JSON.stringify({ estatus }),
  });
}

// --- Reseñas ---

export function getResenas(consultorioId) {
  return request(`/consultorios/${encodeURIComponent(consultorioId)}/resenas`);
}

export function crearResena(consultorioId, payload) {
  return request(`/consultorios/${encodeURIComponent(consultorioId)}/resenas`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// --- Solicitudes de alta como médico ---

export function crearSolicitudMedico(payload) {
  return request('/solicitudes-medico', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getMiSolicitudMedico() {
  return request('/solicitudes-medico/mi-solicitud');
}

export function getSolicitudesMedico({ estatus } = {}) {
  const params = new URLSearchParams();
  if (estatus) params.set('estatus', estatus);
  const query = params.toString();
  return request(`/solicitudes-medico${query ? `?${query}` : ''}`);
}

export function resolverSolicitudMedico(id, payload) {
  const body = typeof payload === 'string' ? { estatus: payload } : payload;
  return request(`/solicitudes-medico/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}
