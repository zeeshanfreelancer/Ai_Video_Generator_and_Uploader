import mongoose from 'mongoose';

const youtubeChannelSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  channelId: { type: String, required: true },
  title: { type: String, required: true },
  thumbnail: String,
  accessToken: { type: String, required: true },
  refreshToken: { type: String, required: true },
  expiresAt: Date
}, { timestamps: true });

export default mongoose.model('Youtubechannel', youtubeChannelSchema);