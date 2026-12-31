import preferArrow from 'eslint-plugin-prefer-arrow-functions'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', '.data', 'node_modules'] },
  ...tseslint.configs.strict,
  {
    plugins: { 'prefer-arrow-functions': preferArrow },
    rules: {
      'prefer-arrow-functions/prefer-arrow-functions': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      'no-magic-numbers': 'off',
    },
  },
)
