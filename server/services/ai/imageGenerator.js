import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});


export const generateImages = async (prompt, count = 4) => {
  const response = await openai.images.generate({
    prompt,
    n: count,
    size: '1024x1024'
  });
  return response.data.map(img => img.url);
};