import mongoose from 'mongoose';

const resenaSchema = new mongoose.Schema(
  {
    consultorio: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Consultorio',
      required: [true, 'El consultorio es obligatorio'],
    },
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'El usuario es obligatorio'],
    },
    calificacion: {
      type: Number,
      required: [true, 'La calificación es obligatoria'],
      min: [1, 'La calificación mínima es 1'],
      max: [5, 'La calificación máxima es 5'],
    },
    comentario: {
      type: String,
      required: [true, 'El comentario es obligatorio'],
      trim: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

resenaSchema.index({ consultorio: 1, createdAt: -1 });

export const Resena = mongoose.model('Resena', resenaSchema);
export default Resena;
