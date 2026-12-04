import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

/**
 * Modular-monolith boundaries:
 *  - app/ and other modules may import a module only through its public entry points:
 *    `@/modules/<name>` (client-safe) or `@/modules/<name>/server` (server-only).
 *  - modules never import from app/.
 */
const boundaries = {
  files: ['src/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': ['error', {
      patterns: [
        { group: ['@/modules/*/*', '!@/modules/*/server', '!@/modules/*/client', '!@/modules/*/actions'], message: 'Import modules through their public API: @/modules/<name>, @/modules/<name>/client, /actions or /server.' },
        { group: ['@/app/*'], message: 'Modules and shared code must not depend on app routes.' },
      ],
    }],
  },
};

export default [
  { ignores: ['.next/**', 'node_modules/**', 'legacy/**', 'scripts/**', 'next-env.d.ts'] },
  ...nextVitals,
  ...nextTs,
  boundaries,
  { rules: { '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_', ignoreRestSiblings: true }] } },
];
