import { defineConfig } from 'vitest/config';
import { gameApi } from './server/dev.ts';

export default defineConfig({
  plugins: [gameApi()],
  // Cópias de trabalho dos agentes ficam em .claude; não são deste projeto.
  server: { watch: { ignored: ['**/.claude/**', '**/.data/**'] } },
  test: { dir: 'tests' },
  build: {
    target: 'es2022',
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] },
      },
    },
    chunkSizeWarningLimit: 800,
  },
});
