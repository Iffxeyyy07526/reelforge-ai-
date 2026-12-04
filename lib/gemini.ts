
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
  quality_score?: number;
};

function cleanText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function normalizeHashtags(tags: string[]): string[] {
  return [...new Set(
    tags.map(tag => {
      const cleaned = tag
        .replace(/^#+/, '')
        .replace(/[^a-zA-Z0-9_]/g, '');
      return cleaned ? `#${cleaned}` : '';
    }).filter(Boolean)
  )].slice(0, 8);
}

function cleanCaption(value: string): string {
  const lines = value
    .replace(/#[a-zA-Z0-9_]+/g, '')
    .split(/\n+/)
    .map(cleanText)
    .filter(Boolean);

  const unique: string[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    const normalized = line
      .toLowerCase()
      .replace(/[.!?]+$/g, '');

    if (!seen.has(normalized)) {
      unique.push(line);
      seen.add(normalized);
    }
  }

  return unique.join('\n\n').trim();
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
    throw new Error('The generated script has too few scenes.');
  }

  const notes = Array.isArray(data.fact_check_notes)
    ? [...data.fact_check_notes]
    : [];

  const fullText = [
    data.hook,
    ...scenes.map(scene => scene.voiceover),
    data.caption || ''
  ].join(' ');

  // Detect numerical and financial claims.
  const numericalClaim =
    /\b\d+(?:[,.]\d+)?\s*%|\b\d+(?:[,.]\d+)?\s*(?:trillion|billion|million|crore|lakh)\b|[$₹€£]\s*\d/i;

  if (numericalClaim.test(fullText)) {
    notes.push(
      'Numerical or monetary claim detected. Verify against a dated primary source before publishing.'
    );
  }

  // Detect regulatory and registration claims.
  if (/\b(SEBI|RBI|registered|regulated|licensed|authorised|authorized|exchange member)\b/i.test(fullText)) {
    notes.push(
      'Regulatory or registration claim detected. Verify the exact entity, status and current official source.'
    );
  }

  // Detect potentially misleading promises.
  if (/\b(guaranteed|risk[- ]free|assured returns|fixed returns|sure profit)\b/i.test(fullText)) {
    notes.push(
      'Potentially misleading financial claim detected. Rewrite or substantiate before approval.'
    );
  }

  const caption = cleanCaption(data.caption || '');
  const hashtags = normalizeHashtags(data.hashtags || []);

  if (hashtags.length < 5) {
    notes.push('Review hashtags: fewer than five unique hashtags remain.');
  }

  if (!caption) {
    notes.push('Caption is empty. Add useful context and a clear call to action.');
  }

  // Initial editorial score, not a factual accuracy score.
  let score = 100;

  score -= Math.min(notes.length * 8, 40);

  if (scenes.length < 4) score -= 10;
  if (!caption || caption.length < 40) score -= 10;
  if (hashtags.length < 5) score -= 5;

  const qualityScore = Math.max(0, score);

  return {
    ...data,
    title: cleanText(data.title),
    hook: cleanText(data.hook),
    script: scenes,
    caption,
    hashtags,
    fact_check_notes: [...new Set(notes)],
    disclaimer: cleanText(data.disclaimer || ''),
    quality_score: qualityScore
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
You are the senior financial content director, editor and
Instagram strategist for ${brand.name}.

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

EDITORIAL RULES:

1. Create an original and compelling opening hook.
2. Never invent statistics, prices, market volumes,
   returns, testimonials or regulatory claims.
3. Never use unsupported claims such as "90% of traders lose money".
4. Do not repeat sentences or paragraphs.
5. The first scene may naturally deliver the hook.
   Do not duplicate the hook in the caption.
6. Explain financial concepts accurately and simply.
7. Make every scene visually distinct.
8. Keep on-screen text short and mobile-readable.
9. Captions must add context, not repeat the entire script.
10. Keep hashtags ONLY in the hashtags array.
11. Return 5-8 unique hashtags with # prefixes.
12. Never append a second plain-text hashtag list.
13. Never promise profits or imply that stop-loss orders
    guarantee an exact exit price.
14. Flag numerical, monetary and regulatory claims
    requiring source verification.
15. Do not provide personalized investment recommendations.
16. Distinguish financial education from investment advice.
17. Follow all brand-specific guardrails.

SCENE STRUCTURE:
- Opening hook
- Explain the problem
- Explain the concept
- Illustrative example
- Practical takeaway
- Closing CTA

OUTPUT:
Return valid JSON only. No Markdown fences.

Required structure:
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
  "caption": "string without hashtags",
  "hashtags": ["#Example"],
  "fact_check_notes": ["string"],
  "disclaimer": "string"
}

Keep the total voiceover suitable for ${duration} seconds.
Use natural spoken ${language}.
`;

  const result = await model.generateContent(prompt);

  const raw = result.response.text()
    .replace(/^```json\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(raw) as Reel;
    return validateReel(parsed, duration);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('AI returned invalid JSON. Please regenerate.');
    }

    throw error;
  }
    }
