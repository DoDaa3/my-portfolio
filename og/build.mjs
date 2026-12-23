// Draws og/og-image.html in Chrome and saves it as public/og-image.jpg
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildSync } from 'esbuild';
import sharp from 'sharp';

const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const root = fileURLToPath(new URL('..', import.meta.url));
const glyphs = join(root, 'og/glyphs.js');
const temp = mkdtempSync(join(tmpdir(), 'og-'));

try {
  buildSync({ entryPoints: [join(root, 'lib/glyphs.ts')], outfile: glyphs, format: 'esm' });
  const png = join(temp, 'og.png');
  execFileSync(
    CHROME,
    [
      '--headless=new',
      '--allow-file-access-from-files',
      `--user-data-dir=${temp}/profile`,
      '--window-size=1200,630',
      '--force-device-scale-factor=2',
      '--hide-scrollbars',
      '--virtual-time-budget=15000',
      `--screenshot=${png}`,
      pathToFileURL(join(root, 'og/og-image.html')).href,
    ],
    { stdio: 'ignore', timeout: 60_000 }
  );
  const { size } = await sharp(png).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(join(root, 'public/og-image.jpg'));
  console.log(`public/og-image.jpg, ${Math.round(size / 1024)} KB`);
} finally {
  rmSync(glyphs, { force: true });
  rmSync(temp, { recursive: true, force: true });
}
