import Video from '../models/Video.js';
import { generateScript } from '../services/ai/scriptGenerator.js';
import { generateVoiceover } from '../services/ai/voiceSynthesis.js';
import { composeVideo } from '../services/video/composer.js';
import { addVideoJob } from '../services/queue/videoQueue.js';
import { saveFile } from '../services/storage/localStorage.js';
import { getVideoMetadata } from '../utils/ffmpeg.js';

export const generateVideo = async (req, res) => {
  try {
    const { topic, style, duration, options } = req.body;
    const userId = req.user._id;

    // Validate input
    if (!topic || !style) {
      return res.status(400).json({ message: 'Topic and style are required' });
    }

    // Generate script with enhanced options
    const script = await generateScript(topic, style, {
      duration,
      tone: options?.tone || 'professional',
      keywords: options?.keywords || []
    });

    // Generate voiceover with selected voice profile
    const voiceoverPath = await generateVoiceover(script, {
      voice: options?.voice || 'en-US-Wavenet-D',
      speakingRate: options?.speakingRate || 1.0
    });

    // Queue video composition for background processing
    const job = await addVideoJob({
      userId,
      topic,
      style,
      script,
      voiceoverPath,
      options
    });

    // Immediately return the job ID while processing continues in background
    res.status(202).json({
      message: 'Video generation started',
      jobId: job.id,
      statusUrl: `/api/videos/status/${job.id}`
    });

  } catch (error) {
    console.error('Video generation error:', error);
    res.status(500).json({ 
      message: error.message || 'Video generation failed',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

export const getVideos = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, sort = '-createdAt' } = req.query;
    const userId = req.user._id;

    const query = { user: userId };
    if (status) query.status = status;

    const videos = await Video.find(query)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    const count = await Video.countDocuments(query);

    res.json({
      videos,
      totalPages: Math.ceil(count / limit),
      currentPage: Number(page),
      totalVideos: count
    });
  } catch (error) {
    res.status(500).json({ 
      message: error.message || 'Failed to fetch videos',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

export const getVideo = async (req, res) => {
  try {
    const video = await Video.findOne({
      _id: req.params.id,
      user: req.user._id
    }).populate('youtubeUploads', 'url status');

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    res.json(video);
  } catch (error) {
    res.status(500).json({ 
      message: error.message || 'Failed to fetch video',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

export const updateVideo = async (req, res) => {
  try {
    const { title, description, tags, metadata } = req.body;
    
    const video = await Video.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { title, description, tags, metadata },
      { new: true, runValidators: true }
    );

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    res.json(video);
  } catch (error) {
    res.status(500).json({ 
      message: error.message || 'Failed to update video',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

export const deleteVideo = async (req, res) => {
  try {
    const video = await Video.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Clean up associated files
    if (video.videoPath) {
      await deleteFile(video.videoPath).catch(console.error);
    }

    res.json({ message: 'Video deleted successfully' });
  } catch (error) {
    res.status(500).json({ 
      message: error.message || 'Failed to delete video',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

export const uploadCustomVideo = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No video file uploaded' });
    }

    const { path: filePath, url: fileUrl } = await saveFile(req.file);
    const metadata = await getVideoMetadata(filePath);

    const video = await Video.create({
      user: req.user._id,
      title: req.body.title || `Uploaded Video - ${new Date().toLocaleDateString()}`,
      videoPath: filePath,
      videoUrl: fileUrl,
      duration: metadata.format.duration,
      status: 'ready',
      source: 'upload'
    });

    res.status(201).json(video);
  } catch (error) {
    res.status(500).json({ 
      message: error.message || 'Video upload failed',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

export const getVideoStatus = async (req, res) => {
  try {
    const job = await getJobStatus(req.params.jobId);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    res.json({
      status: job.status,
      progress: job.progress,
      result: job.returnvalue,
      error: job.failedReason
    });
  } catch (error) {
    res.status(500).json({ 
      message: error.message || 'Failed to get job status',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};