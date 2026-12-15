import { Router } from 'express';
import {
  crearSolicitudMedico,
  obtenerMiSolicitud,
  listarSolicitudes,
  resolverSolicitud,
} from '../controllers/solicitudes.controller.js';
import { verifyToken, requireRole, requireAdmin } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/', verifyToken, requireRole('usuario'), crearSolicitudMedico);
router.get('/mi-solicitud', verifyToken, obtenerMiSolicitud);
router.get('/', verifyToken, requireAdmin, listarSolicitudes);
router.patch('/:id', verifyToken, requireAdmin, resolverSolicitud);

export default router;
