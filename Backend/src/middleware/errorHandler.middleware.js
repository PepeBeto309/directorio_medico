export function errorHandler(err, _req, res, _next) {
  if (err.name === 'CastError') {
    return res.status(400).json({
      error: `Identificador inválido para el campo '${err.path}'`,
    });
  }

  if (err.name === 'ValidationError') {
    const detalles = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      error: detalles.join('. '),
    });
  }

  if (err.code === 11000) {
    const campo = Object.keys(err.keyValue || {})[0] || 'registro';
    return res.status(409).json({
      error: `Ya existe un registro con ese valor en '${campo}'`,
    });
  }

  const status = err.status || 500;
  const message =
    status === 500 && process.env.NODE_ENV === 'production'
      ? 'Error interno del servidor'
      : err.message || 'Error interno del servidor';

  return res.status(status).json({ error: message });
}
