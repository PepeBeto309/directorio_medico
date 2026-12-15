export const ESPECIALIDADES = [
  'Medicina General',
  'Cardiología',
  'Pediatría',
  'Ginecología',
  'Dermatología',
  'Odontología',
  'Traumatología',
  'Oftalmología',
];

export const MUNICIPIOS = [
  'Torreón',
  'Gómez Palacio',
  'Lerdo',
  'Matamoros',
  'Francisco I. Madero',
];

export const METODOS_PAGO = ['Efectivo', 'Tarjeta', 'Transferencia'];

export const LAGUNA_CENTER = {
  lat: 25.5428,
  lng: -103.4068,
};

export function formatearMoneda(monto) {
  if (typeof monto !== 'number' || Number.isNaN(monto)) return 'No especificado';
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(monto);
}

export function formatearDireccion(direccion) {
  if (!direccion) return 'Dirección no especificada';
  if (typeof direccion === 'string') return direccion;

  const partes = [
    [direccion.calle, direccion.numero].filter(Boolean).join(' '),
    direccion.colonia ? `Col. ${direccion.colonia}` : '',
    direccion.municipio,
  ].filter(Boolean);

  return partes.length > 0 ? partes.join(', ') : 'Dirección no especificada';
}
