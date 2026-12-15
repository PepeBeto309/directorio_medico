import { Router } from 'express';
import {
  listarMisCitas,
  crearCita,
  cambiarEstatusCita,
} from '../controllers/citas.controller.js';
import { verifyToken } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/mis-citas', verifyToken, listarMisCitas);
router.post('/', verifyToken, crearCita);
router.patch('/:id/estatus', verifyToken, cambiarEstatusCita);

export default router;
