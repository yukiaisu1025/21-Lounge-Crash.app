// Web版のファイルを www/ にコピー（Capacitor の Android ビルド用）
import { cpSync, rmSync, mkdirSync } from 'node:fs';
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const p of ['index.html', 'css', 'js', 'vendor', 'icon.svg']) {
  cpSync(p, `www/${p}`, { recursive: true });
}
console.log('www/ ready');
