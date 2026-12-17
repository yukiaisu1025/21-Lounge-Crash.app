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

// 画質「高」で使う光のにじみ（ブルーム）。three 本体は上のファイルを共有する
const shareThree = {
  name: 'share-three',
  setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: './three.module.min.js', external: true }));
  },
};
await build({
  stdin: {
    contents: `export { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
export { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
export { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
export { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
export { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';`,
    resolveDir: '.',
  },
  bundle: true,
  format: 'esm',
  minify: true,
  outfile: 'vendor/three-post.min.js',
  legalComments: 'none',
  plugins: [shareThree],
  banner: { js: '/* three.js r187 post-processing — MIT License — https://threejs.org */' },
});
console.log('vendor/three-post.min.js written');
