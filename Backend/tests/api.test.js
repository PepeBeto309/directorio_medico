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
let otherUserToken;
let adminToken;
let consultorioId;
let citaId;

describe('API Directorio Médico Laguna — Suite Integral', () => {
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

    // Segundo usuario y admin para pruebas RBAC
    const reg2 = await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: 'Luis Otro',
        email: 'luis@laguna.mx',
        password: 'password123',
      }),
    });
    otherUserToken = (await reg2.json()).data.token;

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

  it('Consultorios: POST protegido, filtros por query string, PUT propietario/RBAC', async () => {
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

    const postRes = await fetch(`${BASE}/consultorios`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify(payload),
    });
    assert.equal(postRes.status, 201);
    const created = (await postRes.json()).data;
    consultorioId = created._id;

    const filterRes = await fetch(
      `${BASE}/consultorios?municipio=${encodeURIComponent('Torreón')}&especialidad=${encodeURIComponent('Cardiología')}&aceptaSeguro=true`
    );
    assert.equal(filterRes.status, 200);
    assert.equal((await filterRes.json()).data.length, 1);

    const putForbidden = await fetch(`${BASE}/consultorios/${consultorioId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${otherUserToken}`,
      },
      body: JSON.stringify({ telefono: '8710000000' }),
    });
    assert.equal(putForbidden.status, 403);

    const putOwner = await fetch(`${BASE}/consultorios/${consultorioId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ telefono: '8719991111' }),
    });
    assert.equal(putOwner.status, 200);
    assert.equal((await putOwner.json()).data.telefono, '8719991111');
  });

  it('Citas: crear Pendiente, listar por rol, confirmar solo admin y cancelar propietario', async () => {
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
        Authorization: `Bearer ${otherUserToken}`,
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

  it('RBAC DELETE /api/consultorios/:id: 403 para usuario, 200 para admin, y 404 en rutas inválidas', async () => {
    const delUser = await fetch(`${BASE}/consultorios/${consultorioId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(delUser.status, 403);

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
