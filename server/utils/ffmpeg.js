import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

export const getVideoMetadata = (filePath) => {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) return reject(err);
      resolve(metadata);
    });
  });
};

export const extractThumbnail = async (videoPath, time = '00:00:01') => {
  return new Promise((resolve, reject) => {
    const outputPath = `${videoPath}_thumbnail.jpg`;
    ffmpeg(videoPath)
      .screenshots({
        timestamps: [time],
        filename: outputPath,
        folder: '/tmp'
      })
      .on('end', () => resolve(outputPath))
      .on('error', reject);
  });
};