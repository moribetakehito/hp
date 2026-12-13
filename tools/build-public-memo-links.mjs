import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [, , manifestFile, site] = process.argv;
if (!manifestFile || !site) throw new Error('Usage: node build-public-memo-links.mjs NOTE_IDS_JSON SITE_FOLDER');
const ids = JSON.parse(await readFile(manifestFile, 'utf8'));
if (!Array.isArray(ids) || new Set(ids).size !== ids.length || ids.some(id =>
  typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,160}$/.test(id) || id.toLowerCase() === 'admin'
)) throw new Error('Invalid public note IDs');

const shell = await readFile(join(site, 'index.html'), 'utf8');
const frameSource = 'https://moribetakehito.github.io/memo-tree-pages/memo-tree.html';
const frame = 'src="' + frameSource + '"';
if (shell.split(frame).length !== 2) throw new Error('Public timeline iframe not found');
for (const id of ids) {
  const folder = join(site, id);
  // Generated links live only in the deployment artifact. Never overwrite another page.
  await mkdir(folder);
  const noteFrame = 'src="' + frameSource + '#note=' + id + '"';
  await writeFile(join(folder, 'index.html'), shell.replace(frame, noteFrame), { flag:'wx' });
}
await writeFile(join(site, 'note-ids.json'), JSON.stringify([...ids].sort()) + '\n');
