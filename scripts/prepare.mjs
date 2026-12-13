// Publish only reviewed application files, never a developer's saved projects.
import { mkdir, copyFile, rm } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const output = new URL('_site/', root);
if (!output.href.startsWith(root.href)) throw Error('Output must stay inside the project');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of ['index.html', '.nojekyll']) {
  await copyFile(new URL(file, root), new URL(file, output));
}
