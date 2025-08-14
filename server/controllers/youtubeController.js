import youtube from '../config/youtube.js';
import Youtubechannel from '../models/Youtubechannel.js';

export const getAuthUrl = async (req, res) => {
  const url = youtube.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/youtube.upload',
      'https://www.googleapis.com/auth/youtube'
    ]
  });
  res.json({ url });
};

export const handleCallback = async (req, res) => {
  try {
    const { code } = req.body;
    const { tokens } = await youtube.getToken(code);
    
    const channelInfo = await youtube.channels.list({
      part: 'snippet',
      mine: true
    });
    
    const channel = await Youtubechannel.create({
      user: req.user._id,
      channelId: channelInfo.data.items[0].id,
      title: channelInfo.data.items[0].snippet.title,
      thumbnail: channelInfo.data.items[0].snippet.thumbnails.default.url,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token
    });
    
    res.json(channel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const uploadVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.videoId);
    const channel = await Youtubechannel.findOne({ user: req.user._id });
    
    youtube.setCredentials({
      access_token: channel.accessToken,
      refresh_token: channel.refreshToken
    });
    
    const response = await youtube.videos.insert({
      part: 'snippet,status',
      requestBody: {
        snippet: {
          title: video.title,
          description: video.description,
          tags: video.tags
        },
        status: {
          privacyStatus: 'private'
        }
      },
      media: {
        body: fs.createReadStream(video.videoPath)
      }
    });
    
    video.youtubeUrl = `https://youtube.com/watch?v=${response.data.id}`;
    await video.save();
    
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};