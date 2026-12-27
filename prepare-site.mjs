// Stage the public static site without copying legacy files or private review material.
import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const production = process.argv.includes('--production')
const target = join(root, 'dist', production ? 'production' : 'preview')
const projects = ['architekt', 'track-my-apps', 'spellwoven']
const images = {
  brian: [160, 284],
  workbench: [640, 1200, 2312],
  proposal: [640, 1200, 1600],
  diagram: [640, 1200, 2954],
  agenda: [640, 1200, 2560],
  'csv-import': [640, 1200, 2560],
  'profile-review': [640, 1200, 2560],
  ember: [640, 1280],
  permafrost: [640, 1280],
  combat: [640, 1280],
}
const files = new Set([
  'index.html', 'studio.css', 'studio.js', 'favicon.ico',
  ...projects.map(name => name + '/index.html'),
  'assets/by.png', 'assets/new-york.png',
  ...['index', ...projects].map(name => 'assets/' + name + '-share.png'),
  ...['Geist', 'GeistMono', 'InstrumentSerif'].flatMap(name => [
    'assets/' + name + '.woff2', 'assets/OFL-' + name + '.txt',
  ]),
  ...Object.entries(images).flatMap(([name, sizes]) =>
    sizes.map(width => 'assets/' + name + '-' + width + '.webp')),
])

// Netlify can reuse output containing its config and retired responsive images.
// Keep rejecting other unexpected files and symlinks.
function checkOutput(folder = '') {
  for (const entry of readdirSync(join(target, folder), { withFileTypes: true })) {
    const path = folder + entry.name
    if (entry.isDirectory() && [...files].some(file => file.startsWith(path + '/'))) {
      checkOutput(path + '/')
    } else if (process.env.NETLIFY === 'true' && entry.isFile() &&
               !files.has(path) && (path === 'netlify.toml' ||
                 /^assets\/[a-z][a-z0-9-]*-\d+\.webp$/.test(path))) {
      unlinkSync(join(target, path))
    } else if (!entry.isFile() || !files.has(path)) {
      throw new Error('Unexpected file in deployment directory: ' + path)
    }
  }
}

mkdirSync(target, { recursive: true })
if (!production) files.add('_headers')
checkOutput()
for (const path of files) {
  const output = join(target, path)
  mkdirSync(dirname(output), { recursive: true })
  if (path === '_headers') {
    writeFileSync(output, '/*\n  X-Robots-Tag: noindex, nofollow\n')
    continue
  }
  let data = readFileSync(join(root, path))
  if (path.endsWith('.html')) {
    // Keep local files directly navigable, and use canonical directory links on Netlify.
    data = data.toString().replaceAll('/index.html', '/')
    if (/noindex|\.pdf\b/i.test(data)) throw new Error('Check publication settings in ' + path)
    if (!production) {
      data = data.replace('<head>', '<head>\n  <meta name="robots" content="noindex,nofollow">')
    }
  }
  writeFileSync(output, data)
}
console.log('Staged ' + files.size + ' static files in ' + target)
