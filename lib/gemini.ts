import { GoogleGenerativeAI } from '@google/generative-ai';
import type { Brand } from './brands';
export async function generateReel(brand: Brand, topic: string, language: string, duration: number) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not configured. Add it to your Vercel environment variables.');
  const client = new GoogleGenerativeAI(key);
  const model = client.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' });
  const prompt = `You are a senior short-form financial content strategist. Create one ${duration}-second Instagram Reel for ${brand.name}.\nBrand scope: ${brand.descriptor}.\nAllowed topic areas: ${brand.topics.join('; ')}.\nMandatory guardrails: ${brand.guardrails.join(' ')}\nTopic: ${topic}\nLanguage: ${language}.\nReturn valid JSON only with keys: title, hook, script (array of objects with seconds, voiceover, on_screen_text, visual_direction), caption, hashtags (array), fact_check_notes (array), disclaimer.\nMake the opening hook specific and compelling. Use a clear narrative arc. Do not fabricate current market facts, statistics, returns, testimonials, or regulatory claims. If current data is needed, mark it as requiring verification. Keep the script within the requested duration.`;
  const result = await model.generateContent(prompt);
  const raw = result.response.text().replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(raw);
}
