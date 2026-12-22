const stylisticPlugin = require('@stylistic/eslint-plugin')
const { defineConfig } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')
const prettierRecommended = require('eslint-plugin-prettier/recommended')

const hookSpacing = require('./tooling/eslint/hook-spacing.ts').default
const jsxSpacing = require('./tooling/eslint/jsx-spacing.ts').default

const nativeText = {
  name: 'react-native',
  importNames: ['Text'],
  message: 'Use Text from @/components/ui.',
}
const controlFlow = ['if', 'for', 'while', 'do', 'switch', 'try']

module.exports = defineConfig([
  {
    ignores: ['dist/**', '.yarn/**', '.expo/**', '.pi/subagents/**', 'ios/**', 'android/**'],
  },
  expoConfig,
  prettierRecommended,
  {
    rules: {
      curly: ['error', 'all'],
      eqeqeq: ['error', 'always'],
      'prefer-const': 'error',
      'no-var': 'error',
      'no-restricted-imports': ['error', { paths: [nativeText] }],
      'import/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'import/no-duplicates': 'error',
    },
  },
  {
    files: ['**/*.{js,jsx,ts,tsx,mjs,mts,cjs,cts}'],
    ignores: ['src/components/ui/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [nativeText],
          patterns: [
            {
              regex: '^react-native-paper(?:/|$)',
              message: 'Use the shared controls in @/components/ui.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: {
      parserOptions: { projectService: true },
    },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-deprecated': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': 'error',
    },
  },
  {
    files: ['**/*.{js,jsx,ts,tsx,mjs,mts,cjs,cts}'],
    plugins: {
      '@stylistic': stylisticPlugin,
      mobile: {
        meta: { name: 'chessy-mobile' },
        rules: { 'hook-spacing': hookSpacing, 'jsx-spacing': jsxSpacing },
      },
    },
    rules: {
      'padding-line-between-statements': 'off',
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: [...controlFlow, 'return'] },
        {
          blankLine: 'always',
          prev: [...controlFlow, 'multiline-block-like', 'import'],
          next: '*',
        },
        { blankLine: 'any', prev: 'import', next: 'import' },
        { blankLine: 'any', prev: ['case', 'default'], next: ['case', 'default'] },
      ],
      '@stylistic/jsx-curly-brace-presence': [
        'error',
        { props: 'never', children: 'ignore', propElementValues: 'ignore' },
      ],
      'mobile/hook-spacing': 'error',
      'mobile/jsx-spacing': 'error',
      'react/jsx-newline': ['error', { prevent: false }],
    },
  },
])
