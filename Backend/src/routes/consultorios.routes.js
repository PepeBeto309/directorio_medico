import { Router } from 'express';
import {
  listarConsultorios,
  obtenerConsultorioPorId,
  crearConsultorio,
  actualizarConsultorio,
  eliminarConsultorio,
} from '../controllers/consultorios.controller.js';

const router = Router();

router.get('/', listarConsultorios);
router.get('/:id', obtenerConsultorioPorId);
router.post('/', crearConsultorio);
router.put('/:id', actualizarConsultorio);
router.delete('/:id', eliminarConsultorio);

export default router;
