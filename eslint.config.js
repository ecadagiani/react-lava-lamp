/**
 * The ESLint config: the strictest typed rules of typescript-eslint, the rules of React hooks, and Prettier for the
 * formatting. A JavaScript file so ESLint reads it without a TypeScript loader.
 */
import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['**/dist/', 'node_modules/']),
  {
    extends: [js.configs.recommended],
    files: ['**/*.{js,ts,tsx}'],
    languageOptions: { ecmaVersion: 'latest', globals: { ...globals.browser }, sourceType: 'module' },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
  },
  {
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    extends: [reactHooks.configs.flat['recommended-latest']],
    files: ['src/**/*.{ts,tsx}', 'demo/src/**/*.{ts,tsx}'],
  },
  // Configuration files, run by Node.js
  {
    files: ['*.config.{js,ts}', 'demo/*.config.ts'],
    languageOptions: { globals: { ...globals.node } },
  },
  // Formatting is Prettier's job
  prettier,
]);
