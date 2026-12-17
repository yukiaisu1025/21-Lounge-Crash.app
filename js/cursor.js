// 独自マウスカーソル「紫×酒」：紫のカクテルが入ったグラス。グラスの縁の左上が指す位置。
// SVG を canvas で PNG にしてから CSS の cursor に設定する（ブラウザ間の互換性のため）。

const OUT = '#f6eaff';   // 外側の明るい縁取り（暗い背景でも見える）
const LINE = '#2a0a3d';

function glassSVG({ hover = false, size = 32 } = {}) {
  const liquor1 = hover ? '#ffb8f0' : '#e2b6ff';
  const liquor2 = hover ? '#c026d3' : '#7a1fd6';
  const tilt = hover ? 24 : 14;
  const spark = hover
    ? `<path d="M3 -3.5 L4 -0.5 L7 0.5 L4 1.5 L3 4.5 L2 1.5 L-1 0.5 L2 -0.5 Z" fill="#fff6c8" stroke="${LINE}" stroke-width=".6" transform="translate(23 4) scale(.9)"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="lq" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${liquor1}"/><stop offset="1" stop-color="${liquor2}"/>
    </linearGradient>
  </defs>
  <g transform="translate(3 3) rotate(${tilt})">
    <g stroke="${OUT}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="${OUT}">
      <path d="M0 0 L19 0 L9.5 10.5 Z"/>
      <path d="M9.5 10.5 L9.5 19" fill="none"/>
      <path d="M5 20 L14 20" fill="none"/>
    </g>
    <path d="M0 0 L19 0 L9.5 10.5 Z" fill="rgba(255,255,255,.22)" stroke="${LINE}" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M2.6 2.2 L16.4 2.2 L9.5 9.6 Z" fill="url(#lq)"/>
    <path d="M3.5 2.2 L9 2.2" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".85"/>
    <path d="M9.5 10.5 L9.5 19" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M5 20 L14 20" stroke="${LINE}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M13 -3.2 L16.2 3.6" stroke="${LINE}" stroke-width="1"/>
    <circle cx="13" cy="-3.2" r="2.3" fill="#ff3d8b" stroke="${LINE}" stroke-width="1"/>
    <circle cx="12.3" cy="-3.9" r=".7" fill="#fff" opacity=".8"/>
  </g>
  ${spark}
</svg>`;
}

function toPNG(svg, px) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = c.height = px;
        c.getContext('2d').drawImage(img, 0, 0, px, px);
        resolve(c.toDataURL('image/png'));
      } catch (e) { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

export async function installCursor() {
  if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) return;
  const [n1, n2, h1, h2] = await Promise.all([
    toPNG(glassSVG({}), 32), toPNG(glassSVG({ size: 64 }), 64),
    toPNG(glassSVG({ hover: true }), 32), toPNG(glassSVG({ hover: true, size: 64 }), 64),
  ]);
  if (!n1 || !h1) return;
  const rule = (a, b, fb) =>
    `cursor:url(${a}) 3 3, ${fb};cursor:-webkit-image-set(url(${a}) 1x, url(${b}) 2x) 3 3, ${fb};cursor:image-set(url(${a}) 1x, url(${b}) 2x) 3 3, ${fb};`;
  const st = document.createElement('style');
  st.textContent = `
    html, body, canvas, .layer, .panel { ${rule(n1, n2, 'auto')} }
    button, a, label, select, summary, [data-act], .clickable, input[type=range], .hot canvas { ${rule(h1, h2, 'pointer')} }
    button:disabled { ${rule(n1, n2, 'not-allowed')} }
  `;
  document.head.appendChild(st);
}

// 手帳などで使う小さなアイコン用
export function glassIcon(size = 28) { return glassSVG({ size }); }
