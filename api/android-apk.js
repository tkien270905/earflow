import zlib from 'node:zlib';

export const maxDuration = 120;

const CLOUDAPK_ENDPOINT = 'https://pwabuilder-cloudapk.azurewebsites.net/generateAppPackage';

/**
 * Extracts the first .apk binary entry from a ZIP buffer by reading the
 * End of Central Directory (0x06054b50) and Central Directory entries (0x02014b50),
 * which reliably handles streaming ZIPs that use bit-3 data descriptors.
 */
function extractApkFromZip(zipBuf) {
  let eocdOffset = -1;
  const minOffset = Math.max(0, zipBuf.length - 65557);
  for (let i = zipBuf.length - 22; i >= minOffset; i--) {
    if (zipBuf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return null;

  const totalEntries = zipBuf.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuf.readUInt32LE(eocdOffset + 16);
  let ptr = cdOffset;

  for (let n = 0; n < totalEntries && ptr + 46 <= zipBuf.length; n++) {
    if (zipBuf.readUInt32LE(ptr) !== 0x02014b50) break;
    const compressionMethod = zipBuf.readUInt16LE(ptr + 10);
    const compressedSize = zipBuf.readUInt32LE(ptr + 20);
    const fileNameLen = zipBuf.readUInt16LE(ptr + 28);
    const extraLen = zipBuf.readUInt16LE(ptr + 30);
    const commentLen = zipBuf.readUInt16LE(ptr + 32);
    const localHeaderOffset = zipBuf.readUInt32LE(ptr + 42);
    const fileName = zipBuf.subarray(ptr + 46, ptr + 46 + fileNameLen).toString('utf8');

    ptr += 46 + fileNameLen + extraLen + commentLen;

    if (!fileName.toLowerCase().endsWith('.apk')) continue;
    if (localHeaderOffset + 30 > zipBuf.length) continue;
    if (zipBuf.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;

    const lfhNameLen = zipBuf.readUInt16LE(localHeaderOffset + 26);
    const lfhExtraLen = zipBuf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
    const compressedData = zipBuf.subarray(dataStart, dataStart + compressedSize);

    let apkBuf = null;
    if (compressionMethod === 0) {
      apkBuf = compressedData;
    } else if (compressionMethod === 8) {
      apkBuf = zlib.inflateRawSync(compressedData);
    }

    if (apkBuf && apkBuf.length > 4 && apkBuf.readUInt32LE(0) === 0x04034b50) {
      return { fileName, apkBuf };
    }
  }
  return null;
}

export async function GET(request) {
  const startedAt = performance.now();
  const reqUrl = new URL(request.url);
  const origin = reqUrl.origin.replace(/\/+$/, '');
  const fallbackUrl = `${origin}/download.html?platform=android&apk_status=webapk`;

  try {
    const payload = {
      packageId: 'app.earflow.translator',
      name: 'EarFlow',
      launcherName: 'EarFlow',
      display: 'standalone',
      orientation: 'default',
      themeColor: '#116b51',
      themeColorDark: '#116b51',
      navigationColor: '#f8f7f2',
      navigationColorDark: '#191b1a',
      navigationDividerColor: '#deded7',
      navigationDividerColorDark: '#2c302e',
      backgroundColor: '#f8f7f2',
      enableNotifications: true,
      startUrl: '/index.html',
      iconUrl: `${origin}/icons/icon-512.png`,
      maskableIconUrl: `${origin}/icons/icon-512.png`,
      monochromeIconUrl: null,
      splashScreenFadeOutDuration: 300,
      signingMode: 'new',
      signing: {
        file: null,
        alias: 'earflow-key',
        fullName: 'EarFlow Team',
        organization: 'EarFlow',
        organizationalUnit: 'Mobile',
        countryCode: 'VN',
        keyPassword: 'EarFlowKey#2026',
        storePassword: 'EarFlowStore#2026'
      },
      appVersion: '1.0.0',
      appVersionCode: 1,
      shortcuts: [],
      generatorApp: 'PWABuilder',
      webManifestUrl: `${origin}/manifest.webmanifest`,
      fallbackType: 'customtabs',
      features: {
        locationDelegation: { enabled: false },
        playBilling: { enabled: false }
      },
      enableSiteSettingsShortcut: true,
      isChromeOSOnly: false,
      includeSourceCode: false,
      additionalTrustedOrigins: [],
      host: origin
    };

    const upstream = await fetch(CLOUDAPK_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/zip, application/octet-stream, */*'
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000)
    });

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      console.error('[EarFlow Android APK] CloudAPK non-OK:', upstream.status, errText.slice(0, 400));
      return Response.redirect(fallbackUrl, 302);
    }

    const zipBuf = Buffer.from(await upstream.arrayBuffer());
    const extracted = extractApkFromZip(zipBuf);
    if (!extracted) {
      console.error('[EarFlow Android APK] Could not find valid .apk inside CloudAPK zip, bytes:', zipBuf.length);
      return Response.redirect(fallbackUrl, 302);
    }

    const durationMs = Math.round(performance.now() - startedAt);
    console.info('[EarFlow Android APK] Packaged APK:', extracted.fileName, extracted.apkBuf.length, 'bytes in', durationMs, 'ms');

    return new Response(extracted.apkBuf, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': 'attachment; filename="earflow-android.apk"',
        'Content-Length': String(extracted.apkBuf.length),
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800'
      }
    });
  } catch (err) {
    const durationMs = Math.round(performance.now() - startedAt);
    console.error('[EarFlow Android APK] Packaging error after', durationMs, 'ms:', err);
    return Response.redirect(fallbackUrl, 302);
  }
}
