// three.js を1ファイルに圧縮して vendor/ に置く（オフライン動作・APK用）
import { build } from 'esbuild';
await build({
  entryPoints: ['node_modules/three/build/three.module.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  outfile: 'vendor/three.module.min.js',
  legalComments: 'none',
  banner: { js: '/* three.js r187 — MIT License — https://threejs.org */' },
});
console.log('vendor/three.module.min.js written');
