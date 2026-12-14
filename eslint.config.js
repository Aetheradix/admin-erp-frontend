import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import eslintConfigPrettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,

      // Keep this last
      eslintConfigPrettier,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },

  // ---------------------------------------------------------------------------
  // Architectural boundaries (see docs/CLEAN_ARCHITECTURE.md)
  // Dependencies may only point inward: presentation -> application -> domain,
  // with infrastructure implementing what the inner layers define.
  // ---------------------------------------------------------------------------
  {
    // DOMAIN: pure business rules. No UI, state management, networking or IO.
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/pages/**',
                '@/components/**',
                '@/store/**',
                '@/services/**',
                '@/hooks/**',
                '@/context/**',
                '@/providers/**',
                '@/shared/**',
                '@/config/**',
                '@/utils/**',
                '@/infrastructure/**',
                '/react',
                '/react/**',
                '/react-*',
                '/antd',
                '@ant-design/*',
                '@reduxjs/**',
                '/react-redux',
                '/react-router-dom',
              ],
              message:
                'Domain rules must stay pure — import only other domain modules and plain types.',
            },
          ],
        },
      ],
    },
  },
  {
    // SHARED KERNEL: generic helpers used by every layer. May use `domain` and
    // the design system (`components/ui`), never feature code or the store.
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/pages/**',
                '@/store/**',
                '@/services/**',
                '@/hooks/**',
                '@/context/**',
                '@/providers/**',
                '@/infrastructure/**',
              ],
              message:
                'Shared code may depend on domain and the design system only — not on features, state or services.',
            },
          ],
        },
      ],
    },
  },
  {
    // PRESENTATION: components are reusable UI. Feature pages compose them,
    // never the other way round — otherwise shared UI grows page dependencies.
    files: ['src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/pages/**'],
              message:
                'Components must not import pages — move shared UI into components/ or pass it in via props.',
            },
          ],
        },
      ],
    },
  },
  {
    // INFRASTRUCTURE: raw API clients must not know about UI or React.
    files: ['src/services/**/*.{ts,tsx}', 'src/store/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/pages/**', '@/components/**', '/react', '/react/**', '/antd', '@ant-design/*'],
              message:
                'Infrastructure must not depend on presentation — expose data through hooks instead.',
            },
          ],
        },
      ],
    },
  },
]);
