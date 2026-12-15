import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({
      error: 'Token de autenticación requerido',
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(new Error('JWT_SECRET no está definida en las variables de entorno'));
  }

  try {
    const decoded = jwt.verify(token, secret);
    const dbUser = await User.findById(decoded.id).select('nombre email rol');

    if (!dbUser) {
      return res.status(401).json({
        error: 'Usuario no encontrado o sesión inválida',
      });
    }

    req.user = {
      id: dbUser._id.toString(),
      email: dbUser.email,
      rol: dbUser.rol,
      nombre: dbUser.nombre,
    };
    return next();
  } catch {
    return res.status(401).json({
      error: 'Token inválido o expirado',
    });
  }
}

export function requireRole(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.user || !rolesPermitidos.includes(req.user.rol)) {
      const detalle =
        rolesPermitidos.length === 1
          ? `se requiere rol ${rolesPermitidos[0]}`
          : `se requiere uno de los roles: ${rolesPermitidos.join(', ')}`;
      return res.status(403).json({
        error: `Acceso denegado: ${detalle}`,
      });
    }
    return next();
  };
}

export const requireAdmin = requireRole('admin');
