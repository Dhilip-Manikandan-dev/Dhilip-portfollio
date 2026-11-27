const ALLOWED_TYPES = [
  'feat',
  'fix',
  'chore',
  'refactor',
  'docs',
  'style',
  'perf',
  'test',
  'build',
  'ci',
  'revert',
];

const Configuration = {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'footer-lower-case': ({ footer }) => {
          if (!footer) {
            return [true];
          }
          const isLower = footer === footer.toLowerCase();
          return [
            isLower,
            'footer must be strictly lowercase (no uppercase letters allowed)',
          ];
        },
      },
    },
  ],
  rules: {
    'type-enum': [2, 'always', ALLOWED_TYPES],
    'type-case': [2, 'always', 'lower-case'],
    'type-empty': [2, 'never'],
    'scope-case': [2, 'always', 'lower-case'],
    'subject-case': [2, 'always', 'lower-case'],
    'subject-empty': [2, 'never'],
    'subject-min-length': [2, 'always', 3],
    'subject-full-stop': [2, 'never', '.'],
    'header-case': [2, 'always', 'lower-case'],
    'header-max-length': [2, 'always', 100],
    'header-trim': [2, 'always'],
    'body-case': [2, 'always', 'lower-case'],
    'body-max-line-length': [2, 'always', 100],
    'footer-lower-case': [2, 'always'],
    'footer-max-line-length': [2, 'always', 100],
  },
};

export default Configuration;
