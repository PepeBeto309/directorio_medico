# Directorio Médico Laguna

Aplicación web Full Stack para buscar, consultar, agendar citas y reseñar consultorios y especialistas médicos en la **Comarca Lagunera** (Torreón, Gómez Palacio, Lerdo, Matamoros y Francisco I. Madero), con mapa interactivo, autenticación JWT y control de acceso basado en **3 roles** (`usuario`, `medico`, `admin`).

---

## Stack Tecnológico

- **Base de datos:** MongoDB (local) + Mongoose
- **Backend:** Node.js + Express (ESM), JWT (`jsonwebtoken`), `bcryptjs`, CORS
- **Frontend:** React + Vite + React Router + Leaflet.js (OpenStreetMap)
- **Despliegue (OCI):** Oracle Cloud Infrastructure (Rocky Linux) · MongoDB local (`127.0.0.1:27017`) · PM2 · Nginx

---

## Estructura del Proyecto

```text
directorio_medico_laguna/
├── Backend/
│   ├── src/
│   │   ├── config/          # Conexión a MongoDB
│   │   ├── controllers/     # Auth, Consultorios, Citas, Reseñas, Solicitudes
│   │   ├── middleware/      # verifyToken, requireRole, requireAdmin, errores
│   │   ├── models/          # User, Consultorio, Cita, Resena, SolicitudMedico
│   │   ├── routes/          # Rutas REST bajo /api/*
│   │   ├── scripts/seed.js  # Datos semilla de La Laguna (3 roles)
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/api.test.js    # Pruebas automatizadas de integración
│   └── .env.example
├── Frontend/
│   ├── src/
│   │   ├── components/      # Header responsivo, ConsultorioCard, MapaConsultorio, etc.
│   │   ├── constants/       # Catálogos (especialidades, municipios, helpers)
│   │   ├── context/         # AuthContext (usuario, medico, admin, refreshUser)
│   │   ├── pages/           # Inicio, Listado, Detalle, Nuevo, Editar, Citas, Solicitudes
│   │   └── services/api.js  # Cliente HTTP centralizado
│   └── .env.example
├── .gitignore
└── README.MD
```

---

## 1. Instalación y Ejecución Local

### Requisitos previos
- **Node.js** 18+ y **npm**
- **MongoDB** corriendo localmente en `127.0.0.1:27017`

### 1.1 Backend
```bash
cd Backend
npm install
cp .env.example .env
```
Ajusta `JWT_SECRET` en `Backend/.env` si lo deseas. Luego carga los datos de prueba y levanta el servidor:
```bash
npm run seed
npm run dev
```
El API quedará disponible en `http://localhost:3000/api` (verifica con `GET http://localhost:3000/api/health`).

### 1.2 Frontend
```bash
cd Frontend
npm install
cp .env.example .env
npm run dev
```
La aplicación abrirá en `http://localhost:5173`.

### 1.3 Pruebas y verificación
```bash
# Pruebas de integración del Backend (requiere MongoDB local activo)
cd Backend
npm test

# Lint y build de producción del Frontend
cd Frontend
npm run lint
npm run build
```

---

## 2. Roles y Permisos

| Rol | Ver fichas | Agendar citas / reseñas | Solicitar ser médico | Crear ficha (`POST`) | Editar ficha (`PUT`) | Eliminar ficha (`DELETE`) | Aprobar solicitudes |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`usuario`** | Sí | Sí | Sí | No | No | No | No |
| **`medico`** | Sí | Sí | — | Sí (**máx. 1 propia**) | Sí (**solo la propia**) | No | No |
| **`admin`** | Sí | Sí | — | Sí | Sí (**cualquiera**) | Sí (**cualquiera**) | Sí |

---

## 3. Tabla de Endpoints de la API

Base local: `http://localhost:3000/api` · Base producción: `/api`

| Método | Endpoint | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Público | Verificación de estado del servidor (`{ ok: true }`). |
| `POST` | `/api/auth/register` | Público | Registro de nuevo usuario (siempre con rol `usuario`). |
| `POST` | `/api/auth/login` | Público | Inicio de sesión; devuelve JWT y datos públicos del usuario. |
| `GET` | `/api/auth/me` | Autenticado | Perfil y rol vigente del usuario autenticado. |
| `GET` | `/api/consultorios` | Público | Lista consultorios. Filtros: `municipio`, `especialidad`, `aceptaSeguro`, `q`. |
| `GET` | `/api/consultorios/mi-consultorio` | `medico` / `admin` | Devuelve el consultorio propio del usuario autenticado (o `null`). |
| `GET` | `/api/consultorios/:id` | Público | Detalle de un consultorio con sus reseñas. |
| `POST` | `/api/consultorios` | `medico` / `admin` | Crea un consultorio (`medico` limitado a 1; responde `409` si ya tiene). |
| `PUT` | `/api/consultorios/:id` | Dueño / `admin` | Actualiza un consultorio existente (`403` si no es dueño ni admin). |
| `DELETE` | `/api/consultorios/:id` | `admin` | Elimina un consultorio y sus citas/reseñas asociadas. |
| `GET` | `/api/consultorios/:id/resenas` | Público | Lista las reseñas de un consultorio. |
| `POST` | `/api/consultorios/:id/resenas` | Autenticado | Crea una reseña (1–5 estrellas) y recalcula el promedio. |
| `GET` | `/api/citas/mis-citas` | Autenticado | Lista las citas del usuario (o todas si es `admin`). |
| `POST` | `/api/citas` | Autenticado | Agenda una cita médica en un consultorio. |
| `PATCH` | `/api/citas/:id/estatus` | Dueño / `admin` | Cambia estatus (`Confirmada` solo `admin`, `Cancelada` dueño o `admin`). |
| `POST` | `/api/solicitudes-medico` | `usuario` | Envía solicitud de alta como médico con cédula profesional. |
| `GET` | `/api/solicitudes-medico/mi-solicitud` | Autenticado | Consulta la última solicitud de médico del usuario. |
| `GET` | `/api/solicitudes-medico` | `admin` | Lista solicitudes (filtro opcional `?estatus=Pendiente|Aprobada|Rechazada`). |
| `PATCH` | `/api/solicitudes-medico/:id` | `admin` | Aprueba (cambia rol a `medico`) o rechaza una solicitud con motivo opcional. |

---

## 4. Usuarios Demo (`seed.js`)

Al ejecutar `npm run seed` en `Backend/` se crean cuentas de prueba para los 3 roles, 8 consultorios de La Laguna, citas, reseñas y una solicitud de médico pendiente:

| Rol | Correo | Uso en demo |
| :--- | :--- | :--- |
| **`admin`** | `admin@laguna.mx` | Aprobar/rechazar solicitudes, editar y eliminar cualquier consultorio. |
| **`medico`** | `medico@laguna.mx` | Editar su propia ficha y verificar que no puede crear una segunda ni eliminar. |
| **`usuario`** | `paciente@laguna.mx` | Explorar consultorios, agendar citas, dejar reseñas y solicitar alta como médico. |
| **`usuario`** | `solicitante@laguna.mx` | Cuenta con solicitud de médico en estatus `Pendiente` lista para revisión. |

> **Seguridad:** Si el repositorio es público, configura contraseñas propias mediante variables de entorno (`SEED_ADMIN_PASSWORD`, `SEED_MEDICO_PASSWORD`, `SEED_USER_PASSWORD`) antes de ejecutar el seed en producción y comparte las credenciales reales únicamente por canal privado.

---

## 5. Despliegue y Redeploy en OCI (Rocky Linux)

### 5.1 Preparación en la instancia OCI
1. **MongoDB local:** asegurar que `mongod` esté activo en `127.0.0.1:27017`:
   ```bash
   sudo systemctl enable --now mongod
   sudo systemctl status mongod
   ```
2. **Backend + `.env` + PM2:**
   ```bash
   cd /srv/directorioMedico/FS/directorio_medico_laguna/Backend
   npm install --omit=dev
   ```
   Crear `/srv/directorioMedico/FS/directorio_medico_laguna/Backend/.env` (nunca versionado en Git):
   ```env
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/directorio_medico_laguna
   JWT_SECRET=<secreto_largo_aleatorio>
   JWT_EXPIRES_IN=7d
   CORS_ORIGIN=http://129.80.151.200,http://22130866.fs1.jcarlos19.com
   ```
   Cargar datos iniciales y arrancar con PM2:
   ```bash
   npm run seed
   pm2 start src/server.js --name directorio-api
   pm2 save
   pm2 status
   ```
3. **Frontend (build de producción):**
   ```bash
   cd /srv/directorioMedico/FS/directorio_medico_laguna/Frontend
   npm install
   VITE_API_URL=/api npm run build
   ```
4. **Nginx (`/etc/nginx/conf.d/directorio-medico.conf`):**
   ```nginx
   server {
       listen 80;
       server_name 22130866.fs1.jcarlos19.com www.22130866.fs1.jcarlos19.com 129.80.151.200;

       root /srv/directorioMedico/FS/directorio_medico_laguna/Frontend/dist;
       index index.html;

       location /api/ {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }

       location / {
           try_files $uri $uri/ /index.html;
       }
   }
   ```
   Validar y recargar Nginx (en Rocky Linux con SELinux, habilitar proxy y contexto de lectura si aplica):
   ```bash
   sudo setsebool -P httpd_can_network_connect 1
   sudo nginx -t
   sudo systemctl enable --now nginx
   sudo systemctl reload nginx
   ```

### 5.2 Redeploy rápido tras nuevos cambios
```bash
cd /srv/directorioMedico/FS/directorio_medico_laguna
cd Backend && npm install --omit=dev && pm2 restart directorio-api
cd ../Frontend && npm install && VITE_API_URL=/api npm run build
sudo systemctl reload nginx
```

---

## 6. Reparto de Roles del Equipo

- **Integrante A (Backend, BD, Tests y Operación):** Modelos Mongoose, autenticación JWT y RBAC de 3 roles, endpoints de consultorios/citas/reseñas/solicitudes, header responsivo por rol, `seed.js`, pruebas automatizadas (`tests/api.test.js`) y configuración de MongoDB/PM2 en OCI.
- **Integrante B (Frontend, UX Responsivo, Documentación y Nginx):** Cliente `api.js`, `AuthContext` con 3 roles y `refreshUser()`, vistas de solicitudes (`SolicitarMedico`, `AdminSolicitudes`), edición de consultorios (`ConsultorioEditar`) y guards por rol, estilos responsivos móvil/tablet (`index.css`), documentación (`README.MD`, `STATUS.md`) y configuración de Nginx en OCI.
