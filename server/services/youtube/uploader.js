import youtube from '../../config/youtube.js';

export const uploadVideo = async (videoPath, metadata) => {
  const response = await youtube.videos.insert({
    part: 'snippet,status',
    requestBody: {
      snippet: {
        title: metadata.title,
        description: metadata.description,
        tags: metadata.tags
      },
      status: {
        privacyStatus: metadata.privacy || 'private'
      }
    },
    media: {
      body: fs.createReadStream(videoPath)
    }
  });
  
  return response.data;
};