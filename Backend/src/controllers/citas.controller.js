import { Cita } from '../models/Cita.js';
import { Consultorio } from '../models/Consultorio.js';

const ESTATUS_PERMITIDOS_CAMBIO = ['Confirmada', 'Cancelada'];

export async function listarMisCitas(req, res, next) {
  try {
    const filtro = req.user.rol === 'admin' ? {} : { paciente: req.user.id };

    const citas = await Cita.find(filtro)
      .populate('consultorio', 'nombre especialidad direccion telefono datosComerciales.costoConsulta')
      .populate('paciente', 'nombre email')
      .sort({ fecha: 1, hora: 1 });

    return res.json({ data: citas });
  } catch (err) {
    return next(err);
  }
}

export async function crearCita(req, res, next) {
  try {
    const { consultorio, fecha, hora, motivo } = req.body || {};

    if (!consultorio || !fecha || !hora || !motivo) {
      return res.status(400).json({
        error: 'Consultorio, fecha, hora y motivo son obligatorios',
      });
    }

    const consultorioExiste = await Consultorio.findById(consultorio);
    if (!consultorioExiste) {
      return res.status(404).json({ error: 'Consultorio no encontrado' });
    }

    const cita = await Cita.create({
      consultorio,
      paciente: req.user.id,
      fecha,
      hora,
      motivo,
      estatus: 'Pendiente',
    });

    await cita.populate([
      { path: 'consultorio', select: 'nombre especialidad direccion telefono datosComerciales.costoConsulta' },
      { path: 'paciente', select: 'nombre email' },
    ]);

    return res.status(201).json({ data: cita });
  } catch (err) {
    return next(err);
  }
}

export async function cambiarEstatusCita(req, res, next) {
  try {
    const { estatus } = req.body || {};

    if (!ESTATUS_PERMITIDOS_CAMBIO.includes(estatus)) {
      return res.status(400).json({
        error: `Estatus inválido. Valores permitidos: ${ESTATUS_PERMITIDOS_CAMBIO.join(', ')}`,
      });
    }

    const cita = await Cita.findById(req.params.id);
    if (!cita) {
      return res.status(404).json({ error: 'Cita no encontrada' });
    }

    const esAdmin = req.user.rol === 'admin';
    const esPropietario = cita.paciente.toString() === req.user.id;

    if (!esAdmin) {
      if (!esPropietario) {
        return res.status(403).json({
          error: 'No tienes permiso para modificar esta cita',
        });
      }

      if (estatus !== 'Cancelada') {
        return res.status(403).json({
          error: 'Solo un administrador puede confirmar citas',
        });
      }
    }

    cita.estatus = estatus;
    await cita.save();

    await cita.populate([
      { path: 'consultorio', select: 'nombre especialidad direccion telefono datosComerciales.costoConsulta' },
      { path: 'paciente', select: 'nombre email' },
    ]);

    return res.json({ data: cita });
  } catch (err) {
    return next(err);
  }
}
