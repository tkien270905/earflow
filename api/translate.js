export const maxDuration = 20;

async function translateViaGoogleGtx(text, sl, tl) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; EarFlow/1.2)'
    },
    signal: AbortSignal.timeout(4500)
  });
  if (!res.ok) {
    throw new Error(`GTX HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error('Unexpected GTX payload');
  }
  const joined = data[0]
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
    .join('')
    .trim();
  if (!joined) {
    throw new Error('Empty GTX output');
  }
  const detected = typeof data[2] === 'string' && data[2].startsWith('vi') ? 'vi' : typeof data[2] === 'string' && data[2].startsWith('en') ? 'en' : sl;
  return { translatedText: joined, detectedSource: detected, upstream: 'gtx' };
}

async function translateViaMyMemory(text, sl, tl) {
  const src = sl === 'auto' ? 'en' : sl;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(src)}|${encodeURIComponent(tl)}`;
  const res = await fetch(url, {
    method: 'GET',
    signal: AbortSignal.timeout(4500)
  });
  if (!res.ok) {
    throw new Error(`MyMemory HTTP ${res.status}`);
  }
  const data = await res.json();
  const out = data && data.responseData && typeof data.responseData.translatedText === 'string'
    ? data.responseData.translatedText.trim()
    : '';
  if (!out || /MYMEMORY WARNING/i.test(out)) {
    throw new Error('Empty or throttled MyMemory output');
  }
  return { translatedText: out, detectedSource: src, upstream: 'mymemory' };
}

async function handleTranslate(text, sl, tl) {
  const clean = String(text || '').trim().slice(0, 1200);
  if (!clean) {
    return Response.json({ ok: false, error: 'Missing text' }, { status: 400 });
  }
  const srcLang = sl === 'en' || sl === 'vi' ? sl : 'auto';
  const dstLang = tl === 'en' || tl === 'vi' ? tl : srcLang === 'vi' ? 'en' : 'vi';

  const startedAt = performance.now();
  let result = null;
  let lastErr = null;

  try {
    result = await translateViaGoogleGtx(clean, srcLang, dstLang);
  } catch (err) {
    lastErr = err;
    console.warn('[EarFlow /api/translate] Primary GTX failed, trying MyMemory:', err && err.message ? err.message : err);
    try {
      result = await translateViaMyMemory(clean, srcLang, dstLang);
    } catch (err2) {
      lastErr = err2;
      console.error('[EarFlow /api/translate] Backup MyMemory failed:', err2 && err2.message ? err2.message : err2);
    }
  }

  if (!result) {
    return Response.json(
      { ok: false, error: (lastErr && lastErr.message) || 'Translation upstream unavailable' },
      { status: 502 }
    );
  }

  return Response.json(
    {
      ok: true,
      engine: 'earflow-neural',
      upstream: result.upstream,
      sourceLang: result.detectedSource === 'vi' ? 'vi' : 'en',
      targetLang: dstLang,
      translatedText: result.translatedText,
      latencyMs: Math.round(performance.now() - startedAt)
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store'
      }
    }
  );
}

export async function POST(request) {
  try {
    const body = await request.json();
    return await handleTranslate(body && body.text, body && body.sourceLang, body && body.targetLang);
  } catch (err) {
    return Response.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }
}

export async function GET(request) {
  const url = new URL(request.url);
  return await handleTranslate(
    url.searchParams.get('text'),
    url.searchParams.get('sl') || 'auto',
    url.searchParams.get('tl') || 'vi'
  );
}
