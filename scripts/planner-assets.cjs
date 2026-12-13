// Shared inventory for isolated tests and release verification. No network reads.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

function assetPath(root, reference) {
  assert(typeof reference === 'string' && reference.startsWith('./'), 'Asset must be dashboard-relative');
  const url = new URL(reference, 'https://planner.invalid/dashboard/');
  assert(url.origin === 'https://planner.invalid' && url.pathname.startsWith('/dashboard/'), 'Asset escapes dashboard');
  const relative = decodeURIComponent(url.pathname.slice('/dashboard/'.length));
  const file = path.resolve(root, 'dashboard', relative);
  assert(file.startsWith(path.resolve(root, 'dashboard') + path.sep), 'Asset escapes dashboard');
  return { file, name: relative };
}

function readFeatureManifest(root) {
  const html = fs.readFileSync(path.join(root, 'dashboard/index.html'), 'utf8');
  const match = html.match(/<script\b(?=[^>]*\bid="plannerFeatureAssets")[^>]*>([\s\S]*?)<\/script>/i);
  if (!match) return {}; // Existing monolithic releases remain measurable.
  const features = JSON.parse(match[1]);
  assert(features && !Array.isArray(features) && typeof features === 'object', 'Invalid feature manifest');
  for (const feature of Object.values(features)) {
    assert(feature && typeof feature.script === 'string', 'Feature needs a script');
    assetPath(root, feature.script);
  }
  return features;
}

function plannerAssets(root) {
  const html = fs.readFileSync(path.join(root, 'dashboard/index.html'), 'utf8');
  const references = ['./index.html', ...Array.from(html.matchAll(/\b(?:src|href|poster)="(\.\/[^"?#]+(?:\?[^\"]*)?)"/g), m => m[1])];
  references.push(...Object.values(readFeatureManifest(root)).map(feature => feature.script));
  return [...new Map(references.map(reference => { const asset = assetPath(root, reference); return [asset.name, asset]; })).values()];
}

function readPlannerSource(root = path.resolve(__dirname, '..')) {
  const source = fs.readFileSync(path.join(root, 'dashboard/app.js'), 'utf8');
  const features = Object.values(readFeatureManifest(root));
  if (!features.length) return source;
  const entry = source.lastIndexOf('\nsetup().catch(');
  assert(entry > 0, 'Missing production startup entry point');
  const modules = features.map(feature => fs.readFileSync(assetPath(root, feature.script).file, 'utf8'));
  // Eagerly register optional implementations in unit tests, without changing
  // production boot or the existing tests' explicit setup-entry boundary.
  return source.slice(0, entry) + '\n' + modules.join('\n') + source.slice(entry);
}

module.exports = { assetPath, readFeatureManifest, plannerAssets, readPlannerSource };
