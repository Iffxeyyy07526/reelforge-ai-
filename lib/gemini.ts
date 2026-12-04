
import { GoogleGenerativeAI } from '@google/generative-ai';
import type { Brand } from './brands';

type Scene = {
  seconds: string | number;
  voiceover: string;
  on_screen_text: string;
  visual_direction: string;
};

type Reel = {
  title: string;
  hook: string;
  script: Scene[];
  caption: string;
  hashtags: string[];
  fact_check_notes: string[];
  disclaimer: string;
};

function cleanText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function normalizeHashtags(tags: string[]): string[] {
  return [...new Set(
    tags.map(tag => {
      const cleaned = tag.replace(/^#+/, '').replace(/[^a-zA-Z0-9_]/g, '');
      return cleaned ? `#${cleaned}` : '';
    }).filter(Boolean)
  )].slice(0, 12);
}

function validateReel(data: Reel, duration: number): Reel {
  if (!data.title || !data.hook || !Array.isArray(data.script)) {
    throw new Error('AI returned an incomplete script. Please regenerate.');
  }

  const scenes = data.script
    .filter(scene => scene.voiceover?.trim())
    .map(scene => ({
      ...scene,
      voiceover: cleanText(scene.voiceover),
      on_screen_text: cleanText(scene.on_screen_text || ''),
      visual_direction: cleanText(scene.visual_direction || '')
    }));

  if (scenes.length < 2) {
    throw new Error('The generated script has too few scenes. Please regenerate.');
  }

  // Flag repeated consecutive voiceover lines.
  for (let i = 1; i < scenes.length; i++) {
    if (scenes[i].voiceover.toLowerCase() === scenes[i - 1].voiceover.toLowerCase()) {
      throw new Error('Duplicate scene detected. Please regenerate.');
    }
  }

  const notes = Array.isArray(data.fact_check_notes)
    ? [...data.fact_check_notes]
    : [];

  const fullText = [
    data.hook,
    ...scenes.map(scene => scene.voiceover),
    data.caption || ''
  ].join(' ').toLowerCase();

  if (/\b\d+(\.\d+)?\s*%/.test(fullText)) {
    notes.push('Percentage claims detected. Verify the original source before publishing.');
  }

  if (/\b(guaranteed|risk[- ]free|assured returns|fixed returns)\b/i.test(fullText)) {
    notes.push('Potentially misleading financial claim detected. Editorial review required.');
  }

  return {
    ...data,
    title: cleanText(data.title),
    hook: cleanText(data.hook),
    script: scenes,
    caption: cleanText(data.caption || ''),
    hashtags: normalizeHashtags(data.hashtags || []),
    fact_check_notes: [...new Set(notes)],
    disclaimer: cleanText(data.disclaimer || '')
  };
}

export async function generateReel(
  brand: Brand,
  topic: string,
  language: string,
  duration: number
): Promise<Reel> {
  const key = process.env.GEMINI_API_KEY;

  if (!key) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  const client = new GoogleGenerativeAI(key);
  const model = client.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
  });

  const prompt = `
ROLE:
You are an elite financial content director, Instagram strategist,
financial editor and short-form video scriptwriter.

BRAND:
${brand.name}
${brand.descriptor}

APPROVED TOPICS:
${brand.topics.join('; ')}

MANDATORY BRAND RULES:
${brand.guardrails.join(' ')}

TOPIC:
${topic}

LANGUAGE:
${language}

DURATION:
${duration} seconds.

EDITORIAL REQUIREMENTS:

1. Create an original, compelling opening hook.
2. Never invent statistics, percentages, market data,
   testimonials, returns or regulatory claims.
3. Never use unsupported claims such as "90% of traders lose money".
4. Do not repeat sentences or paragraphs.
5. The hook may be repeated naturally as the first scene's voiceover,
   but do not repeat it elsewhere unnecessarily.
6. Explain financial concepts accurately and simply.
7. Include position sizing, risk exposure and relevant limitations
   when discussing risk management.
8. Never imply that stop-loss orders guarantee a precise exit price.
9. Keep the voiceover natural and conversational.
10. Make every scene visually distinct and useful for video production.
11. On-screen text must be short, bold and readable on mobile.
12. Captions must add context rather than repeat the entire script.
13. Return 5-8 relevant hashtags, each with a # prefix.
14. No duplicate hashtags or plain-text hashtag lists.
15. Include fact-check notes for claims requiring verification.
16. Never give personalized investment recommendations.
17. Distinguish financial education from investment advice.

SCENE STRUCTURE:
- Hook
- Explain the problem
- Explain the concept
- Give an illustrative example
- Deliver a practical takeaway
- Closing CTA

OUTPUT:
Return valid JSON only, without Markdown fences.

Required JSON structure:
{
  "title": "string",
  "hook": "string",
  "script": [
    {
      "seconds": "0-5",
      "voiceover": "string",
      "on_screen_text": "string",
      "visual_direction": "string"
    }
  ],
  "caption": "string",
  "hashtags": ["#Example"],
  "fact_check_notes": ["string"],
  "disclaimer": "string"
}

The total script must fit the requested duration.
`;

  const result = await model.generateContent(prompt);
  const raw = result.response.text()
    .replace(/^```json\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return validateReel(JSON.parse(raw) as Reel, duration);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('AI returned invalid JSON. Please regenerate.');
    }
    throw error;
  }
}
