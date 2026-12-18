import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import eslintConfigPrettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';

// Features publish a public surface through `index.ts`. Importing anything deeper
// couples callers to a feature's internals, so the pattern is applied to every
// config block: a later `no-restricted-imports` configuration replaces earlier
// ones, which means each block that defines the rule must repeat it.
const featurePublicApiPattern = {
  group: ['@/features/*/**'],
  message:
    'Import a feature through its public API (@/features/<name>), not its internal files.',
};

const boundaries = (patterns = []) => ['error', { patterns: [...patterns, featurePublicApiPattern] }];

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
  // Dependencies point inward: presentation -> application -> domain, with
  // infrastructure implementing what the inner layers define.
  // ---------------------------------------------------------------------------

  // Baseline for every source file: feature internals are not importable.
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': boundaries(),
    },
  },
  {
    // DOMAIN: pure business rules. No UI, state management, networking or IO.
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': boundaries([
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
            // Generic contracts only — domain must not pull UI helpers or state.
            '!@/shared/types/**',
            '!@/shared/types',
            '@/config/**',
            '@/utils/**',
            '@/infrastructure/**',
            '@/features/**',
            '@/app/**',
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
            'Domain rules must stay pure — import only domain modules and generic types from shared/types.',
        },
      ]),
    },
  },
  {
    // SHARED KERNEL (non-component): generic hooks/utils/types/constants. No domain,
    // features, app composition, or feature-stateful services.
    files: [
      'src/shared/constants/**/*.{ts,tsx}',
      'src/shared/hooks/**/*.{ts,tsx}',
      'src/shared/types/**/*.{ts,tsx}',
      'src/shared/utils/**/*.{ts,tsx}',
      'src/shared/validators/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': boundaries([
        {
          group: [
            '@/pages/**',
            '@/store/**',
            '@/services/**',
            '@/hooks/**',
            '@/context/**',
            '@/providers/**',
            '@/infrastructure/**',
            '@/domain/**',
            '@/features/**',
            '@/app/**',
          ],
          message:
            'Shared code must stay generic — no domain rules, features, state or services.',
        },
      ]),
    },
  },
  {
    // SHARED COMPONENTS (ui/layout/feedback): reusable UI. Transitional: may access
    // app/store until stateful pieces move into features; must not import pages/features.
    files: ['src/shared/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': boundaries([
        {
          group: ['@/pages/**', '@/features/**', '@/app/**', '!@/app/store/**', '!@/app/store'],
          message:
            'Shared components must not import pages, features or app composition. (Store access is transitional; move stateful components into features.)',
        },
      ]),
    },
  },
  {
    // PRESENTATION: components are reusable UI. Feature pages compose them,
    // never the other way round — otherwise shared UI grows page dependencies.
    // Transitional: store access is allowed until stateful components move into features.
    files: ['src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': boundaries([
        {
          group: ['@/pages/**', '@/features/**', '@/app/**', '!@/app/store/**', '!@/app/store'],
          message:
            'Components are reusable UI — a component must not import pages, features or app composition. (Store access is transitional; move stateful components into features.)',
        },
      ]),
    },
  },
  {
    // FEATURES: each module owns its implementation. May use domain, shared and
    // infrastructure; may import the shared design system (components/ui) but
    // not legacy pages or arbitrary shared components.
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': boundaries([
        {
          group: ['@/pages/**'],
          message: 'Feature modules must not import legacy pages — move the page into the feature.',
        },
        {
          group: ['@/components/**', '!@/components/ui/**', '!@/components/ui'],
          message: 'Features may use the shared design system (components/ui) only.',
        },
      ]),
    },
  },
  {
    // APPLICATION: bootstrap, providers, guards. Composes features; never imports
    // legacy pages. Feature internals are blocked by the baseline rule above.
    files: ['src/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': boundaries([
        {
          group: ['@/pages/**'],
          message: 'App composition routes features — it must not import legacy pages.',
        },
      ]),
    },
  },
  {
    // ROUTER: migration seam. May lazy-import legacy pages until they move into
    // features. Keep this block after the generic app block so it wins.
    files: ['src/app/router/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': boundaries(),
    },
  },
  {
    // INFRASTRUCTURE: API clients, store wiring and browser/storage adapters must
    // not know about UI, React or features. Kept last so it overrides the generic
    // app block for src/app/store.
    files: ['src/app/store/**/*.{ts,tsx}', 'src/services/**/*.{ts,tsx}', 'src/infrastructure/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': boundaries([
        {
          group: [
            '@/pages/**',
            '@/components/**',
            '@/features/**',
            '@/app/providers/**',
            '@/app/router/**',
            '@/app/guards/**',
            '/react',
            '/react/**',
            '/antd',
            '@ant-design/*',
          ],
          message:
            'Infrastructure must not depend on presentation or features — expose data through hooks instead.',
        },
      ]),
    },
  },
]);
