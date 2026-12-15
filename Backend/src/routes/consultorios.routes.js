import { Router } from 'express';
import {
  listarConsultorios,
  obtenerMiConsultorio,
  obtenerConsultorioPorId,
  crearConsultorio,
  actualizarConsultorio,
  eliminarConsultorio,
} from '../controllers/consultorios.controller.js';
import {
  listarResenasPorConsultorio,
  crearResena,
} from '../controllers/resenas.controller.js';
import { verifyToken, requireRole, requireAdmin } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', listarConsultorios);
router.get('/mi-consultorio', verifyToken, requireRole('medico', 'admin'), obtenerMiConsultorio);
router.get('/:id', obtenerConsultorioPorId);
router.post('/', verifyToken, requireRole('medico', 'admin'), crearConsultorio);
router.put('/:id', verifyToken, requireRole('medico', 'admin'), actualizarConsultorio);
router.delete('/:id', verifyToken, requireAdmin, eliminarConsultorio);

router.get('/:id/resenas', listarResenasPorConsultorio);
router.post('/:id/resenas', verifyToken, crearResena);

export default router;
