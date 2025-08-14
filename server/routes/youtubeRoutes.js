import express from 'express';
import { protect } from '../utils/auth.js';
import { 
  getAuthUrl, 
  handleCallback,
  uploadVideo
} from '../controllers/youtubeController.js';

const router = express.Router();

router.get('/auth-url', protect, getAuthUrl);
router.post('/auth-callback', protect, handleCallback);
router.post('/upload/:videoId', protect, uploadVideo);

export default router;