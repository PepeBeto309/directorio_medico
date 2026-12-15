import mongoose from 'mongoose';

export const ESTATUS_CITA = ['Pendiente', 'Confirmada', 'Cancelada'];

const citaSchema = new mongoose.Schema(
  {
    consultorio: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Consultorio',
      required: [true, 'El consultorio es obligatorio'],
    },
    paciente: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'El paciente es obligatorio'],
    },
    fecha: {
      type: Date,
      required: [true, 'La fecha de la cita es obligatoria'],
    },
    hora: {
      type: String,
      required: [true, 'La hora de la cita es obligatoria'],
      trim: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Formato de hora inválido (usa HH:MM, ej. 10:30)'],
    },
    motivo: {
      type: String,
      required: [true, 'El motivo de la consulta es obligatorio'],
      trim: true,
    },
    estatus: {
      type: String,
      enum: {
        values: ESTATUS_CITA,
        message: 'Estatus de cita no válido: {VALUE}',
      },
      default: 'Pendiente',
    },
  },
  {
    timestamps: true,
  }
);

citaSchema.index({ paciente: 1, fecha: 1 });
citaSchema.index({ consultorio: 1, fecha: 1 });

export const Cita = mongoose.model('Cita', citaSchema);
export default Cita;
