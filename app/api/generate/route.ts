import { NextResponse } from 'next/server';
import { BRANDS, type BrandId } from '@/lib/brands';
import { generateReel } from '@/lib/gemini';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const brandId = body.brand as BrandId;
    const topic = String(body.topic || '').trim();
    const language = String(body.language || 'Hinglish');
    const duration = Number(body.duration || 30);
    if (!(brandId in BRANDS)) return NextResponse.json({ error: 'Choose a valid brand.' }, { status: 400 });
    if (!topic || topic.length > 500) return NextResponse.json({ error: 'Enter a topic (maximum 500 characters).' }, { status: 400 });
    if (![15, 30, 45, 60, 90].includes(duration)) return NextResponse.json({ error: 'Unsupported duration.' }, { status: 400 });
    const reel = await generateReel(BRANDS[brandId], topic, language, duration);
    return NextResponse.json({ brand: brandId, reel });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Generation failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
