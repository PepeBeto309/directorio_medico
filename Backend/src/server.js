import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    await connectDB();
    console.log('MongoDB conectado correctamente');

    app.listen(PORT, () => {
      console.log(`API Directorio Médico Laguna escuchando en http://127.0.0.1:${PORT}`);
    });
  } catch (err) {
    console.error('Error al iniciar el servidor:', err.message);
    process.exit(1);
  }
}

startServer();
