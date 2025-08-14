import ffmpeg from 'fluent-ffmpeg';
import { join } from 'path';
import { tmpdir } from 'os';

export const trimVideo = async (inputPath, start, duration, outputPath = null) => {
  outputPath = outputPath || join(tmpdir(), `trimmed_${Date.now()}.mp4`);
  
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .setStartTime(start)
      .setDuration(duration)
      .output(outputPath)
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run();
  });
};