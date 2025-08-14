import dotenv from 'dotenv';
dotenv.config();

// Your other imports and code follow
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});


export const generateScript = async (topic, style) => {
  const prompt = `Write a YouTube video script about ${topic} in ${style} style.`;
  
  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
  });
  
  return response.choices[0].message.content;
};