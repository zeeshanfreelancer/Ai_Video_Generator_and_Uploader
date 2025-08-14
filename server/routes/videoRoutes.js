import express from 'express';
import { protect } from '../utils/auth.js';
import { 
  generateVideo, 
  getVideos, 
  getVideo,
  updateVideo,
  deleteVideo
} from '../controllers/videoController.js';

const router = express.Router();

router.route('/')
  .post(protect, generateVideo)
  .get(protect, getVideos);

router.route('/:id')
  .get(protect, getVideo)
  .put(protect, updateVideo)
  .delete(protect, deleteVideo);

export default router;