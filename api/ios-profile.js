import { ICON_180_BASE64 } from '../icons/icon-180-base64.mjs';

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET(request) {
  try {
    const reqUrl = new URL(request.url);
    const origin = reqUrl.origin.replace(/\/+$/, '');
    const targetUrl = `${origin}/?source=ios-app`;
    const formattedIcon = ICON_180_BASE64.match(/.{1,76}/g).join('\n        ');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
      <key>Icon</key>
      <data>
        ${formattedIcon}
      </data>
      <key>IgnoreManifestScope</key>
      <false/>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>EarFlow</string>
      <key>PayloadDescription</key>
      <string>Cài đặt biểu tượng EarFlow toàn màn hình lên iPhone/iPad.</string>
      <key>PayloadDisplayName</key>
      <string>EarFlow WebClip</string>
      <key>PayloadIdentifier</key>
      <string>app.earflow.translator.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>9B2D7F41-6C5A-4E12-A844-E7A1F019C201</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${escapeXml(targetUrl)}</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Cài đặt trực tiếp ứng dụng EarFlow (Dịch tai nghe Anh - Việt offline) lên màn hình chính iPhone/iPad ở chế độ toàn màn hình, không cần App Store hay TestFlight.</string>
  <key>PayloadDisplayName</key>
  <string>EarFlow — Dịch Tai Nghe Offline (iOS)</string>
  <key>PayloadIdentifier</key>
  <string>app.earflow.translator.profile</string>
  <key>PayloadOrganization</key>
  <string>EarFlow</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>5E1C820A-9F34-4B78-9A11-3C8E7D20A100</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;

    console.info('[EarFlow iOS Profile] Served mobileconfig for', origin);

    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/x-apple-aspen-config; charset=utf-8',
        'Content-Disposition': 'attachment; filename="earflow-ios.mobileconfig"',
        'Cache-Control': 'no-store'
      }
    });
  } catch (err) {
    console.error('[EarFlow iOS Profile] Failed to build mobileconfig:', err);
    return new Response('Unable to generate iOS profile', { status: 500 });
  }
}
