export const maxDuration = 20;

const EN_IDIOM_HINTS = [
  [/\byou(?:'re| are)\s+breaking up(?:\s+a\s+(?:little\s+)?bit)?\b/gi, 'your audio connection is choppy'],
  [/\bcircle back(?:\s+to\s+this|\s+on\s+this)?\b/gi, 'revisit and discuss this later'],
  [/\btable this(?:\s+for\s+now)?\b/gi, 'postpone this topic for now'],
  [/\brun that by me(?:\s+again)?\b/gi, 'repeat and explain that to me again'],
  [/\bget on the same page\b/gi, 'reach a shared understanding'],
  [/\bon the same page\b/gi, 'in shared agreement'],
  [/\bcall it a day\b/gi, 'stop working for today'],
  [/\bpiece of cake\b/gi, 'very easy'],
  [/\bunder the weather\b/gi, 'feeling slightly unwell'],
  [/\bin a nutshell\b/gi, 'to summarize briefly'],
  [/\bat the end of the day\b/gi, 'ultimately'],
  [/\bdoes that make sense\b/gi, 'is that clear and reasonable'],
  [/\bmake sense\b/gi, 'be logical and clear'],
  [/\bi didn(?:'t| not) catch (?:that|the last part|what you said)\b/gi, 'I could not hear that clearly']
];

function repairSpokenAsrText(raw, lang = 'auto') {
  let out = String(raw || '')
    .normalize('NFC')
    .replace(/[’‘`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
  if (!out) return '';

  // Remove accidental consecutive ASR stutter duplicates and filler noises
  out = out
    .replace(/\b(i|we|you|the|a|an|to|is|it|and|that|in|on|uh|um|ờ|à|là|thì|mà)\s+\1\b/gi, '$1')
    .replace(/(?:^|\s)(?:uh+|um+|hmm+)(?=$|\s|[,.?!])/gi, ' ')
    .replace(/^[-–—\s]+|[-–—\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (lang !== 'vi') {
    // Contextual English ASR fast-speech contractions & homophone prediction
    out = out
      .replace(/\bgonna\b/gi, 'going to')
      .replace(/\bwanna\b/gi, 'want to')
      .replace(/\bgotta\b/gi, 'got to')
      .replace(/\blemme\b/gi, 'let me')
      .replace(/\bgimme\b/gi, 'give me')
      .replace(/\bdunno\b/gi, 'do not know')
      .replace(/\bkinda\b/gi, 'kind of')
      .replace(/\bsorta\b/gi, 'sort of')
      .replace(/\b(should|could|would|must|might)\s+of\b/gi, '$1 have')
      .replace(/\b(more|less|better|worse|faster|slower|easier|harder|rather|other)\s+then\b/gi, '$1 than')
      .replace(/\bweather\s+or\s+not\b/gi, 'whether or not')
      .replace(/\bwrite\s+now\b/gi, 'right now')
      .replace(/\bpeace\s+of\s+(cake|work|advice|information|news|paper)\b/gi, 'piece of $1')
      .replace(/\ba\s+peace\s+of\b/gi, 'a piece of')
      .replace(/\b(last|next|this|every)\s+weak\b/gi, '$1 week')
      .replace(/\b(i|you|we)\s+sea\b/gi, '$1 see')
      .replace(/\blet(?:'s| us)\s+sea\b/gi, "let's see")
      .replace(/\bto\s+(much|many|fast|slow|long|short|late|early|hard|easy|far|expensive)\b/gi, 'too $1')
      .replace(/\byour\s+(welcome|right|wrong|breaking up|ready)\b/gi, 'you are $1')
      .replace(/\bthere\s+(team|project|plan|goal|data|company|product|system|app|family|idea)\b/gi, 'their $1')
      .replace(/\b(want|going|need|have|used|try|trying|able|ready|supposed|plan|planning|like)\s+two\s+([a-z]{2,})\b/gi, '$1 to $2')
      .replace(/\bcan you here\b/gi, 'can you hear')
      .replace(/\b(?:i\s+)?can(?:'t| not) here\b/gi, m => m.replace(/here$/i, 'hear'))
      .replace(/\bhere me out\b/gi, 'hear me out')
      .replace(/\b(don't|do not|didn't|do you|i)\s+no\s+(what|how|why|where|when|who|if|whether|that|about)\b/gi, '$1 know $2')
      .replace(/\bi don't no\b/gi, "I don't know")
      .replace(/\bmake shore\b/gi, 'make sure')
      .replace(/\blet(?:'s| us) meat\b/gi, "let's meet")
      .replace(/\bnice to meat you\b/gi, 'nice to meet you')
      .replace(/\ba line on\b/gi, 'align on')
      .replace(/\bin stead of\b/gi, 'instead of')
      .replace(/\byou guys\b/gi, 'you all');

    for (let i = 0; i < EN_IDIOM_HINTS.length; i++) {
      out = out.replace(EN_IDIOM_HINTS[i][0], EN_IDIOM_HINTS[i][1]);
    }
  }

  if (lang !== 'en') {
    // Contextual Vietnamese ASR homophone repair
    out = out
      .replace(/\bnối tiếng (anh|việt|nhật|trung|hàn|pháp)\b/gi, 'nói tiếng $1')
      .replace(/\btiến đỏ dự án\b/gi, 'tiến độ dự án')
      .replace(/\bphiên dịch cho người việc\b/gi, 'phiên dịch cho người Việt')
      .replace(/\bbản cập nhập\b/gi, 'bản cập nhật')
      .replace(/\bkhoogn\b/gi, 'không');
  }

  return out.replace(/\s+/g, ' ').trim();
}

function polishNaturalTranslation(text, targetLang) {
  let out = String(text || '').replace(/\s+/g, ' ').trim();
  if (!out) return '';
  if (targetLang === 'vi') {
    out = out
      .replace(/\bcó làm cho (?:có )?ý nghĩa\b/gi, 'có hợp lý')
      .replace(/\blàm cho có ý nghĩa\b/gi, 'hợp lý và dễ hiểu')
      .replace(/\bcác chàng trai của bạn\b/gi, 'các bạn')
      .replace(/\bcác chàng trai\b/gi, 'mọi người')
      .replace(/\bchạy điều đó bởi tôi\b/gi, 'nói lại điều đó với mình')
      .replace(/\s+([,.;:?!])/g, '$1');
  } else {
    out = out.replace(/\s+([,.;:?!])/g, '$1');
  }
  return out.trim();
}

async function translateViaGoogleGtx(text, sl, tl) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; EarFlow/1.4)'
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
    .map(seg => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
    .join('')
    .trim();
  if (!joined) {
    throw new Error('Empty GTX output');
  }
  const detected =
    typeof data[2] === 'string' && data[2].startsWith('vi')
      ? 'vi'
      : typeof data[2] === 'string' && data[2].startsWith('en')
        ? 'en'
        : sl;
  return { translatedText: joined, detectedSource: detected, upstream: 'gtx' };
}

const CONTEXT_DEPENDENT_START_RE =
  /^(?:and|but|so|or|because|if|then|that|it|he|she|they|them|this|these|those|which|who|when|while|although|however|actually|also|plus|still|yet|do|does|did|is|are|was|were|will|would|can|could|should|nhưng|và|vì|nên|nếu|thì|còn|ngoài ra|thêm vào đó|nó|họ|anh ấy|cô ấy|cái đó|điều đó|vậy)\b/i;

function needsContextPairing(cleanText) {
  const words = String(cleanText || '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= 9) return true;
  return CONTEXT_DEPENDENT_START_RE.test(cleanText);
}

async function translateWithContextViaGoogleGtx(contextLines, currentLine, sl, tl) {
  const prevRaw = String(contextLines[contextLines.length - 1] || '').trim().slice(0, 110);
  if (!prevRaw) {
    return await translateViaGoogleGtx(currentLine, sl, tl);
  }
  const prevLine = /[.?!…]$/.test(prevRaw) ? prevRaw : `${prevRaw}.`;
  const block = `${prevLine}\n>>> ${currentLine}`;
  const res = await translateViaGoogleGtx(block, sl, tl);
  const rawOut = String(res.translatedText || '');

  const markerIdx = rawOut.lastIndexOf('>>>');
  if (markerIdx !== -1) {
    const afterMarker = rawOut.slice(markerIdx + 3).replace(/^>+\s*/, '').trim();
    if (afterMarker) {
      return {
        translatedText: afterMarker,
        detectedSource: res.detectedSource,
        upstream: 'gtx-context'
      };
    }
  }

  const outLines = rawOut
    .split(/\r?\n/)
    .map(s => s.replace(/^>+\s*/, '').trim())
    .filter(Boolean);

  if (outLines.length >= 2 && outLines[outLines.length - 1]) {
    return {
      translatedText: outLines[outLines.length - 1],
      detectedSource: res.detectedSource,
      upstream: 'gtx-context'
    };
  }
  // Strict fallback if GTX merged lines without marker
  return await translateViaGoogleGtx(currentLine, sl, tl);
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
  const out =
    data && data.responseData && typeof data.responseData.translatedText === 'string'
      ? data.responseData.translatedText.trim()
      : '';
  if (!out || /MYMEMORY WARNING/i.test(out)) {
    throw new Error('Empty or throttled MyMemory output');
  }
  return { translatedText: out, detectedSource: src, upstream: 'mymemory' };
}

async function handleTranslate(text, sl, tl, prevContextInput) {
  const srcLang = sl === 'en' || sl === 'vi' ? sl : 'auto';
  const dstLang = tl === 'en' || tl === 'vi' ? tl : srcLang === 'vi' ? 'en' : 'vi';

  const clean = repairSpokenAsrText(String(text || '').slice(0, 1200), srcLang);
  if (!clean) {
    return Response.json({ ok: false, error: 'Missing text' }, { status: 400 });
  }

  const rawContextArr = Array.isArray(prevContextInput)
    ? prevContextInput
    : typeof prevContextInput === 'string' && prevContextInput.trim()
      ? [prevContextInput]
      : [];
  const contextLines = rawContextArr
    .map(item => repairSpokenAsrText(String(item || '').slice(0, 140), srcLang))
    .filter(line => line.length >= 4 && line.toLowerCase() !== clean.toLowerCase())
    .slice(-1);

  const startedAt = performance.now();
  let result = null;
  let lastErr = null;

  try {
    if (contextLines.length > 0 && needsContextPairing(clean)) {
      result = await translateWithContextViaGoogleGtx(contextLines, clean, srcLang, dstLang);
    } else {
      result = await translateViaGoogleGtx(clean, srcLang, dstLang);
    }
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

  const polished = polishNaturalTranslation(result.translatedText, dstLang);

  return Response.json(
    {
      ok: true,
      engine: 'earflow-neural',
      upstream: result.upstream,
      sourceLang: result.detectedSource === 'vi' ? 'vi' : 'en',
      targetLang: dstLang,
      translatedText: polished,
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
    const ctx = (body && body.prevContext) || (body && body.prevSource) || null;
    return await handleTranslate(body && body.text, body && body.sourceLang, body && body.targetLang, ctx);
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }
}

export async function GET(request) {
  const url = new URL(request.url);
  return await handleTranslate(
    url.searchParams.get('text'),
    url.searchParams.get('sl') || 'auto',
    url.searchParams.get('tl') || 'vi',
    url.searchParams.get('prev') || null
  );
}
