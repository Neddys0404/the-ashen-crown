// Capture representative UI and art while playing the production game.
const { execFileSync } = require('node:child_process');
for (const script of [
  'playtest',
  'village-test',
  'stories-test',
  'audio-test',
  'edge-test',
  'progression-test',
  'e2e-test',
])
  execFileSync(process.execPath, [__dirname + '/' + script + '.cjs'], { stdio: 'inherit' });
