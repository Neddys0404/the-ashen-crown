// Capture representative UI and art while playing the production game.
const { execFileSync } = require('node:child_process');
for (const script of ['playtest', 'audio-test', 'edge-test', 'e2e-test'])
  execFileSync(process.execPath, [__dirname + '/' + script + '.cjs'], { stdio: 'inherit' });
