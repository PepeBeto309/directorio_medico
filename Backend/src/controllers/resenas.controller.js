import { Consultorio } from '../models/Consultorio.js';
import { Resena } from '../models/Resena.js';

export async function recalcularPromedioConsultorio(consultorioId) {
  const [stats] = await Resena.aggregate([
    { $match: { consultorio: consultorioId } },
    {
      $group: {
        _id: '$consultorio',
        promedio: { $avg: '$calificacion' },
      },
    },
  ]);

  const promedio = stats ? Math.round(stats.promedio * 10) / 10 : 0;

  await Consultorio.findByIdAndUpdate(consultorioId, {
    calificacionPromedio: promedio,
  });

  return promedio;
}

export async function listarResenasPorConsultorio(req, res, next) {
  try {
    const consultorio = await Consultorio.findById(req.params.id).select('_id');
    if (!consultorio) {
      return res.status(404).json({ error: 'Consultorio no encontrado' });
    }

    const resenas = await Resena.find({ consultorio: consultorio._id })
      .populate('usuario', 'nombre')
      .sort({ createdAt: -1 });

    return res.json({ data: resenas });
  } catch (err) {
    return next(err);
  }
}

export async function crearResena(req, res, next) {
  try {
    const consultorio = await Consultorio.findById(req.params.id).select('_id');
    if (!consultorio) {
      return res.status(404).json({ error: 'Consultorio no encontrado' });
    }

    const { calificacion, comentario } = req.body || {};
    if (calificacion === undefined || !comentario) {
      return res.status(400).json({
        error: 'Calificación (1 a 5) y comentario son obligatorios',
      });
    }

    const resena = await Resena.create({
      consultorio: consultorio._id,
      usuario: req.user.id,
      calificacion: Number(calificacion),
      comentario,
    });

    const calificacionPromedio = await recalcularPromedioConsultorio(consultorio._id);

    await resena.populate('usuario', 'nombre');

    return res.status(201).json({
      data: {
        resena,
        calificacionPromedio,
      },
    });
  } catch (err) {
    return next(err);
  }
}
