// YUKIGROUP のロゴを assets/ に画像ファイルとして書き出す
import { writeFileSync } from 'node:fs';
import { logoSVG } from '../js/brand.js';
const files = {
  'assets/yukigroup-logo.svg': logoSVG({ layout: 'stack' }),
  'assets/yukigroup-logo-horizontal.svg': logoSVG({ layout: 'row' }),
  'assets/yukigroup-emblem.svg': logoSVG({ layout: 'emblem' }),
};
for (const [p, svg] of Object.entries(files)) {
  writeFileSync(p, svg.replace(/ class="[^"]*"/g, '') + '\n');
  console.log('wrote', p);
}
