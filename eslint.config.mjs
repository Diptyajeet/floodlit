import next from 'eslint-config-next/core-web-vitals';
import ts from 'eslint-config-next/typescript';
const config = [{ ignores: ['.next/**', 'node_modules/**', 'logs/**', 'public/**', 'data/**', 'next-env.d.ts', 'test-results/**', 'playwright-report/**'] }, ...next, ...ts,
  { rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }], 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error',
    // These only prepare code for the React Compiler, which is not used here. Reading the browser once after load, and keeping the newest callback in a ref for the map, are deliberate.
    'react-hooks/set-state-in-effect': 'off', 'react-hooks/refs': 'off', 'react-hooks/purity': 'off', 'react-hooks/immutability': 'off', 'react-hooks/preserve-manual-memoization': 'off' } },
  { files: ['pipeline/**'], rules: { 'react-hooks/rules-of-hooks': 'off', 'import/no-anonymous-default-export': 'off' } },
  // The share picture is made in the browser from a blob, which next/image cannot optimise.
  { files: ['components/ui/Share.tsx'], rules: { '@next/next/no-img-element': 'off' } }];
export default config;
