import js from '@eslint/js'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    rules: {
      // TypeScript already reports unknown identifiers.
      'no-undef': 'off',
      // Bootstrap and shutdown logging go through the console on purpose.
      'no-console': 'off',
    },
  },
)
