import ffmpeg from 'fluent-ffmpeg';
import { join } from 'path';
import { tmpdir } from 'os';

export const compressVideo = async (inputPath, quality = 23, outputPath = null) => {
  outputPath = outputPath || join(tmpdir(), `compressed_${Date.now()}.mp4`);
  
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .videoCodec('libx264')
      .outputOptions(`-crf ${quality}`)
      .output(outputPath)
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run();
  });
};