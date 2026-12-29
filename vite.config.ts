import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Cópias de trabalho dos agentes ficam em .claude; não são deste projeto.
  server: { watch: { ignored: ['**/.claude/**'] } },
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
