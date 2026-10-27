const stylisticPlugin = require('@stylistic/eslint-plugin')
const { defineConfig } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')
const prettierRecommended = require('eslint-plugin-prettier/recommended')

const hookSpacing = require('./tooling/eslint/hook-spacing.ts').default

module.exports = defineConfig([
  {
    ignores: ['dist/**', '.yarn/**', '.expo/**', '.pi/subagents/**', 'ios/**', 'android/**'],
  },
  expoConfig,
  {
    rules: {
      curly: ['error', 'all'],
      'prefer-const': 'error',
      'no-var': 'error',
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: ['Text'],
              message: 'Use Text from react-native-paper instead.',
            },
          ],
        },
      ],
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
    files: ['**/*.{ts,tsx}'],
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': 'error',
    },
  },
  prettierRecommended,
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    plugins: {
      '@stylistic': stylisticPlugin,
      mobile: {
        meta: { name: 'chessy-mobile' },
        rules: { 'hook-spacing': hookSpacing },
      },
    },
    rules: {
      'padding-line-between-statements': 'off',
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: ['if', 'for', 'while', 'do', 'switch', 'try'] },
        { blankLine: 'always', prev: ['if', 'for', 'while', 'do', 'switch', 'try'], next: '*' },
        { blankLine: 'always', prev: '*', next: 'return' },
        { blankLine: 'always', prev: 'multiline-block-like', next: '*' },
        { blankLine: 'always', prev: 'import', next: '*' },
        { blankLine: 'any', prev: 'import', next: 'import' },
        { blankLine: 'any', prev: ['case', 'default'], next: ['case', 'default'] },
      ],
      '@stylistic/jsx-curly-brace-presence': [
        'error',
        { props: 'never', children: 'ignore', propElementValues: 'ignore' },
      ],
      'mobile/hook-spacing': 'error',
      'react/jsx-newline': ['error', { prevent: false }],
    },
  },
])
