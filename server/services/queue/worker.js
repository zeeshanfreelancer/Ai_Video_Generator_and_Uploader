import { composeVideo } from '../video/composer.js';

export const processVideoJob = async (job) => {
  const { audioPath, style, outputPath } = job.data;
  try {
    await composeVideo(audioPath, style, outputPath);
    return { success: true, outputPath };
  } catch (error) {
    throw new Error(`Video processing failed: ${error.message}`);
  }
};