import preact from '@preact/preset-vite';
import { defineConfig } from 'wxt';

const API_HOST = 'https://subtitle-learning-api.subtitle-learning-api.workers.dev/*';

// The test build of the tester version goes in its own folder, so it never overwrites the real one.
const modeFlag = process.argv.indexOf('--mode');
const cliMode = modeFlag >= 0 ? process.argv[modeFlag + 1] : undefined;

export default defineConfig({
  srcDir: '.',
  outDir: cliMode === 'tester-test' ? '.output-test' : '.output',
  vite: () => ({
    plugins: [preact()],
    // Shown on the development label, to tell builds apart.
    define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString().slice(5, 16).replace('T', ' ')) },
  }),
  manifest: ({ mode }) => ({
    name: mode === 'development' ? 'Subtitle Learning (dev)' : 'Subtitle Learning (test)',
    description: 'Learn French while you watch. Your subtitles change a little at a time.',
    // No broad permissions: storage for progress, and access to Netflix and our own service only.
    permissions: ['storage'],
    action: { default_title: 'Subtitle Learning' },
    host_permissions: ['https://www.netflix.com/*', API_HOST, ...(mode === 'development' || mode === 'tester-test' ? ['http://localhost/*'] : [])],
  }),
});
