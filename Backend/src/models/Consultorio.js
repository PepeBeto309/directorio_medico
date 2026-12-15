import mongoose from 'mongoose';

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

export const MUNICIPIOS_LAGUNA = [
  'Torreón',
  'Gómez Palacio',
  'Lerdo',
  'Matamoros',
  'Francisco I. Madero',
];

export const METODOS_PAGO = ['Efectivo', 'Tarjeta', 'Transferencia'];

const consultorioSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre del médico o clínica es obligatorio'],
      trim: true,
    },
    especialidad: {
      type: String,
      required: [true, 'La especialidad es obligatoria'],
      enum: {
        values: ESPECIALIDADES,
        message: 'Especialidad no válida: {VALUE}',
      },
    },
    cedulaProfesional: {
      type: String,
      trim: true,
      default: '',
    },
    direccion: {
      calle: {
        type: String,
        required: [true, 'La calle es obligatoria'],
        trim: true,
      },
      numero: {
        type: String,
        required: [true, 'El número es obligatorio'],
        trim: true,
      },
      colonia: {
        type: String,
        required: [true, 'La colonia es obligatoria'],
        trim: true,
      },
      municipio: {
        type: String,
        required: [true, 'El municipio es obligatorio'],
        enum: {
          values: MUNICIPIOS_LAGUNA,
          message: 'Municipio no válido: {VALUE}',
        },
      },
    },
    ubicacion: {
      lat: {
        type: Number,
        required: [true, 'La latitud es obligatoria'],
        min: [-90, 'Latitud fuera de rango'],
        max: [90, 'Latitud fuera de rango'],
      },
      lng: {
        type: Number,
        required: [true, 'La longitud es obligatoria'],
        min: [-180, 'Longitud fuera de rango'],
        max: [180, 'Longitud fuera de rango'],
      },
    },
    telefono: {
      type: String,
      required: [true, 'El teléfono es obligatorio'],
      trim: true,
    },
    horario: {
      type: String,
      required: [true, 'El horario es obligatorio'],
      trim: true,
    },
    datosComerciales: {
      costoConsulta: {
        type: Number,
        required: [true, 'El costo de consulta es obligatorio'],
        min: [0, 'El costo de consulta no puede ser negativo'],
      },
      metodosPago: {
        type: [String],
        enum: {
          values: METODOS_PAGO,
          message: 'Método de pago no válido: {VALUE}',
        },
        default: ['Efectivo'],
      },
      aceptaSeguro: {
        type: Boolean,
        default: false,
      },
      aseguradoras: {
        type: [String],
        default: [],
      },
    },
    calificacionPromedio: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    administradoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

consultorioSchema.index({ 'direccion.municipio': 1 });
consultorioSchema.index({ especialidad: 1 });
consultorioSchema.index({ 'datosComerciales.aceptaSeguro': 1 });

export const Consultorio = mongoose.model('Consultorio', consultorioSchema);
export default Consultorio;
