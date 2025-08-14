import { TextToSpeechClient } from '@google-cloud/text-to-speech';
import fs from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { v4 as uuidv4 } from 'uuid';

const client = new TextToSpeechClient();

export const generateVoiceover = async (text, voiceConfig = {}) => {
  const outputPath = join(tmpdir(), `${uuidv4()}.mp3`);
  
  const [response] = await client.synthesizeSpeech({
    input: { text },
    voice: {
      languageCode: 'en-US',
      name: 'en-US-Wavenet-D',
      ...voiceConfig
    },
    audioConfig: { audioEncoding: 'MP3' }
  });

  fs.writeFileSync(outputPath, response.audioContent, 'binary');
  return outputPath;
};