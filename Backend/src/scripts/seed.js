import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Consultorio } from '../models/Consultorio.js';
import { Cita } from '../models/Cita.js';
import { Resena } from '../models/Resena.js';
import { SolicitudMedico } from '../models/SolicitudMedico.js';
import { recalcularPromedioConsultorio } from '../controllers/resenas.controller.js';

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@laguna.mx';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'AdminLaguna2026!';
const MEDICO_EMAIL = process.env.SEED_MEDICO_EMAIL || 'medico@laguna.mx';
const MEDICO_PASSWORD = process.env.SEED_MEDICO_PASSWORD || 'MedicoLaguna2026!';
const USER_EMAIL = process.env.SEED_USER_EMAIL || 'paciente@laguna.mx';
const USER_PASSWORD = process.env.SEED_USER_PASSWORD || 'PacienteLaguna2026!';
const SOLICITANTE_EMAIL = process.env.SEED_SOLICITANTE_EMAIL || 'solicitante@laguna.mx';

const CONSULTORIOS_DATA = [
  {
    nombre: 'Dr. Carlos Mendoza — Cardiología Integral',
    especialidad: 'Cardiología',
    cedulaProfesional: '8492011',
    direccion: {
      calle: 'Blvd. Independencia',
      numero: '1450',
      colonia: 'Navarro',
      municipio: 'Torreón',
    },
    ubicacion: { lat: 25.5512, lng: -103.4386 },
    telefono: '8717123456',
    horario: 'Lun-Vie 09:00 - 18:00, Sáb 09:00 - 13:00',
    datosComerciales: {
      costoConsulta: 950,
      metodosPago: ['Efectivo', 'Tarjeta', 'Transferencia'],
      aceptaSeguro: true,
      aseguradoras: ['GNP', 'AXA', 'MetLife'],
    },
  },
  {
    nombre: 'Dra. Mariana Villarreal — Pediatría Laguna',
    especialidad: 'Pediatría',
    cedulaProfesional: '9123405',
    direccion: {
      calle: 'Av. Juárez',
      numero: '1120',
      colonia: 'Centro',
      municipio: 'Torreón',
    },
    ubicacion: { lat: 25.5396, lng: -103.4552 },
    telefono: '8717234567',
    horario: 'Lun-Vie 09:30 - 18:30, Sáb 10:00 - 14:00',
    datosComerciales: {
      costoConsulta: 750,
      metodosPago: ['Efectivo', 'Tarjeta'],
      aceptaSeguro: true,
      aseguradoras: ['GNP', 'Seguros Monterrey'],
    },
  },
  {
    nombre: 'Clínica Familiar San Isidro',
    especialidad: 'Medicina General',
    cedulaProfesional: '7031982',
    direccion: {
      calle: 'Calz. Abastos',
      numero: '340',
      colonia: 'San Isidro',
      municipio: 'Torreón',
    },
    ubicacion: { lat: 25.5588, lng: -103.4214 },
    telefono: '8717345678',
    horario: 'Lun-Dom 08:00 - 20:00',
    datosComerciales: {
      costoConsulta: 400,
      metodosPago: ['Efectivo', 'Transferencia'],
      aceptaSeguro: false,
      aseguradoras: [],
    },
  },
  {
    nombre: 'Dra. Elena Ruiz — Dermatología Clínica',
    especialidad: 'Dermatología',
    cedulaProfesional: '8845120',
    direccion: {
      calle: 'Av. Morelos',
      numero: '815',
      colonia: 'Centro',
      municipio: 'Gómez Palacio',
    },
    ubicacion: { lat: 25.5614, lng: -103.4981 },
    telefono: '8717142233',
    horario: 'Lun-Vie 10:00 - 18:00, Sáb 10:00 - 14:00',
    datosComerciales: {
      costoConsulta: 850,
      metodosPago: ['Efectivo', 'Tarjeta', 'Transferencia'],
      aceptaSeguro: true,
      aseguradoras: ['AXA', 'Mapfre'],
    },
  },
  {
    nombre: 'Dr. Alejandro Soto — Ginecología y Obstetricia',
    especialidad: 'Ginecología',
    cedulaProfesional: '7954321',
    direccion: {
      calle: 'Blvd. Miguel Alemán',
      numero: '520',
      colonia: 'Las Rosas',
      municipio: 'Gómez Palacio',
    },
    ubicacion: { lat: 25.5692, lng: -103.4895 },
    telefono: '8717158899',
    horario: 'Lun-Vie 09:00 - 17:00',
    datosComerciales: {
      costoConsulta: 900,
      metodosPago: ['Efectivo', 'Tarjeta'],
      aceptaSeguro: true,
      aseguradoras: ['GNP', 'AXA', 'MetLife'],
    },
  },
  {
    nombre: 'Centro Odontológico Jardín Lerdo',
    especialidad: 'Odontología',
    cedulaProfesional: '9341200',
    direccion: {
      calle: 'Av. Francisco Sarabia',
      numero: '245',
      colonia: 'Centro',
      municipio: 'Lerdo',
    },
    ubicacion: { lat: 25.5374, lng: -103.5248 },
    telefono: '8717251122',
    horario: 'Lun-Sáb 09:00 - 19:00',
    datosComerciales: {
      costoConsulta: 500,
      metodosPago: ['Efectivo', 'Tarjeta', 'Transferencia'],
      aceptaSeguro: false,
      aseguradoras: [],
    },
  },
  {
    nombre: 'Dr. Roberto Garza — Traumatología y Ortopedia',
    especialidad: 'Traumatología',
    cedulaProfesional: '8110923',
    direccion: {
      calle: 'Calz. Colón',
      numero: '410',
      colonia: 'Centro',
      municipio: 'Torreón',
    },
    ubicacion: { lat: 25.5419, lng: -103.4508 },
    telefono: '8717163344',
    horario: 'Lun-Vie 10:00 - 18:00',
    datosComerciales: {
      costoConsulta: 1000,
      metodosPago: ['Efectivo', 'Tarjeta', 'Transferencia'],
      aceptaSeguro: true,
      aseguradoras: ['GNP', 'MetLife', 'Bupa'],
    },
  },
  {
    nombre: 'Instituto de Visión Matamoros',
    especialidad: 'Oftalmología',
    cedulaProfesional: '8620419',
    direccion: {
      calle: 'Av. Hidalgo',
      numero: '180',
      colonia: 'Centro',
      municipio: 'Matamoros',
    },
    ubicacion: { lat: 25.5271, lng: -103.2294 },
    telefono: '8717624455',
    horario: 'Lun-Vie 09:00 - 16:00, Sáb 09:00 - 13:00',
    datosComerciales: {
      costoConsulta: 700,
      metodosPago: ['Efectivo', 'Tarjeta'],
      aceptaSeguro: true,
      aseguradoras: ['AXA'],
    },
  },
];

async function runSeed() {
  await connectDB();
  console.log('Conectado a MongoDB para ejecutar seed...');

  await Promise.all([
    Cita.deleteMany({}),
    Resena.deleteMany({}),
    SolicitudMedico.deleteMany({}),
    Consultorio.deleteMany({}),
    User.deleteMany({}),
  ]);

  const [admin, medico, paciente, solicitante] = await User.create([
    {
      nombre: 'Administrador Laguna',
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      rol: 'admin',
    },
    {
      nombre: 'Dr. Carlos Mendoza',
      email: MEDICO_EMAIL,
      password: MEDICO_PASSWORD,
      rol: 'medico',
    },
    {
      nombre: 'Sofía Martínez',
      email: USER_EMAIL,
      password: USER_PASSWORD,
      rol: 'usuario',
    },
    {
      nombre: 'Dr. Fernando Ávila',
      email: SOLICITANTE_EMAIL,
      password: USER_PASSWORD,
      rol: 'usuario',
    },
  ]);

  const consultorios = await Consultorio.create(
    CONSULTORIOS_DATA.map((item, idx) => ({
      ...item,
      administradoPor: idx === 0 ? medico._id : admin._id,
    }))
  );

  await SolicitudMedico.create([
    {
      usuario: medico._id,
      cedulaProfesional: '8492011',
      especialidad: 'Cardiología',
      notas: 'Cardiólogo certificado en Torreón, Coahuila.',
      estatus: 'Aprobada',
      revisadoPor: admin._id,
    },
    {
      usuario: solicitante._id,
      cedulaProfesional: '9481023',
      especialidad: 'Oftalmología',
      notas: 'Solicitud de prueba lista para aprobar o rechazar desde el panel admin.',
      estatus: 'Pendiente',
    },
  ]);

  await Resena.create([
    {
      consultorio: consultorios[0]._id,
      usuario: paciente._id,
      calificacion: 5,
      comentario: 'Excelente trato del Dr. Mendoza, explicación muy clara del electrocardiograma.',
    },
    {
      consultorio: consultorios[0]._id,
      usuario: admin._id,
      calificacion: 4,
      comentario: 'Instalaciones muy limpias y atención puntual.',
    },
    {
      consultorio: consultorios[1]._id,
      usuario: paciente._id,
      calificacion: 5,
      comentario: 'Muy paciente con los niños y excelente seguimiento.',
    },
    {
      consultorio: consultorios[3]._id,
      usuario: paciente._id,
      calificacion: 5,
      comentario: 'El tratamiento dermatológico dio resultados desde la primera semana.',
    },
  ]);

  await Promise.all(consultorios.map((c) => recalcularPromedioConsultorio(c._id)));

  const fechaManana = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const fechaProximaSemana = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await Cita.create([
    {
      consultorio: consultorios[0]._id,
      paciente: paciente._id,
      fecha: fechaManana,
      hora: '10:30',
      motivo: 'Chequeo preventivo de presión arterial',
      estatus: 'Pendiente',
    },
    {
      consultorio: consultorios[3]._id,
      paciente: paciente._id,
      fecha: fechaProximaSemana,
      hora: '16:00',
      motivo: 'Revisión dermatológica anual',
      estatus: 'Confirmada',
    },
  ]);

  console.log(
    `Seed completado: ${consultorios.length} consultorios, 4 usuarios (admin/medico/2 usuarios), 2 solicitudes, 4 reseñas y 2 citas.`
  );
  console.log(`  Admin demo:       ${ADMIN_EMAIL}`);
  console.log(`  Médico demo:      ${MEDICO_EMAIL} (con 1 consultorio propio)`);
  console.log(`  Usuario demo:     ${USER_EMAIL}`);
  console.log(`  Solicitante demo: ${SOLICITANTE_EMAIL} (solicitud Pendiente)`);
}

runSeed()
  .catch((err) => {
    console.error('Error ejecutando seed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
