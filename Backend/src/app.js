import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import consultoriosRoutes from './routes/consultorios.routes.js';
import citasRoutes from './routes/citas.routes.js';
import solicitudesRoutes from './routes/solicitudes.routes.js';
import { notFound } from './middleware/notFound.middleware.js';
import { errorHandler } from './middleware/errorHandler.middleware.js';

const app = express();

const corsOriginEnv = process.env.CORS_ORIGIN;
const corsOptions = corsOriginEnv
  ? {
      origin: corsOriginEnv.split(',').map((o) => o.trim()),
    }
  : {};

app.use(cors(corsOptions));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', authRoutes);
app.use('/api/consultorios', consultoriosRoutes);
app.use('/api/citas', citasRoutes);
app.use('/api/solicitudes-medico', solicitudesRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
