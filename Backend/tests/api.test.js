import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_suite_jwt_secret';
process.env.JWT_EXPIRES_IN = '1h';

const { default: app } = await import('../src/app.js');
const { connectDB } = await import('../src/config/db.js');
const { User } = await import('../src/models/User.js');

const TEST_URI = 'mongodb://127.0.0.1:27017/directorio_medico_laguna_test';

let server;
let BASE;
let userToken;
let medicoToken;
let adminToken;
let consultorioId;
let adminConsultorioId;
let citaId;

describe('API Directorio Médico Laguna — Suite Integral (3 Roles)', () => {
  before(async () => {
    await connectDB(TEST_URI);
    await mongoose.connection.dropDatabase();

    server = app.listen(0);
    const { port } = server.address();
    BASE = `http://127.0.0.1:${port}/api`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('GET /api/health responde { ok: true }', async () => {
    const res = await fetch(`${BASE}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
  });

  it('Auth: registro (forzado a usuario), duplicado 409, login y /me', async () => {
    const regRes = await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: 'Ana Laguna',
        email: 'ana@laguna.mx',
        password: 'password123',
        rol: 'admin',
      }),
    });
    assert.equal(regRes.status, 201);
    const regData = (await regRes.json()).data;
    assert.equal(regData.user.rol, 'usuario');
    userToken = regData.token;

    const dupRes = await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: 'Ana Repetida',
        email: 'ana@laguna.mx',
        password: 'password123',
      }),
    });
    assert.equal(dupRes.status, 409);

    const badLogin = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ana@laguna.mx', password: 'incorrecta' }),
    });
    assert.equal(badLogin.status, 401);

    const meNoToken = await fetch(`${BASE}/auth/me`);
    assert.equal(meNoToken.status, 401);

    const meRes = await fetch(`${BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(meRes.status, 200);
    assert.equal((await meRes.json()).data.email, 'ana@laguna.mx');

    // Segundo usuario (que solicitará ser médico) y admin
    const reg2 = await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: 'Dr. Luis Medico',
        email: 'luis@laguna.mx',
        password: 'password123',
      }),
    });
    medicoToken = (await reg2.json()).data.token;

    await User.create({
      nombre: 'Admin Test',
      email: 'admin@laguna.mx',
      password: 'adminpassword',
      rol: 'admin',
    });
    const adminLogin = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@laguna.mx', password: 'adminpassword' }),
    });
    assert.equal(adminLogin.status, 200);
    adminToken = (await adminLogin.json()).data.token;
  });

  it('Solicitudes de médico: envío, duplicado 409, aprobación admin y activación inmediata de rol', async () => {
    const solRes = await fetch(`${BASE}/solicitudes-medico`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${medicoToken}`,
      },
      body: JSON.stringify({
        cedulaProfesional: 'CED-887766',
        especialidad: 'Cardiología',
      }),
    });
    assert.equal(solRes.status, 201);
    const solicitud = (await solRes.json()).data;

    const dupSol = await fetch(`${BASE}/solicitudes-medico`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${medicoToken}`,
      },
      body: JSON.stringify({ cedulaProfesional: 'CED-000000' }),
    });
    assert.equal(dupSol.status, 409);

    const approveRes = await fetch(`${BASE}/solicitudes-medico/${solicitud._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ estatus: 'Aprobada' }),
    });
    assert.equal(approveRes.status, 200);
    assert.equal((await approveRes.json()).data.usuario.rol, 'medico');

    const meMedico = await fetch(`${BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${medicoToken}` },
    });
    assert.equal((await meMedico.json()).data.rol, 'medico');

    // Flujo de rechazo: el usuario conserva rol 'usuario'
    const solRechazoRes = await fetch(`${BASE}/solicitudes-medico`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ cedulaProfesional: 'CED-INVALIDA' }),
    });
    assert.equal(solRechazoRes.status, 201);
    const solRechazo = (await solRechazoRes.json()).data;

    const rejectRes = await fetch(`${BASE}/solicitudes-medico/${solRechazo._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ estatus: 'Rechazada', motivoRechazo: 'Cédula no verificable' }),
    });
    assert.equal(rejectRes.status, 200);
    const rejected = (await rejectRes.json()).data;
    assert.equal(rejected.estatus, 'Rechazada');
    assert.equal(rejected.usuario.rol, 'usuario');
  });

  it('Consultorios: usuario 403, médico máx. 1 ficha (409), filtros y PUT dueño/admin', async () => {
    const payload = {
      nombre: 'Dr. Carlos Mendoza',
      especialidad: 'Cardiología',
      direccion: {
        calle: 'Blvd. Independencia',
        numero: '1450',
        colonia: 'Navarro',
        municipio: 'Torreón',
      },
      ubicacion: { lat: 25.5512, lng: -103.4386 },
      telefono: '8717123456',
      horario: 'Lun-Vie 09:00 - 18:00',
      datosComerciales: {
        costoConsulta: 900,
        metodosPago: ['Efectivo', 'Tarjeta'],
        aceptaSeguro: true,
        aseguradoras: ['GNP', 'AXA'],
      },
    };

    const unauthPost = await fetch(`${BASE}/consultorios`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(unauthPost.status, 401);

    const userPost = await fetch(`${BASE}/consultorios`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify(payload),
    });
    assert.equal(userPost.status, 403);

    const medicoPost1 = await fetch(`${BASE}/consultorios`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${medicoToken}`,
      },
      body: JSON.stringify(payload),
    });
    assert.equal(medicoPost1.status, 201);
    consultorioId = (await medicoPost1.json()).data._id;

    // 2do consultorio como médico -> 409
    const medicoPost2 = await fetch(`${BASE}/consultorios`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${medicoToken}`,
      },
      body: JSON.stringify({ ...payload, nombre: 'Segundo Consultorio' }),
    });
    assert.equal(medicoPost2.status, 409);

    // Admin crea otro consultorio
    const adminPost = await fetch(`${BASE}/consultorios`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ ...payload, nombre: 'Clínica Admin' }),
    });
    assert.equal(adminPost.status, 201);
    adminConsultorioId = (await adminPost.json()).data._id;

    // GET /mi-consultorio
    const miCons = await fetch(`${BASE}/consultorios/mi-consultorio`, {
      headers: { Authorization: `Bearer ${medicoToken}` },
    });
    assert.equal(miCons.status, 200);
    assert.equal((await miCons.json()).data._id, consultorioId);

    const filterRes = await fetch(
      `${BASE}/consultorios?municipio=${encodeURIComponent('Torreón')}&especialidad=${encodeURIComponent('Cardiología')}&aceptaSeguro=true`
    );
    assert.equal(filterRes.status, 200);
    assert.equal((await filterRes.json()).data.length, 2);

    // PUT: usuario 403, medico en ajeno 403, medico en propio 200
    const putUser = await fetch(`${BASE}/consultorios/${consultorioId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ telefono: '8710000000' }),
    });
    assert.equal(putUser.status, 403);

    const putMedicoOther = await fetch(`${BASE}/consultorios/${adminConsultorioId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${medicoToken}` },
      body: JSON.stringify({ telefono: '8710000000' }),
    });
    assert.equal(putMedicoOther.status, 403);

    const putMedicoOwn = await fetch(`${BASE}/consultorios/${consultorioId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${medicoToken}` },
      body: JSON.stringify({ telefono: '8719991111' }),
    });
    assert.equal(putMedicoOwn.status, 200);
    assert.equal((await putMedicoOwn.json()).data.telefono, '8719991111');
  });

  it('Citas: crear Pendiente, confirmar solo admin y cancelar propietario', async () => {
    const createCita = await fetch(`${BASE}/citas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        consultorio: consultorioId,
        fecha: '2026-12-22',
        hora: '11:00',
        motivo: 'Valoración cardiológica',
      }),
    });
    assert.equal(createCita.status, 201);
    const cita = (await createCita.json()).data;
    assert.equal(cita.estatus, 'Pendiente');
    citaId = cita._id;

    const userConfirm = await fetch(`${BASE}/citas/${citaId}/estatus`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ estatus: 'Confirmada' }),
    });
    assert.equal(userConfirm.status, 403);

    const adminConfirm = await fetch(`${BASE}/citas/${citaId}/estatus`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ estatus: 'Confirmada' }),
    });
    assert.equal(adminConfirm.status, 200);
    assert.equal((await adminConfirm.json()).data.estatus, 'Confirmada');

    const ownerCancel = await fetch(`${BASE}/citas/${citaId}/estatus`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ estatus: 'Cancelada' }),
    });
    assert.equal(ownerCancel.status, 200);
    assert.equal((await ownerCancel.json()).data.estatus, 'Cancelada');
  });

  it('Reseñas: crear reseñas, recalcular promedio e incluir en GET /api/consultorios/:id', async () => {
    const r1 = await fetch(`${BASE}/consultorios/${consultorioId}/resenas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ calificacion: 5, comentario: 'Excelente médico' }),
    });
    assert.equal(r1.status, 201);
    assert.equal((await r1.json()).data.calificacionPromedio, 5);

    const r2 = await fetch(`${BASE}/consultorios/${consultorioId}/resenas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${medicoToken}`,
      },
      body: JSON.stringify({ calificacion: 4, comentario: 'Muy buena atención' }),
    });
    assert.equal(r2.status, 201);
    assert.equal((await r2.json()).data.calificacionPromedio, 4.5);

    const detailRes = await fetch(`${BASE}/consultorios/${consultorioId}`);
    assert.equal(detailRes.status, 200);
    const detail = (await detailRes.json()).data;
    assert.equal(detail.calificacionPromedio, 4.5);
    assert.equal(detail.resenas.length, 2);
  });

  it('RBAC DELETE /api/consultorios/:id: 403 para usuario y médico, 200 solo admin', async () => {
    const delUser = await fetch(`${BASE}/consultorios/${consultorioId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(delUser.status, 403);

    const delMedico = await fetch(`${BASE}/consultorios/${consultorioId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${medicoToken}` },
    });
    assert.equal(delMedico.status, 403);

    const delAdmin = await fetch(`${BASE}/consultorios/${consultorioId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delAdmin.status, 200);

    const badId = await fetch(`${BASE}/consultorios/no-valido`);
    assert.equal(badId.status, 400);

    const notFoundRoute = await fetch(`${BASE}/inexistente`);
    assert.equal(notFoundRoute.status, 404);
  });
});
