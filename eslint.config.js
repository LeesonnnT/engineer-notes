import vue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'
import layers from './tools/eslint-layers.js'
import noNativeTitle from './tools/eslint-no-native-title.js'

export default tseslint.config(
  { ignores: ['.nuxt*/**', '.data/**', '.output/**', 'dist/**', 'site*/**', 'content*/**'] },
  ...tseslint.configs.recommended,
  ...vue.configs['flat/essential'],
  { files: ['**/*.vue'], languageOptions: { parserOptions: { parser: tseslint.parser } } },
  {
    files: ['app/**/*.{ts,vue}'],
    plugins: { local: { rules: { ...layers.rules, ...noNativeTitle.rules } } },
    rules: {
      'local/layers': 'error',
      'local/no-native-title': 'error',
      'vue/multi-word-component-names': 'off',
    },
  },
)
