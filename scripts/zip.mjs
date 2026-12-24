import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const release = join(root, 'release');
const packages = [
  { dir: 'dist/island', name: 'dynamic-glass-ilha' },
  { dir: 'dist/newtab', name: 'dynamic-glass-nova-aba' },
];

const referenced = (manifest) =>
  [
    ...Object.values(manifest.icons ?? {}),
    ...Object.values(manifest.action?.default_icon ?? {}),
    manifest.action?.default_popup,
    manifest.background?.service_worker,
    ...(manifest.content_scripts ?? []).flatMap((script) => [...(script.js ?? []), ...(script.css ?? [])]),
    ...Object.values(manifest.chrome_url_overrides ?? {}),
  ].filter(Boolean);

const check = ({ dir, name }) => {
  const folder = join(root, dir);
  const manifestPath = join(folder, 'manifest.json');
  if (!existsSync(manifestPath)) throw new Error(`Falta ${dir}/manifest.json. Rode npm run build antes.`);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const missing = referenced(manifest).filter((file) => !existsSync(join(folder, file)));
  if (missing.length) throw new Error(`Faltam arquivos em ${dir}: ${missing.join(', ')}`);
  const maps = readdirSync(folder, { recursive: true }).filter((file) => String(file).endsWith('.map'));
  if (maps.length) throw new Error(`Há arquivos .map em ${dir}: ${maps.join(', ')}`);
  return { folder, output: join(release, `${name}-${manifest.version}.zip`) };
};

try {
  const checked = packages.map(check);
  mkdirSync(release, { recursive: true });
  for (const { folder, output } of checked) {
    rmSync(output, { force: true });
    execFileSync('zip', ['-qr', output, '.', '-x', '.*', '*/.*'], { cwd: folder, stdio: 'inherit' });
    console.log(output);
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
