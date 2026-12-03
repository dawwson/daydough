import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig({
  files: ['**/*.{ts,tsx}'],
  extends: [tseslint.configs.recommended],
  ignores: ['dist/**', 'test-results/**', 'playwright-report/**'],
});
