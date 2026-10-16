module.exports = {
  preset: 'jest-expo',
  transformIgnorePatterns: ['/node_modules/(?!(react-native|@react-native|expo|@expo|immer))'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@modules/(.*)$': '<rootDir>/modules/$1',
  },
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/', '/dist/', '/build/'],
}
