import express from 'express';
import { protect } from '../utils/auth.js';
import { 
  createTemplate, 
  getTemplates, 
  updateTemplate, 
  deleteTemplate 
} from '../controllers/templateController.js';

const router = express.Router();

router.route('/')
  .post(protect, createTemplate)
  .get(getTemplates);

router.route('/:id')
  .put(protect, updateTemplate)
  .delete(protect, deleteTemplate);

export default router;