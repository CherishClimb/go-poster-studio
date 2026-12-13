// Repack only the reviewed, generated backgrounds. Never read arbitrary images.
import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const files = { arena: 'dark-go-six-stones-v3.png', journey: 'hongkong-stuttgart-youth.png', friendship: 'ink-friendship.png', panorama: 'golden-panorama.png' };
const artwork = {};
for (const [theme, file] of Object.entries(files)) {
  const bytes = await readFile(new URL(`assets/artwork/${file}`, root));
  artwork[theme] = `data:image/png;base64,${bytes.toString('base64')}`;
}
await writeFile(new URL('assets/artwork.js', root), '// Fixed, generated scenery only. Never put participant data here.\nconst POSTER_ARTWORK=' + JSON.stringify(artwork) + ';\n');
