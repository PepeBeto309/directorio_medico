import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET no está definida en las variables de entorno');
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      rol: user.rol,
      nombre: user.nombre,
    },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export async function register(req, res, next) {
  try {
    const { nombre, email, password } = req.body || {};

    if (!nombre || !email || !password) {
      return res.status(400).json({
        error: 'Nombre, correo electrónico y contraseña son obligatorios',
      });
    }

    const user = await User.create({
      nombre,
      email,
      password,
      rol: 'usuario', // Siempre usuario en registro público
    });

    const token = signToken(user);

    return res.status(201).json({
      data: {
        token,
        user: user.toPublicJSON(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        error: 'Correo electrónico y contraseña son obligatorios',
      });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select(
      '+password'
    );

    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const valid = await user.compararPassword(password);
    if (!valid) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = signToken(user);

    return res.json({
      data: {
        token,
        user: user.toPublicJSON(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    return res.json({
      data: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}
