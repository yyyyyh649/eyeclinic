module.exports = {
  env: {
    es6: true,
    node: true,
    browser: true
  },
  globals: {
    // 微信小程序运行时全局变量
    wx: 'readonly',
    App: 'readonly',
    Page: 'readonly',
    Component: 'readonly',
    Behavior: 'readonly',
    getApp: 'readonly',
    getCurrentPages: 'readonly',
    // 云开发
    'wx-server-sdk': 'readonly'
  },
  extends: [
    'eslint:recommended'
  ],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module'
  },
  rules: {
    // 代码风格
    'indent': ['error', 2],
    'quotes': ['error', 'single'],
    'semi': ['error', 'always'],
    'comma-dangle': ['error', 'never'],

    // 命名规范
    'camelcase': ['error', { properties: 'never' }],
    'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],

    // 代码质量
    'no-console': 'off', // 小程序允许使用console
    'no-undef': 'error',
    'no-shadow': 'error',

    // 空格和格式
    'space-infix-ops': 'error',
    'space-before-blocks': 'error',
    'brace-style': ['error', '1tbs'],

    // 小程序特定规则
    'no-var': 'error',
    'prefer-const': 'warn',
    'no-eval': 'error',
    'no-implied-eval': 'error'
  }
};