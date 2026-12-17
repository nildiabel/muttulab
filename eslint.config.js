import expo from 'eslint-config-expo/flat.js'
import prettier from 'eslint-config-prettier'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['**/node_modules/**', '**/dist/**', '**/.expo/**', '**/expo-env.d.ts', 'tools/**']),
  { files: ['apps/api/**/*.ts'], extends: [tseslint.configs.recommended] },
  { files: ['apps/mobile/**/*.{ts,tsx,js}'], extends: [expo] },
  prettier,
])
