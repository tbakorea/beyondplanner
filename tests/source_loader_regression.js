const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readPlannerSource, plannerAssets, assetPath } = require('../scripts/planner-assets.cjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-source-'));
try {
  fs.mkdirSync(path.join(root, 'dashboard/features'), { recursive: true });
  const entry = '\nsetup().catch(console.error);';
  const app = 'let shared = 2;\nfunction setup() {}' + entry;
  fs.writeFileSync(path.join(root, 'dashboard/app.js'), app);
  fs.writeFileSync(path.join(root, 'dashboard/index.html'), '<script src="./app.js?v=one"></script>');
  assert.equal(readPlannerSource(root), app, 'Legacy source must be byte-identical');
  fs.writeFileSync(path.join(root, 'dashboard/features/example.js'), 'function optional() { return shared + 3; }');
  fs.writeFileSync(path.join(root, 'dashboard/index.html'), '<script src="./app.js?v=one"></script><script type="application/json" id="plannerFeatureAssets">{"example":{"script":"./features/example.js?v=one"}}</script>');
  const combined = readPlannerSource(root);
  assert.equal(new Function(combined.slice(0, combined.lastIndexOf(entry)) + '\nreturn optional();')(), 5);
  assert.equal(combined.slice(combined.lastIndexOf(entry)), entry, 'Keep the existing startup boundary');
  assert.deepEqual(plannerAssets(root).map(a => a.name), ['index.html', 'app.js', 'features/example.js']);
  for (const ref of ['../outside.js', './../../../outside.js', 'https://other.test/file.js', './%2e%2e/outside.js']) {
    assert.throws(() => assetPath(root, ref));
  }
  fs.unlinkSync(path.join(root, 'dashboard/features/example.js'));
  assert.throws(() => readPlannerSource(root), /ENOENT/, 'A missing implementation cannot silently disappear');
  console.log('Source inventory, dependency order, legacy compatibility and failure guards passed');
} finally { fs.rmSync(root, { recursive: true, force: true }); }
