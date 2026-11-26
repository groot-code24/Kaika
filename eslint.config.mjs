// Lint config for the pure TypeScript packages (packages/*). The mobile app has its own
// config based on eslint-config-expo in apps/mobile/eslint.config.js.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/dist/**', 'apps/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['packages/**/*.ts'],
    rules: {
      // packages/ml, band and sim must run in Node: no React Native, no Expo.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['react', 'react-native', 'react-native/*', 'expo', 'expo-*', '@expo/*'], message: 'Packages must stay free of React Native and Expo so they run in Node.' },
          ],
        },
      ],
    },
  },
);
