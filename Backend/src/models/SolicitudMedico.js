import mongoose from 'mongoose';

export const ESTATUS_SOLICITUD = ['Pendiente', 'Aprobada', 'Rechazada'];

const solicitudMedicoSchema = new mongoose.Schema(
  {
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'El usuario solicitante es obligatorio'],
    },
    cedulaProfesional: {
      type: String,
      required: [true, 'La cédula profesional o identificación médica es obligatoria'],
      trim: true,
    },
    especialidad: {
      type: String,
      trim: true,
      default: '',
    },
    notas: {
      type: String,
      trim: true,
      default: '',
    },
    estatus: {
      type: String,
      enum: {
        values: ESTATUS_SOLICITUD,
        message: 'Estatus de solicitud no válido: {VALUE}',
      },
      default: 'Pendiente',
    },
    revisadoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    motivoRechazo: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

solicitudMedicoSchema.index({ usuario: 1, estatus: 1 });
solicitudMedicoSchema.index({ estatus: 1, createdAt: -1 });

export const SolicitudMedico = mongoose.model('SolicitudMedico', solicitudMedicoSchema);
export default SolicitudMedico;
