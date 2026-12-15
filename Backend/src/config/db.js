import mongoose from 'mongoose';

export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI no está definida en las variables de entorno');
  }

  await mongoose.connect(uri);
  return mongoose.connection;
}
