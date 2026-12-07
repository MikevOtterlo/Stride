const fs = require('node:fs');
const path = require('node:path');
const release = process.env.VERCEL_GIT_COMMIT_SHA;
if (!/^[0-9a-f]{40}$/i.test(release ?? '')) {
  throw new Error('VERCEL_GIT_COMMIT_SHA is required for the STRIDE release cache.');
}

const output = '_site';
fs.mkdirSync(output, {recursive: true});
for (const name of [
  'index.html', 'favorieten-demo.html', 'account.js', 'usage.js', 'team.js', 'core.js', 'stride-team.css', 'sw.js',
  'manifest.json', 'manifest-trainer.json', 'icon.svg', 'icon-180.png',
  'icon-192.png', 'icon-512.png',
]) {
  fs.copyFileSync(name, path.join(output, name));
}
if (fs.existsSync('generated_images')) {
  fs.cpSync('generated_images', path.join(output, 'generated_images'), {recursive: true});
}

const worker = path.join(output, 'sw.js');
const source = fs.readFileSync(worker, 'utf8');
if (!source.includes('__STRIDE_RELEASE__')) {
  throw new Error('Missing STRIDE release marker.');
}
fs.writeFileSync(worker, source.replaceAll('__STRIDE_RELEASE__', release));

const index = path.join(output, 'index.html');
const html = fs.readFileSync(index, 'utf8');
if (!html.includes('</title>')) throw new Error('Missing STRIDE page title.');
fs.writeFileSync(index, html.replace('</title>', '</title><meta name="stride-release" content="' + release + '">'));
