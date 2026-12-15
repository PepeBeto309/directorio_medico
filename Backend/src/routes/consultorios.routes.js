import { Router } from 'express';
import {
  listarConsultorios,
  obtenerConsultorioPorId,
  crearConsultorio,
  actualizarConsultorio,
  eliminarConsultorio,
} from '../controllers/consultorios.controller.js';
import { verifyToken, requireAdmin } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', listarConsultorios);
router.get('/:id', obtenerConsultorioPorId);
router.post('/', verifyToken, crearConsultorio);
router.put('/:id', verifyToken, actualizarConsultorio);
router.delete('/:id', verifyToken, requireAdmin, eliminarConsultorio);

export default router;
