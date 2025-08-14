import mongoose from 'mongoose';

const videoSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, trim: true },
  description: { type: String, trim: true },
  topic: { type: String, required: true },
  style: { type: String, required: true },
  script: { type: String },
  videoPath: { type: String },
  videoUrl: { type: String },
  duration: { type: Number },
  thumbnail: { type: String },
  tags: [{ type: String, trim: true }],
  status: { 
    type: String, 
    enum: ['pending', 'processing', 'ready', 'failed', 'published'],
    default: 'pending'
  },
  source: {
    type: String,
    enum: ['generated', 'uploaded'],
    required: true
  },
  youtubeUploads: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'YoutubeUpload'
  }],
  metadata: { type: Object },
  processingLog: [{ 
    timestamp: { type: Date, default: Date.now },
    message: String,
    stage: String
  }]
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

export default mongoose.model('Video', videoSchema);