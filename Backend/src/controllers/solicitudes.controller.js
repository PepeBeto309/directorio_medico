import { SolicitudMedico, ESTATUS_SOLICITUD } from '../models/SolicitudMedico.js';
import { User } from '../models/User.js';

const RESOLUCIONES_VALIDAS = ['Aprobada', 'Rechazada'];

export async function crearSolicitudMedico(req, res, next) {
  try {
    const { cedulaProfesional, especialidad, notas } = req.body || {};

    if (!cedulaProfesional || !String(cedulaProfesional).trim()) {
      return res.status(400).json({
        error: 'La cédula profesional o identificación médica es obligatoria',
      });
    }

    const pendiente = await SolicitudMedico.exists({
      usuario: req.user.id,
      estatus: 'Pendiente',
    });

    if (pendiente) {
      return res.status(409).json({
        error: 'Ya tienes una solicitud de alta como médico pendiente de revisión',
      });
    }

    const solicitud = await SolicitudMedico.create({
      usuario: req.user.id,
      cedulaProfesional: String(cedulaProfesional).trim(),
      especialidad: especialidad ? String(especialidad).trim() : '',
      notas: notas ? String(notas).trim() : '',
      estatus: 'Pendiente',
    });

    await solicitud.populate('usuario', 'nombre email rol');

    return res.status(201).json({ data: solicitud });
  } catch (err) {
    return next(err);
  }
}

export async function obtenerMiSolicitud(req, res, next) {
  try {
    const solicitud = await SolicitudMedico.findOne({ usuario: req.user.id })
      .sort({ createdAt: -1 })
      .populate('revisadoPor', 'nombre');

    return res.json({ data: solicitud || null });
  } catch (err) {
    return next(err);
  }
}

export async function listarSolicitudes(req, res, next) {
  try {
    const { estatus } = req.query;
    const filtro = {};

    if (estatus && ESTATUS_SOLICITUD.includes(estatus)) {
      filtro.estatus = estatus;
    }

    const solicitudes = await SolicitudMedico.find(filtro)
      .populate('usuario', 'nombre email rol')
      .populate('revisadoPor', 'nombre email')
      .sort({ createdAt: -1 });

    return res.json({ data: solicitudes });
  } catch (err) {
    return next(err);
  }
}

export async function resolverSolicitud(req, res, next) {
  try {
    const { estatus, motivoRechazo } = req.body || {};

    if (!RESOLUCIONES_VALIDAS.includes(estatus)) {
      return res.status(400).json({
        error: `Estatus inválido. Valores permitidos: ${RESOLUCIONES_VALIDAS.join(', ')}`,
      });
    }

    const solicitud = await SolicitudMedico.findById(req.params.id);
    if (!solicitud) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }

    if (solicitud.estatus !== 'Pendiente') {
      return res.status(409).json({
        error: `Esta solicitud ya fue resuelta con estatus '${solicitud.estatus}'`,
      });
    }

    solicitud.estatus = estatus;
    solicitud.revisadoPor = req.user.id;
    solicitud.motivoRechazo =
      estatus === 'Rechazada' && motivoRechazo ? String(motivoRechazo).trim() : '';

    await solicitud.save();

    if (estatus === 'Aprobada') {
      await User.findByIdAndUpdate(solicitud.usuario, { rol: 'medico' });
    }

    await solicitud.populate([
      { path: 'usuario', select: 'nombre email rol' },
      { path: 'revisadoPor', select: 'nombre email' },
    ]);

    return res.json({ data: solicitud });
  } catch (err) {
    return next(err);
  }
}
