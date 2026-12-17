import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      // Brand marks are tiny static PNGs served from /public; next/image
      // optimisation adds no value for them.
      '@next/next/no-img-element': 'off',
    },
  },
  {
    files: ['src/app/(marketing)/_components/three/**/*.{ts,tsx}'],
    rules: {
      // React Three Fiber scenes mutate Three.js objects (shader uniforms,
      // matrices, rotations) imperatively every frame by design.
      'react-hooks/immutability': 'off',
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    'next-env.d.ts',
    'src/app/(marketing)/_components/data/globeDots.ts',
  ]),
]);

export default eslintConfig;
