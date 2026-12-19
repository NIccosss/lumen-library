import react from 'eslint-plugin-react';
export default [
  {
    ignores: ['dist/**', 'node_modules/**'],
  },
  {
    files: ['src/**/*.{js,jsx}'],
    plugins: { react },
    languageOptions: {
      parserOptions: {ecmaFeatures:{jsx:true}},
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        window: 'readonly',
        document: 'readonly',
        location: 'readonly',
        localStorage: 'readonly',
        FormData: 'readonly',
        setTimeout: 'readonly',
        fetch: 'readonly',
        URL: 'readonly',
      },
    },
    rules: {
      'react/jsx-uses-react':'error',
      'react/jsx-uses-vars':'error',
      'no-undef': 'error',
      'no-unused-vars': 'warn',
      'no-constant-condition': 'error',
    },
  },
];

