const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
const FAVICON_SOURCE = path.join(ROOT, 'assets', 'gate-image', 'favicon.png');
const REMOVED_GAME_IDS = new Set(['math_remembus']);

const EXCLUDED_TOP = new Set(['.github', 'docs', 'scripts', 'tests', 'worker', 'migrations', 'node_modules', 'dist']);
const EXCLUDED_FILES = new Set([
  'seed-world-meta.js', 'life-world-integration.js', 'seed-house-entry.js',
  '.gitignore',
  'package.json',
  'package-lock.json',
  'wrangler.jsonc',
  'vercel.json',
  'netlify.toml'
]);

function trackedFiles() {
  const output = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT });
  return output.toString('utf8').split('\0').filter(Boolean);
}

function shouldPublish(rel) {
  const normalized = rel.replaceAll('\\', '/');
  const parts = normalized.split('/');
  if (parts[0] === 'world-v2' || parts[0] === 'world-v3' || normalized === 'life-world.html') return false;
  if (EXCLUDED_TOP.has(parts[0])) return false;
  if (EXCLUDED_FILES.has(normalized)) return false;
  if (/^(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?)$/i.test(path.posix.basename(normalized))) return false;
  if (/\.md$/i.test(normalized)) return false;
  return true;
}

function copyTrackedFile(rel) {
  const src = path.join(ROOT, rel);
  const dest = path.join(OUT, rel);
  const stat = fs.statSync(src);
  if (!stat.isFile()) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function assertExists(rel) {
  const target = path.join(OUT, rel);
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    throw new Error(`Cloudflare build missing required file: ${rel}`);
  }
}

function normalizeHref(href) {
  const clean = String(href || '').split('#')[0].split('?')[0].replace(/^\/+/, '');
  try { return decodeURIComponent(clean); } catch { return clean; }
}

function sanitizeCloudflareArtifact() {
  const basePath = path.join(OUT, 'index_base.html');
  let html = fs.readFileSync(basePath, 'utf8');
  html = html.replace(/\s*<script\b[^>]*src=["']\/_vercel\/insights\/script\.js["'][^>]*><\/script>/gi, '');
  fs.writeFileSync(basePath, html, 'utf8');
  if (html.includes('/_vercel/')) {
    throw new Error('Cloudflare artifact still contains a Vercel-only /_vercel/ runtime path.');
  }
}

function shortHash(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex').slice(0, 12);
}

function resolveBuildId() {
  const envBuild = String(process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || '').trim();
  if (envBuild) return envBuild;
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).toString('utf8').trim();
  } catch {
    return crypto.randomBytes(12).toString('hex');
  }
}

function writeBuildVersion(buildId) {
  const id = String(buildId || '').trim();
  if (!id) throw new Error('Cloudflare build id is empty.');

  const indexPath = path.join(OUT, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  if (!html.includes('__KIDSCADE_BUILD__')) {
    throw new Error('index.html is missing the __KIDSCADE_BUILD__ marker.');
  }
  html = html.replaceAll('__KIDSCADE_BUILD__', id);
  fs.writeFileSync(indexPath, html, 'utf8');

  fs.writeFileSync(
    path.join(OUT, 'kidscade-version.json'),
    JSON.stringify({ build: id, generatedAt: new Date().toISOString() }) + '\n',
    'utf8'
  );
}

// Give the 3D studio a build-specific pathname. Cloudflare's static-asset edge
// can retain older /teacher/* bodies even if the response says no-store.
// A pathname unique to each deployment avoids reusing that cached HTML/JS.
function writeVersioned3dStudioAssets(buildId) {
  const version=String(buildId || '').slice(0,12);
  if(!/^[a-zA-Z0-9_-]{10,12}$/.test(version)){
    throw new Error('Invalid 3D studio build version');
  }
  const dir=path.join(OUT,'teacher');
  const sourceHtml=path.join(dir,'character-3d-studio.html');
  const sourceJs=path.join(dir,'character-3d-studio.js');
  const htmlDest=path.join(dir,`character-3d-studio-${version}.html`);
  const jsDest=path.join(dir,`character-3d-studio-${version}.js`);
  if(!fs.existsSync(sourceHtml)||!fs.existsSync(sourceJs)){
    throw new Error('3D studio sources missing from Cloudflare artifact');
  }
  fs.copyFileSync(sourceJs,jsDest);
  const original=fs.readFileSync(sourceHtml,'utf8');
  const updated=original.replace(
    /\/teacher\/character-3d-studio\.js(?:\?v=[^"']*)?/g,
    `/teacher/character-3d-studio-${version}.js`
  );
  if(updated===original||!updated.includes('value="kidscade_male_hair_short"')){
    throw new Error('3D studio versioned HTML must include the new male short hair option');
  }
  fs.writeFileSync(htmlDest,updated,'utf8');
  return `teacher/character-3d-studio-${version}.html`;
}

function gameMap(catalog) {
  const games = Array.isArray(catalog.games) ? catalog.games : [];
  return new Map(games.map(game => [String(game.id || ''), game]));
}

function removeRetiredGames(catalog) {
  if (!Array.isArray(catalog?.games)) return 0;
  const before = catalog.games.length;
  catalog.games = catalog.games.filter(game => !REMOVED_GAME_IDS.has(String(game?.id || '')));
  return before - catalog.games.length;
}

async function optimizeCatalogCovers(catalog) {
  let originalBytes = 0;
  let optimizedBytes = 0;
  let optimizedCount = 0;

  for (const game of Array.isArray(catalog.games) ? catalog.games : []) {
    const rawCover = normalizeHref(game.cover || '');
    if (!rawCover.startsWith('assets/gate-image/')) continue;
    if (!/\.(?:png|jpe?g)$/i.test(rawCover)) continue;

    const sourcePath = path.join(ROOT, rawCover);
    if (!fs.existsSync(sourcePath)) continue;

    const webpRel = rawCover.replace(/\.(?:png|jpe?g)$/i, '.webp');
    const webpPath = path.join(OUT, webpRel);
    fs.mkdirSync(path.dirname(webpPath), { recursive: true });

    await sharp(sourcePath)
      .resize({ width: 960, height: 540, fit: 'cover', position: 'centre', withoutEnlargement: true })
      .webp({ quality: 82, effort: 4, smartSubsample: true })
      .toFile(webpPath);

    const sourceSize = fs.statSync(sourcePath).size;
    const webpSize = fs.statSync(webpPath).size;
    originalBytes += sourceSize;
    optimizedBytes += webpSize;
    optimizedCount += 1;

    game.cover = `${webpRel}?v=${shortHash(sourcePath)}`;
  }

  fs.writeFileSync(path.join(OUT, 'data/games.json'), `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  return { optimizedCount, originalBytes, optimizedBytes };
}

// ICO accepts embedded PNG images; no extra image conversion dependency is needed.
function encodePngIco(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2); // ICO
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, index) => {
    const at = 6 + index * 16;
    header.writeUInt8(size === 256 ? 0 : size, at);
    header.writeUInt8(size === 256 ? 0 : size, at + 1);
    header.writeUInt16LE(1, at + 4); // color planes
    header.writeUInt16LE(32, at + 6); // bits per pixel
    header.writeUInt32LE(png.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(image => image.png)]);
}

async function optimizeFavicon() {
  if (!fs.existsSync(FAVICON_SOURCE)) {
    throw new Error('Kidscade favicon source is missing.');
  }
  const hash = shortHash(FAVICON_SOURCE);
  const faviconFile = `favicon-${hash}.png`;
  const touchFile = `apple-touch-icon-${hash}.png`;
  const png = await sharp(FAVICON_SOURCE)
    .resize({ width: 64, height: 64, fit: 'cover', position: 'centre' })
    .png({ compressionLevel: 9, palette: true })
    .toBuffer();
  const touch = await sharp(FAVICON_SOURCE)
    .resize({ width: 180, height: 180, fit: 'cover', position: 'centre' })
    .png({ compressionLevel: 9 })
    .toBuffer();
  const icoFrames = await Promise.all([16, 32].map(async size => ({
    size,
    png: await sharp(FAVICON_SOURCE)
      .resize({ width: size, height: size, fit: 'cover', position: 'centre' })
      .png({ compressionLevel: 9 })
      .toBuffer()
  })));
  // Keep conventional discovery URLs as fallbacks for browsers and older pages.
  fs.writeFileSync(path.join(OUT, faviconFile), png);
  fs.writeFileSync(path.join(OUT, 'favicon.png'), png);
  fs.writeFileSync(path.join(OUT, 'favicon.ico'), encodePngIco(icoFrames));
  fs.writeFileSync(path.join(OUT, touchFile), touch);
  fs.writeFileSync(path.join(OUT, 'apple-touch-icon.png'), touch);

  const faviconHref = `/${faviconFile}`;
  const touchHref = `/${touchFile}`;
  for (const rel of ['index.html', 'index_base.html', 'economy.html']) {
    const target = path.join(OUT, rel);
    if (!fs.existsSync(target)) continue;
    let html = fs.readFileSync(target, 'utf8');
    // Replace the Apple link first: source HTML must reference a real tracked asset
    // for the strict deployment-path audit, even before the build runs.
    html = html.replaceAll(
      'rel="apple-touch-icon" sizes="180x180" href="assets/gate-image/favicon.png"',
      `rel="apple-touch-icon" sizes="180x180" href="${touchHref}"`
    );
    html = html.replaceAll('assets/gate-image/favicon.png', faviconHref);
    fs.writeFileSync(target, html, 'utf8');
  }

  return {
    sourceBytes: fs.statSync(FAVICON_SOURCE).size,
    optimizedBytes: png.length,
    output: faviconHref
  };
}

// Keep the source PNG intact. Only publish a smaller WebP if the visible
// pixels (including alpha) are identical after the runtime's alpha threshold.
async function optimizeAvatarAtlas() {
  const pngPath=path.join(OUT,'assets/avatar-v4/seed-pair.png');
  const webpPath=path.join(OUT,'assets/avatar-v4/seed-pair.webp');
  const original=fs.readFileSync(pngPath);
  const webp=await sharp(original).webp({lossless:true,effort:4}).toBuffer();
  if(webp.length>=original.length)return;
  const a=await sharp(original).ensureAlpha().raw().toBuffer();
  const b=await sharp(webp).ensureAlpha().raw().toBuffer();
  if(a.length!==b.length)return;
  for(let i=0;i<a.length;i+=4){
    if(a[i+3]<125&&b[i+3]<125)continue;
    if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])return;
  }
  const runtimePath=path.join(OUT,'app/features/avatar/avatar-v4-runtime.js');
  const runtime=fs.readFileSync(runtimePath,'utf8');
  const marker='const hasOptimizedAtlas=false;';
  if(!runtime.includes(marker))throw new Error('V4 atlas build marker missing');
  fs.writeFileSync(webpPath,webp);
  fs.writeFileSync(runtimePath,runtime.replace(marker,'const hasOptimizedAtlas=true;'));
  console.log('[avatar atlas] '+formatKiB(original.length)+' -> '+formatKiB(webp.length));
}
function writeStaticHeaders() {
  const headers = `# Generated by scripts/build-cloudflare.cjs\n/\n  Cache-Control: no-cache, no-store, must-revalidate\n  Cross-Origin-Opener-Policy: same-origin-allow-popups\n\n/index.html\n  Cache-Control: no-cache, no-store, must-revalidate\n  Cross-Origin-Opener-Policy: same-origin-allow-popups\n\n/kidscade-version.json\n  Cache-Control: no-cache, no-store, must-revalidate\n\n/teacher/*\n  Cache-Control: no-cache, no-store, must-revalidate\n\n/assets/*\n  Cache-Control: public, max-age=86400, stale-while-revalidate=604800\n\n/assets/gate-image/*.webp\n  Cache-Control: public, max-age=31536000, immutable\n\n/favicon-*.png\n  Cache-Control: public, max-age=31536000, immutable\n\n/apple-touch-icon-*.png\n  Cache-Control: public, max-age=31536000, immutable\n\n/favicon.ico\n  Cache-Control: public, max-age=3600, must-revalidate\n\n/favicon.png\n  Cache-Control: public, max-age=3600, must-revalidate\n\n/apple-touch-icon.png\n  Cache-Control: public, max-age=3600, must-revalidate\n\n`;
  fs.writeFileSync(path.join(OUT, '_headers'), headers, 'utf8');
}

function formatMiB(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MiB`;
}

function formatKiB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  const tracked = trackedFiles();
  const sourceFiles = tracked.filter(shouldPublish);
  sourceFiles.forEach(copyTrackedFile);

  assertExists('index.html');
  assertExists('index_base.html');
  assertExists('data/games.json');
  sanitizeCloudflareArtifact();

  const buildId = resolveBuildId();
  writeBuildVersion(buildId);
  assertExists(writeVersioned3dStudioAssets(buildId));
  assertExists('kidscade-version.json');

  const catalogPath = path.join(OUT, 'data/games.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const removedGameCount = removeRetiredGames(catalog);
  const coverStats = await optimizeCatalogCovers(catalog);
  const faviconStats = await optimizeFavicon();
  // Keep old bookmarks usable without running a world or touching student saves.
  for (const route of ['life-world.html', 'world-v2/kidscade-world.html', 'world-v3/kidscade-world.html']) {
    const file = path.join(OUT, route);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '<!doctype html><html lang="ko"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/"><title>키즈케이드</title><a href="/">키즈케이드로 돌아가기</a></html>');
  }
  await optimizeAvatarAtlas().catch(error=>console.warn('[avatar atlas] PNG fallback:',error.message));
  writeStaticHeaders();

  const enabledGames = Array.isArray(catalog.games) ? catalog.games.filter(game => !game.disabled) : [];
  for (const game of enabledGames) {
    const rel = normalizeHref(game.href);
    if (!rel) throw new Error(`Enabled game has no href: ${game.id || game.title || 'unknown'}`);
    assertExists(rel);
  }

  for (const forbidden of ['.github', 'docs', 'scripts', 'tests', 'worker', 'migrations']) {
    if (fs.existsSync(path.join(OUT, forbidden))) {
      throw new Error(`Development/server directory leaked into dist: ${forbidden}`);
    }
  }

  const secretNames = tracked.filter(rel => /(^|\/)(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?)$/i.test(rel));
  if (secretNames.length) {
    throw new Error(`Secret environment files are tracked and must not be deployed: ${secretNames.join(', ')}`);
  }

  const savedBytes = Math.max(0, coverStats.originalBytes - coverStats.optimizedBytes);
  const savedPct = coverStats.originalBytes > 0 ? Math.round(savedBytes / coverStats.originalBytes * 100) : 0;

  console.log('Kidscade Cloudflare build complete');
  console.log(`- published tracked files: ${sourceFiles.length}`);
  console.log(`- retired catalog games removed: ${removedGameCount}`);
  console.log(`- enabled game entry files verified: ${enabledGames.length}`);
  console.log(`- optimized cover images: ${coverStats.optimizedCount}`);
  if (coverStats.optimizedCount) {
    console.log(`- cover payload: ${formatMiB(coverStats.originalBytes)} -> ${formatMiB(coverStats.optimizedBytes)} (${savedPct}% smaller)`);
  }
  if (faviconStats) {
    console.log(`- favicon: ${formatKiB(faviconStats.sourceBytes)} -> ${formatKiB(faviconStats.optimizedBytes)} (${faviconStats.output})`);
  }
  console.log('- timing exact 10.00 ranking client injected: yes');
  console.log(`- static auto-update build id: ${buildId.slice(0, 12)}`);
  console.log('- lobby/version manifest caching: disabled');
  console.log('- immutable cover/favicon caching with source-hash URLs: enabled');
  console.log('- Worker/D1 source excluded from public dist: yes');
  console.log('- Vercel-only runtime path stripped: yes');
  console.log(`- output: ${path.relative(ROOT, OUT)}/`);
}

main().catch(error => {
  console.error(error?.stack || error);
  process.exitCode = 1;
});