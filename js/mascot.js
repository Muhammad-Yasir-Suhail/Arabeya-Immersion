// Jamal (جمل, "camel") — the app's mascot (an original camel drawing, SVG).
// fox(pose, size): pose = 'happy' | 'wave' | 'cheer' | 'think' | 'sleep' | 'head' | 'study'
// (the function keeps the name fox() so every page can call it the same way as in the other apps)
const C = { o: '#d9a066', od: '#b5793f', cr: '#f7e6c8', w: '#ffffff', dk: '#3a2a22', ear: '#f0c493', blush: '#f29a7e', scarf: '#1f7a6d', stripe: '#d94f3d' };

const arm = (cx, cy, rot) => `<ellipse cx="${cx}" cy="${cy}" rx="8.5" ry="15" fill="${C.o}" transform="rotate(${rot} ${cx} ${cy})"/><ellipse cx="${cx + Math.sin(-rot * Math.PI / 180) * 11}" cy="${cy + Math.cos(rot * Math.PI / 180) * 11}" rx="6" ry="5" fill="${C.od}"/>`;
const star = (x, y, s = 1) => `<path fill="#ffc53d" transform="translate(${x} ${y}) scale(${s})" d="M0 -9 L2.4 -2.4 L9 0 L2.4 2.4 L0 9 L-2.4 2.4 L-9 0 L-2.4 -2.4 Z"/>`;

function eyes(pose) {
  if (pose === 'sleep') return `<path d="M72 84 Q80 90 88 84 M112 84 Q120 90 128 84" stroke="${C.dk}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  if (pose === 'cheer') return `<path d="M72 86 Q80 77 88 86 M112 86 Q120 77 128 86" stroke="${C.dk}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  const look = pose === 'think' ? 2 : 0;
  // big gentle eyes with a heavy upper lid and long lashes — the camel look
  return `<ellipse cx="${80 + look}" cy="${84 - look}" rx="6.5" ry="8" fill="${C.dk}"/><ellipse cx="${120 + look}" cy="${84 - look}" rx="6.5" ry="8" fill="${C.dk}"/>
    <circle cx="${82.5 + look}" cy="${81 - look}" r="2.3" fill="#fff"/><circle cx="${122.5 + look}" cy="${81 - look}" r="2.3" fill="#fff"/>
    <path d="M71 79 Q80 72 89 79" stroke="${C.od}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M111 79 Q120 72 129 79" stroke="${C.od}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M71 79 l-4 -4 M74 76 l-2 -5 M129 79 l4 -4 M126 76 l2 -5" stroke="${C.dk}" stroke-width="2" stroke-linecap="round"/>`;
}
function mouth(pose) {
  if (pose === 'cheer') return `<path d="M90 121 Q100 136 110 121 Z" fill="${C.dk}"/><path d="M94 126 Q100 132 106 126 Q100 124 94 126 Z" fill="#ff7b74"/>`;
  if (pose === 'sleep') return `<path d="M94 123 Q100 126 106 123" stroke="${C.dk}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  if (pose === 'think') return `<path d="M93 124 Q100 122 107 124" stroke="${C.dk}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
  return `<path d="M100 117 L100 121 M88 121 Q100 130 112 121" stroke="${C.dk}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
}
function head(pose) {
  const ear = (x, r) => `<ellipse cx="${x}" cy="62" rx="10" ry="16" fill="${C.o}" transform="rotate(${r} ${x} 62)"/><ellipse cx="${x}" cy="63" rx="5" ry="10" fill="${C.ear}" transform="rotate(${r} ${x} 63)"/>`;
  return `${ear(60, -38)}${ear(140, 38)}
    <path fill="${C.o}" d="M60 82 C60 56 78 44 100 44 C122 44 140 56 140 82 C140 94 137 102 133 108 L67 108 C63 102 60 94 60 82 Z"/>
    <path fill="${C.od}" d="M86 50 Q90 34 99 42 Q105 30 113 45 Q119 40 118 52 Q108 45 100 51 Q92 45 86 50 Z"/>
    <ellipse cx="100" cy="113" rx="33" ry="22" fill="${C.cr}"/>
    ${eyes(pose)}
    <ellipse cx="67" cy="99" rx="7" ry="4" fill="${C.blush}" opacity=".55"/><ellipse cx="133" cy="99" rx="7" ry="4" fill="${C.blush}" opacity=".55"/>
    <path d="M86 106 q4 -4 8 0 M106 106 q4 -4 8 0" stroke="${C.dk}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${mouth(pose)}`;
}

export function fox(pose = 'happy', size = 120, label = 'Jamal the camel') {
  if (pose === 'head') {
    return `<svg class="fox" width="${size}" height="${size * .78}" viewBox="32 18 136 128" role="img" aria-label="${label}">${head('happy')}</svg>`;
  }
  const armsFor = {
    happy: arm(72, 156, 18) + arm(128, 156, -18),
    sleep: arm(74, 158, 22) + arm(126, 158, -22),
    wave: arm(72, 156, 18) + arm(141, 118, -145),
    cheer: arm(60, 120, 145) + arm(140, 120, -145),
    think: arm(72, 156, 18) + arm(117, 132, -150),
    study: arm(78, 156, 40) + arm(122, 156, -40),
  };
  const extra = {
    wave: `<path d="M158 96 q6 -4 4 -12 M164 106 q8 -3 8 -11" stroke="${C.od}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    cheer: star(40, 70, 1.1) + star(165, 62, .9) + star(172, 140, .7) + star(28, 130, .7),
    think: `<circle cx="160" cy="44" r="17" fill="#fff" stroke="#e6dcd0" stroke-width="2"/><circle cx="146" cy="66" r="4" fill="#fff" stroke="#e6dcd0" stroke-width="2"/><text x="160" y="52" text-anchor="middle" font-size="22" font-weight="800" fill="${C.od}" font-family="Georgia,serif">؟</text>`,
    sleep: `<text x="150" y="46" font-size="20" font-weight="800" fill="${C.od}" font-family="Georgia,serif">z</text><text x="166" y="30" font-size="15" font-weight="800" fill="${C.od}" font-family="Georgia,serif" opacity=".7">z</text>`,
    study: `<path d="M70 162 L100 170 L130 162 L130 184 L100 192 L70 184 Z" fill="#fff" stroke="${C.dk}" stroke-width="2"/><path d="M100 170 L100 192" stroke="${C.dk}" stroke-width="2"/><text x="85" y="185" font-size="13" text-anchor="middle" fill="${C.scarf}" font-family="serif">ع</text><text x="115" y="185" font-size="13" text-anchor="middle" fill="${C.scarf}" font-family="serif">ب</text>`,
  }[pose] || '';
  const tilt = pose === 'sleep' ? 'rotate(-7 100 100)' : pose === 'think' ? 'rotate(4 100 100)' : '';
  return `<svg class="fox fox-${pose}" width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="${label}">
    <path fill="${C.o}" d="M112 134 C116 100 160 96 170 132 C172 142 160 148 140 146 Z"/>
    <path fill="${C.od}" d="M128 108 C140 98 158 104 164 118 C152 110 140 108 128 108 Z" opacity=".5"/>
    <path d="M150 168 Q174 170 176 150" stroke="${C.od}" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="176" cy="146" rx="5" ry="8" fill="${C.dk}" opacity=".75"/>
    <ellipse cx="84" cy="188" rx="14" ry="7" fill="${C.od}"/><ellipse cx="116" cy="188" rx="14" ry="7" fill="${C.od}"/>
    <path fill="${C.o}" d="M66 152 C62 130 78 120 100 120 C122 120 138 130 134 152 C132 174 118 188 100 188 C82 188 68 174 66 152 Z"/>
    <ellipse cx="100" cy="161" rx="20" ry="22" fill="${C.cr}"/>
    <path fill="${C.scarf}" d="M73 122 Q100 135 127 122 L129 132 Q100 146 71 132 Z"/><path d="M74 127 Q100 140 126 127" stroke="${C.stripe}" stroke-width="2.5" fill="none"/>
    <path fill="${C.scarf}" d="M110 134 L124 154 L113 152 Z"/><path d="M118 146 l3 4 M114 150 l3 3" stroke="${C.stripe}" stroke-width="2"/>
    ${pose === 'study' ? '' : armsFor[pose] || armsFor.happy}
    <g transform="${tilt}">${head(pose)}</g>
    ${pose === 'study' ? armsFor.study : ''}
    ${extra}
  </svg>`;
}

/** Small brand mark: the camel head on a teal disc */
export function foxMark(size = 42) {
  return `<svg class="brand-mark" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="${C.scarf}"/>
    <g transform="translate(50 52) scale(.6) translate(-100 -86)">${head('happy').replaceAll(C.o, '#f3c58e').replaceAll(C.cr, '#fff1da').replaceAll(C.ear, '#e8a86a')}</g></svg>`;
}
