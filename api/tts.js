import tls from 'node:tls';
import { createHash, randomBytes } from 'node:crypto';

export const maxDuration = 20;

// Warm-container circuit breaker: skip repeated blocked Edge TLS handshakes for 15 minutes
let edgeBlockedUntil = 0;

const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const EDGE_HOST = 'speech.platform.bing.com';
const EDGE_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0';
const EDGE_ORIGIN = 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold';

const VOICE_MAP = {
  vi: {
    female: 'vi-VN-HoaiMyNeural',
    male: 'vi-VN-NamMinhNeural'
  },
  en: {
    female: 'en-US-AvaMultilingualNeural',
    male: 'en-US-AndrewMultilingualNeural'
  }
};

function computeSecMsGec() {
  const ticks = BigInt(Math.floor(Date.now() / 1000) + 11644473600);
  const rounded = ticks - (ticks % 300n);
  const ns100 = rounded * 10000000n;
  return createHash('sha256')
    .update(ns100.toString() + TRUSTED_CLIENT_TOKEN, 'ascii')
    .digest('hex')
    .toUpperCase();
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatRatePercent(rate) {
  const num = Number(rate);
  const safe = Number.isFinite(num) && num >= 0.6 && num <= 2.0 ? num : 1.18;
  const pct = Math.max(-15, Math.min(55, Math.round((safe - 1) * 100)));
  return `${pct >= 0 ? '+' : ''}${pct}%`;
}

function buildExpressiveSsml(text, lang, gender, rate, { includeBreaks = true } = {}) {
  const normLang = lang === 'en' ? 'en' : 'vi';
  const normGender = gender === 'male' ? 'male' : 'female';
  const voiceName = VOICE_MAP[normLang][normGender];
  const xmlLang = normLang === 'en' ? 'en-US' : 'vi-VN';
  const ratePct = formatRatePercent(rate);

  let body = escapeXml(text);
  if (includeBreaks) {
    body = body
      .replace(/,\s*/g, ', <break time="135ms"/>')
      .replace(/[;:—–]\s*/g, '; <break time="210ms"/>')
      .replace(/([.!?…])\s+/g, '$1 <break time="270ms"/>');
  }

  return (
    `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${xmlLang}'>` +
    `<voice name='${voiceName}'>` +
    `<prosody pitch='+0Hz' rate='${ratePct}' volume='+0%'>${body}</prosody>` +
    `</voice></speak>`
  );
}

function encodeWsTextFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const mask = randomBytes(4);
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(6);
    header[0] = 0x81;
    header[1] = 0x80 | len;
    mask.copy(header, 2);
  } else if (len <= 65535) {
    header = Buffer.alloc(8);
    header[0] = 0x81;
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
    mask.copy(header, 4);
  } else {
    header = Buffer.alloc(14);
    header[0] = 0x81;
    header[1] = 0x80 | 127;
    header.writeBigUInt64BE(BigInt(len), 2);
    mask.copy(header, 10);
  }

  const masked = Buffer.allocUnsafe(len);
  for (let i = 0; i < len; i++) {
    masked[i] = payload[i] ^ mask[i & 3];
  }
  return Buffer.concat([header, masked]);
}

function synthesizeEdgeOnce(text, lang, gender, rate, { includeBreaks = true, timeoutMs = 2400 } = {}) {
  return new Promise((resolve, reject) => {
    const connId = randomBytes(16).toString('hex');
    const reqId = randomBytes(16).toString('hex');
    const wsKey = randomBytes(16).toString('base64');
    const secMsGec = computeSecMsGec();
    const path =
      `/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}` +
      `&Sec-MS-GEC=${secMsGec}&Sec-MS-GEC-Version=1-130.0.2849.68&ConnectionId=${connId}`;

    let settled = false;
    let upgraded = false;
    let recvBuf = Buffer.alloc(0);
    const audioChunks = [];

    const finish = (err, buf) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        socket.destroy();
      } catch {
        // ignore
      }
      if (err) reject(err);
      else resolve(buf);
    };

    const socket = tls.connect(
      {
        host: EDGE_HOST,
        port: 443,
        servername: EDGE_HOST
      },
      () => {
        const req =
          `GET ${path} HTTP/1.1\r\n` +
          `Host: ${EDGE_HOST}\r\n` +
          `Upgrade: websocket\r\n` +
          `Connection: Upgrade\r\n` +
          `Sec-WebSocket-Key: ${wsKey}\r\n` +
          `Sec-WebSocket-Version: 13\r\n` +
          `Pragma: no-cache\r\n` +
          `Cache-Control: no-cache\r\n` +
          `Origin: ${EDGE_ORIGIN}\r\n` +
          `User-Agent: ${EDGE_UA}\r\n\r\n`;
        socket.write(req);
      }
    );

    const timer = setTimeout(() => {
      finish(new Error(`Edge Neural TTS timeout (${timeoutMs}ms)`));
    }, timeoutMs);

    socket.on('error', err => finish(err));

    socket.on('close', () => {
      if (!settled) {
        if (audioChunks.length > 0) {
          finish(null, Buffer.concat(audioChunks));
        } else {
          finish(new Error('Edge Neural TTS closed with no audio'));
        }
      }
    });

    socket.on('data', chunk => {
      if (settled) return;
      recvBuf = Buffer.concat([recvBuf, chunk]);

      if (!upgraded) {
        const headerEnd = recvBuf.indexOf('\r\n\r\n');
        if (headerEnd === -1) return;
        const headerStr = recvBuf.subarray(0, headerEnd).toString('utf8');
        recvBuf = recvBuf.subarray(headerEnd + 4);
        const statusLine = headerStr.split('\r\n')[0] || '';
        if (!statusLine.includes('101')) {
          finish(new Error(`Edge WS handshake failed: ${statusLine}`));
          return;
        }
        upgraded = true;

        const ts = new Date().toISOString();
        const cfgMsg =
          `X-Timestamp:${ts}\r\n` +
          `Content-Type:application/json; charset=utf-8\r\n` +
          `Path:speech.config\r\n\r\n` +
          `{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}`;
        const ssml = buildExpressiveSsml(text, lang, gender, rate, { includeBreaks });
        const ssmlMsg =
          `X-RequestId:${reqId}\r\n` +
          `Content-Type:application/ssml+xml\r\n` +
          `X-Timestamp:${ts}\r\n` +
          `Path:ssml\r\n\r\n` +
          ssml;

        socket.write(encodeWsTextFrame(cfgMsg));
        socket.write(encodeWsTextFrame(ssmlMsg));
      }

      // Parse incoming WebSocket frames
      while (recvBuf.length >= 2) {
        const b0 = recvBuf[0];
        const b1 = recvBuf[1];
        const opcode = b0 & 0x0f;
        const isMasked = (b1 & 0x80) !== 0;
        let payloadLen = b1 & 0x7f;
        let offset = 2;

        if (payloadLen === 126) {
          if (recvBuf.length < 4) return;
          payloadLen = recvBuf.readUInt16BE(2);
          offset = 4;
        } else if (payloadLen === 127) {
          if (recvBuf.length < 10) return;
          payloadLen = Number(recvBuf.readBigUInt64BE(2));
          offset = 10;
        }

        let maskKey = null;
        if (isMasked) {
          if (recvBuf.length < offset + 4) return;
          maskKey = recvBuf.subarray(offset, offset + 4);
          offset += 4;
        }

        if (recvBuf.length < offset + payloadLen) return;
        const payload = Buffer.from(recvBuf.subarray(offset, offset + payloadLen));
        recvBuf = recvBuf.subarray(offset + payloadLen);

        if (isMasked && maskKey) {
          for (let i = 0; i < payload.length; i++) {
            payload[i] ^= maskKey[i & 3];
          }
        }

        if (opcode === 0x2 && payload.length >= 2) {
          const headerLen = payload.readUInt16BE(0);
          if (payload.length >= 2 + headerLen) {
            const meta = payload.subarray(2, 2 + headerLen).toString('utf8');
            if (meta.includes('Path:audio')) {
              const audioData = payload.subarray(2 + headerLen);
              if (audioData.length > 0) audioChunks.push(audioData);
            }
          }
        } else if (opcode === 0x1) {
          const msg = payload.toString('utf8');
          if (msg.includes('Path:turn.end')) {
            if (audioChunks.length > 0) {
              finish(null, Buffer.concat(audioChunks));
            } else {
              finish(new Error('Edge Neural TTS turn.end with 0 audio bytes'));
            }
            return;
          }
        } else if (opcode === 0x8) {
          if (audioChunks.length > 0) {
            finish(null, Buffer.concat(audioChunks));
          } else {
            finish(new Error('Edge Neural TTS closed'));
          }
          return;
        }
      }
    });
  });
}

async function synthesizeEdgeNeural(text, lang, gender, rate) {
  try {
    const withBreaks = await synthesizeEdgeOnce(text, lang, gender, rate, {
      includeBreaks: true,
      timeoutMs: 800
    });
    if (withBreaks && withBreaks.length > 400) return withBreaks;
  } catch (err) {
    // If Edge rejects <break/> SSML, retry once with clean punctuation-only SSML when not a handshake 403
    if (err && /turn\.end with 0 audio|closed with no audio/i.test(String(err.message || ''))) {
      const cleanRetry = await synthesizeEdgeOnce(text, lang, gender, rate, {
        includeBreaks: false,
        timeoutMs: 700
      });
      if (cleanRetry && cleanRetry.length > 400) return cleanRetry;
    }
    throw err;
  }
  throw new Error('Edge Neural TTS produced empty audio');
}

function splitIntoChunks(text, maxLen = 175) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const pieces = clean.split(/(?<=[.?!;:,…])\s+/);
  const chunks = [];
  let cur = '';

  for (const part of pieces) {
    if (!part) continue;
    if ((cur ? cur.length + 1 : 0) + part.length <= maxLen) {
      cur = cur ? `${cur} ${part}` : part;
    } else {
      if (cur) chunks.push(cur);
      if (part.length <= maxLen) {
        cur = part;
      } else {
        const words = part.split(' ');
        let wBuf = '';
        for (const w of words) {
          if ((wBuf ? wBuf.length + 1 : 0) + w.length <= maxLen) {
            wBuf = wBuf ? `${wBuf} ${w}` : w;
          } else {
            if (wBuf) chunks.push(wBuf);
            wBuf = w.slice(0, maxLen);
          }
        }
        cur = wBuf;
      }
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

async function fetchGoogleTtsChunk(chunk, lang) {
  const clients = ['gtx', 'tw-ob'];
  let lastErr = null;
  for (const client of clients) {
    try {
      const url =
        `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=${client}` +
        `&tl=${encodeURIComponent(lang)}&ttsspeed=1&q=${encodeURIComponent(chunk)}`;
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; EarFlow/1.3)'
        },
        signal: AbortSignal.timeout(3500)
      });
      if (!res.ok) {
        throw new Error(`Google TTS (${client}) HTTP ${res.status}`);
      }
      const arr = await res.arrayBuffer();
      const buf = Buffer.from(arr);
      if (buf.length > 200) return buf;
      throw new Error(`Google TTS (${client}) tiny payload`);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Google Neural TTS failed');
}

async function synthesizeGoogleNeural(text, lang) {
  const targetLang = lang === 'en' ? 'en' : 'vi';
  const chunks = splitIntoChunks(text, 175);
  const buffers = [];
  for (const ch of chunks) {
    buffers.push(await fetchGoogleTtsChunk(ch, targetLang));
  }
  const combined = Buffer.concat(buffers);
  if (combined.length < 300) {
    throw new Error('Google Neural TTS produced empty audio');
  }
  return combined;
}

async function handleTts(text, lang, gender, rate) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 800);
  if (!clean) {
    return Response.json({ ok: false, error: 'Missing text' }, { status: 400 });
  }
  const targetLang = String(lang || '').toLowerCase().startsWith('en') ? 'en' : 'vi';
  const voiceGender = String(gender || '').toLowerCase() === 'male' ? 'male' : 'female';
  const parsedRate = Number(rate);
  const safeRate = Number.isFinite(parsedRate) && parsedRate >= 0.6 && parsedRate <= 2.0 ? parsedRate : 1.18;

  let mp3Buffer = null;
  let upstream = '';
  let lastErr = null;

  const now = Date.now();
  if (now >= edgeBlockedUntil) {
    try {
      mp3Buffer = await synthesizeEdgeNeural(clean, targetLang, voiceGender, safeRate);
      upstream = 'edge-neural';
    } catch (err) {
      lastErr = err;
      edgeBlockedUntil = Date.now() + 15 * 60 * 1000;
      console.warn(
        '[EarFlow /api/tts] Edge Neural unavailable, opening 15m circuit breaker -> Google Neural:',
        err && err.message ? err.message : err
      );
    }
  }

  if (!mp3Buffer || mp3Buffer.length < 300) {
    try {
      mp3Buffer = await synthesizeGoogleNeural(clean, targetLang);
      upstream = 'google-neural';
    } catch (err2) {
      lastErr = err2;
      console.error('[EarFlow /api/tts] Google Neural backup failed:', err2 && err2.message ? err2.message : err2);
    }
  }

  if (!mp3Buffer || mp3Buffer.length < 300) {
    return Response.json(
      { ok: false, error: (lastErr && lastErr.message) || 'Neural TTS upstream unavailable' },
      { status: 502 }
    );
  }

  return new Response(mp3Buffer, {
    status: 200,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=3600',
      'X-EarFlow-TTS-Upstream': upstream
    }
  });
}

export async function POST(request) {
  try {
    const body = await request.json();
    return await handleTts(body && body.text, body && body.lang, body && body.gender, body && body.rate);
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }
}

export async function GET(request) {
  const url = new URL(request.url);
  return await handleTts(
    url.searchParams.get('text'),
    url.searchParams.get('lang') || 'vi',
    url.searchParams.get('gender') || 'female',
    url.searchParams.get('rate') || '1.18'
  );
}
