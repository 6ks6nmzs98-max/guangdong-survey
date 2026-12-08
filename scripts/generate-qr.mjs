import { writeFile } from 'node:fs/promises';
import QRCode from 'qrcode';

const publicUrl = process.argv[2]?.trim();

if (!publicUrl || !/^https:\/\//.test(publicUrl)) {
  console.error('Usage: node scripts/generate-qr.mjs https://your-site.example/');
  process.exit(1);
}

await QRCode.toFile('qr.png', publicUrl, {
  width: 1200,
  margin: 2,
  errorCorrectionLevel: 'H',
  color: {
    dark: '#123c3a',
    light: '#fffdf9'
  }
});

await writeFile(
  'site-config.json',
  `${JSON.stringify({ url: publicUrl }, null, 2)}\n`,
  'utf8'
);

console.log(`QR code generated for ${publicUrl}`);
