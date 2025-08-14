import ffmpeg from 'fluent-ffmpeg';
import { join } from 'path';
import { tmpdir } from 'os';
import { v4 as uuidv4 } from 'uuid';

export const composeVideo = async (audioPath, style) => {
  const outputPath = join(tmpdir(), `${uuidv4()}.mp4`);
  
  return new Promise((resolve, reject) => {
    ffmpeg()
      .input(audioPath)
      .input(selectBackground(style))
      .complexFilter([
        '[1:v]scale=1280:720[bg]',
        '[0:a]afade=t=in:st=0:d=1[audio]',
        '[bg][0:v]overlay=(W-w)/2:(H-h)/2[video]'
      ])
      .outputOptions([
        '-map [video]',
        '-map [audio]',
        '-c:v libx264',
        '-preset fast',
        '-crf 22',
        '-c:a aac',
        '-b:a 192k'
      ])
      .save(outputPath)
      .on('end', () => resolve(outputPath))
      .on('error', reject);
  });
};

function selectBackground(style) {
  // Return appropriate background based on style
  return join(__dirname, `../../assets/backgrounds/${style}.mp4`);
}