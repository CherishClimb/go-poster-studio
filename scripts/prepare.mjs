// Publish only reviewed application files, never a developer's saved projects.
import { mkdir, copyFile, rm } from 'node:fs/promises';
import fontFiles from '../assets/fonts/files.mjs';
const root = new URL('../', import.meta.url);
const output = new URL('_site/', root);
if (!output.href.startsWith(root.href)) throw Error('Output must stay inside the project');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of ['index.html', '.nojekyll', 'assets/brush-font.css', 'assets/artwork.js', 'assets/font-controls.js',
  'assets/script-conversion.js', 'assets/text-translation.js', 'assets/bilingual.js', 'assets/project-library.js', 'assets/licenses/OpenCC-LICENSE.txt',
  'assets/fonts/OFL.txt', 'assets/fonts/README.md', ...fontFiles]) {
  await mkdir(new URL('./', new URL(file, output)), { recursive: true });
  await copyFile(new URL(file, root), new URL(file, output));
}
