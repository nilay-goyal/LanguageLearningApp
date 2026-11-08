import preact from '@preact/preset-vite';
import { defineConfig } from 'wxt';

// Where the extension runs. The study build is Netflix only; everything else adds the other services.
const STUDY_MODES = ['tester', 'tester-test'];
const SERVICE_HOSTS = (mode: string) => (STUDY_MODES.includes(mode) ? ['https://www.netflix.com/*'] : ['https://www.netflix.com/*', 'https://www.youtube.com/*', 'https://www.primevideo.com/*', 'https://www.crave.ca/*']);

const API_HOST = 'https://subtitle-learning-api.subtitle-learning-api.workers.dev/*';

// The test build of the tester version goes in its own folder, so it never overwrites the real one.
const modeFlag = process.argv.indexOf('--mode');
const cliMode = modeFlag >= 0 ? process.argv[modeFlag + 1] : undefined;

export default defineConfig({
  srcDir: '.',
  outDir: cliMode === 'tester-test' ? '.output-test' : '.output',
  hooks: {
    // The UI gallery and the developer panel link are for development only, so every other build leaves them out.
    'entrypoints:found': (wxt, infos) => {
      // The study build runs on Netflix only, so it has no page hooks for the other services.
      if (STUDY_MODES.includes(wxt.config.mode)) {
        for (const name of ['youtube-hook', 'prime-hook', 'crave-hook']) {
          const at = infos.findIndex((entry) => entry.name === name);
          if (at >= 0) infos.splice(at, 1);
        }
      }
      if (wxt.config.mode === 'development') return;
      // What people never see: the gallery, the developer panel link, and (outside the study build) the study's own
      // consent and check pages.
      // The onboarding page is only for the tests: onboarding runs inside the popup.
      const left = STUDY_MODES.includes(wxt.config.mode) ? ['gallery', 'options'] : ['gallery', 'options', 'welcome', 'check', 'onboarding'];
      for (const name of left) {
        const at = infos.findIndex((entry) => entry.name === name);
        if (at >= 0) infos.splice(at, 1);
      }
    },
  },
  vite: () => ({
    plugins: [preact()],
    // Shown on the development label, to tell builds apart.
    define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString().slice(5, 16).replace('T', ' ')) },
  }),
  manifest: ({ mode }) => ({
    name: mode === 'development' ? 'Subtitle Learning (dev)' : mode === 'tester' || mode === 'tester-test' ? 'Subtitle Learning (test)' : 'Subtitle Learning',
    description: 'Learn a language while you watch. Your subtitles change a little at a time.',
    // No broad permissions: storage for progress, and access to the supported streaming sites and our own service only.
    permissions: ['storage'],
    action: { default_title: 'Subtitle Learning' },
    // The fonts for the hover card are loaded by the Netflix page from the extension's own files, and only there.
    web_accessible_resources: [{ resources: ['fonts/*.woff2'], matches: SERVICE_HOSTS(mode) }],
    host_permissions: [...SERVICE_HOSTS(mode), API_HOST, ...(mode === 'development' || mode === 'tester-test' ? ['http://localhost/*'] : [])],
  }),
});
