import { Consultorio } from '../models/Consultorio.js';
import { Resena } from '../models/Resena.js';
import { Cita } from '../models/Cita.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildConsultorioPayload(body = {}) {
  const allowed = [
    'nombre',
    'especialidad',
    'cedulaProfesional',
    'direccion',
    'ubicacion',
    'telefono',
    'horario',
    'datosComerciales',
  ];

  const payload = {};
  for (const field of allowed) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

export async function listarConsultorios(req, res, next) {
  try {
    const { municipio, especialidad, aceptaSeguro, q } = req.query;
    const filtro = {};

    if (municipio) {
      filtro['direccion.municipio'] = municipio;
    }

    if (especialidad) {
      filtro.especialidad = especialidad;
    }

    if (aceptaSeguro === 'true' || aceptaSeguro === 'false') {
      filtro['datosComerciales.aceptaSeguro'] = aceptaSeguro === 'true';
    }

    if (q && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), 'i');
      filtro.$or = [{ nombre: regex }, { 'direccion.colonia': regex }];
    }

    const consultorios = await Consultorio.find(filtro).sort({ createdAt: -1 });
    return res.json({ data: consultorios });
  } catch (err) {
    return next(err);
  }
}

export async function obtenerMiConsultorio(req, res, next) {
  try {
    const consultorio = await Consultorio.findOne({ administradoPor: req.user.id });
    return res.json({ data: consultorio || null });
  } catch (err) {
    return next(err);
  }
}

export async function obtenerConsultorioPorId(req, res, next) {
  try {
    const consultorio = await Consultorio.findById(req.params.id);

    if (!consultorio) {
      return res.status(404).json({ error: 'Consultorio no encontrado' });
    }

    const resenas = await Resena.find({ consultorio: consultorio._id })
      .populate('usuario', 'nombre')
      .sort({ createdAt: -1 });

    return res.json({
      data: {
        ...consultorio.toObject(),
        resenas,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function crearConsultorio(req, res, next) {
  try {
    if (req.user?.rol === 'medico') {
      const yaTieneConsultorio = await Consultorio.exists({ administradoPor: req.user.id });
      if (yaTieneConsultorio) {
        return res.status(409).json({
          error: 'Un médico solo puede registrar un consultorio propio',
        });
      }
    }

    const payload = buildConsultorioPayload(req.body);
    if (req.user?.id) {
      payload.administradoPor = req.user.id;
    }

    const consultorio = await Consultorio.create(payload);
    return res.status(201).json({ data: consultorio });
  } catch (err) {
    return next(err);
  }
}

export async function actualizarConsultorio(req, res, next) {
  try {
    const consultorio = await Consultorio.findById(req.params.id);

    if (!consultorio) {
      return res.status(404).json({ error: 'Consultorio no encontrado' });
    }

    const esAdmin = req.user?.rol === 'admin';
    const esPropietario =
      consultorio.administradoPor &&
      consultorio.administradoPor.toString() === req.user?.id;

    if (!esAdmin && !esPropietario) {
      return res.status(403).json({
        error: 'No tienes permiso para editar este consultorio',
      });
    }

    const payload = buildConsultorioPayload(req.body);
    Object.assign(consultorio, payload);
    await consultorio.save();

    return res.json({ data: consultorio });
  } catch (err) {
    return next(err);
  }
}

export async function eliminarConsultorio(req, res, next) {
  try {
    const eliminado = await Consultorio.findByIdAndDelete(req.params.id);

    if (!eliminado) {
      return res.status(404).json({ error: 'Consultorio no encontrado' });
    }

    await Promise.all([
      Resena.deleteMany({ consultorio: eliminado._id }),
      Cita.deleteMany({ consultorio: eliminado._id }),
    ]);

    return res.json({
      data: {
        id: eliminado._id,
        message: 'Consultorio eliminado correctamente',
      },
    });
  } catch (err) {
    return next(err);
  }
}
