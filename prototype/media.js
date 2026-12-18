/* Our Roots prototype — generated placeholder art (SVG data URIs).
   ไม่มีไฟล์ภาพจริงในต้นแบบ: ภาพบุคคลและภาพฉากทั้งหมดวาดด้วย SVG เพื่อเลี่ยงปัญหา offline/CORS */
(function () {
  const enc = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/\s{2,}/g, ' ').trim());

  /* ---------- Portrait (cameo style, realistic heritage silhouette) ---------- */
  function portraitSVG(m) {
    const p = m.portrait || {};
    const skin = p.skin || '#e3b58f';
    const skinShade = p.skinShade || '#c9966f';
    const hair = p.hair || '#3a3029';
    const hairShade = p.hairShade || '#241d18';
    const outfit = p.outfit || '#355748';
    const outfitShade = p.outfitShade || '#263f33';
    const bg = p.bg || '#e2cfae';
    const bgDark = p.bgDark || '#c9b08a';
    const style = p.style || 'short';
    const child = !!p.child;
    const glasses = !!p.glasses;
    const mustache = !!p.mustache;
    const eyeY = child ? 104 : 102;
    const eyeR = child ? 4.6 : 3.8;

    let backHair = '';
    if (style === 'long' || style === 'pigtails') {
      backHair = `<path d="M56 92 C50 48 78 34 100 34 C124 34 150 48 143 92 L148 168 C132 180 68 180 52 168 Z" fill="${hairShade}"/>`;
    }
    if (style === 'pigtails') {
      backHair += `<circle cx="50" cy="112" r="17" fill="${hairShade}"/><circle cx="150" cy="112" r="17" fill="${hairShade}"/>`;
    }
    if (style === 'bun') {
      backHair = `<circle cx="100" cy="42" r="19" fill="${hairShade}"/>`;
    }
    if (style === 'curly') {
      backHair = `<g fill="${hairShade}"><circle cx="72" cy="70" r="20"/><circle cx="100" cy="54" r="24"/><circle cx="128" cy="70" r="20"/><circle cx="60" cy="92" r="14"/><circle cx="140" cy="92" r="14"/></g>`;
    }

    let frontHair = '';
    if (style === 'bald') {
      frontHair = `<path d="M61 100 C60 86 64 78 70 74 C67 86 68 94 69 102 Z" fill="${hair}"/><path d="M139 100 C140 86 136 78 130 74 C133 86 132 94 131 102 Z" fill="${hair}"/>`;
    } else if (style === 'short' || style === 'side' || style === 'curly') {
      const sweep = style === 'side'
        ? `<path d="M62 98 C58 64 80 46 102 46 C124 46 142 62 138 96 C132 82 118 70 98 70 C88 82 72 88 62 98 Z" fill="${hair}"/>`
        : `<path d="M61 100 C58 66 78 46 100 46 C124 46 142 66 139 98 C132 82 120 72 100 72 C82 72 68 82 61 100 Z" fill="${hair}"/>`;
      frontHair = sweep + `<path d="M100 48 C114 50 126 60 132 76 C122 66 112 62 100 60 Z" fill="${hairShade}" opacity=".45"/>`;
    } else {
      /* bun / long / pigtails: hair cap + centre parting */
      frontHair = `<path d="M61 100 C58 64 78 46 100 46 C124 46 142 66 139 98 C134 82 122 72 100 76 C80 72 68 82 61 100 Z" fill="${hair}"/>
        <path d="M100 48 C110 50 122 58 130 74 C122 64 112 60 100 62 Z" fill="${hairShade}" opacity=".4"/>`;
    }

    const glassesSvg = glasses ? `
      <g fill="none" stroke="#3c3228" stroke-width="2.4" opacity=".9">
        <rect x="70" y="${eyeY - 9}" width="25" height="19" rx="8"/>
        <rect x="105" y="${eyeY - 9}" width="25" height="19" rx="8"/>
        <path d="M95 ${eyeY - 1} h10 M70 ${eyeY - 2} L61 ${eyeY - 5} M130 ${eyeY - 2} L139 ${eyeY - 5}"/>
      </g>` : '';

    const mustacheSvg = mustache ? `
      <path d="M87 ${126} C93 ${121} 107 ${121} 113 ${126} C107 ${129} 101 ${127} 100 ${128} C99 ${127} 93 ${129} 87 ${126} Z" fill="${hairShade}" opacity=".85"/>` : '';

    const mouth = child
      ? `<path d="M92 131 Q100 139 108 131" fill="none" stroke="#9c5a4a" stroke-width="2.8" stroke-linecap="round"/>`
      : `<path d="M91 130 Q100 136 109 130" fill="none" stroke="#9c5a4a" stroke-width="2.6" stroke-linecap="round"/>`;

    const collar = `
      <path d="M82 179 L100 201 L118 179 L110 174 L100 186 L90 174 Z" fill="#fff8ea" opacity=".9"/>
      <path d="M100 201 L107 240 L93 240 Z" fill="${outfitShade}"/>`;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">
        <defs>
          <radialGradient id="b" cx="50%" cy="36%" r="78%">
            <stop offset="0" stop-color="#fbf5e8"/><stop offset=".55" stop-color="${bg}"/><stop offset="1" stop-color="${bgDark}"/>
          </radialGradient>
          <linearGradient id="c" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="${outfit}"/><stop offset="1" stop-color="${outfitShade}"/>
          </linearGradient>
          <radialGradient id="v" cx="50%" cy="45%" r="72%">
            <stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1c10" stop-opacity=".28"/>
          </radialGradient>
        </defs>
        <rect width="200" height="240" fill="url(#b)"/>
        <ellipse cx="100" cy="116" rx="80" ry="96" fill="#fffaf0" opacity=".35"/>
        ${backHair}
        <path d="M20 240 C26 198 60 176 100 176 C140 176 174 198 180 240 Z" fill="url(#c)"/>
        ${collar}
        <path d="M85 144 h30 v28 c0 9 -30 9 -30 0 Z" fill="${skinShade}"/>
        <ellipse cx="59" cy="108" rx="7" ry="10" fill="${skin}"/>
        <ellipse cx="141" cy="108" rx="7" ry="10" fill="${skin}"/>
        <path d="M62 98 C62 66 80 52 100 52 C120 52 138 66 138 98 C138 132 122 154 100 154 C78 154 62 132 62 98 Z" fill="${skin}"/>
        <path d="M119 62 C130 72 135 88 134 104 C133 124 124 140 110 148 C126 144 138 128 138 104 C138 84 132 70 119 62 Z" fill="${skinShade}" opacity=".35"/>
        <ellipse cx="79" cy="118" rx="9" ry="5" fill="#d9806a" opacity=".2"/>
        <ellipse cx="121" cy="118" rx="9" ry="5" fill="#d9806a" opacity=".2"/>
        <path d="M74 ${eyeY - 15} Q82 ${eyeY - 20} 90 ${eyeY - 15}" fill="none" stroke="${hairShade}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M110 ${eyeY - 15} Q118 ${eyeY - 20} 126 ${eyeY - 15}" fill="none" stroke="${hairShade}" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse cx="82" cy="${eyeY}" rx="${eyeR}" ry="${eyeR * 0.86}" fill="#2f2620"/>
        <ellipse cx="118" cy="${eyeY}" rx="${eyeR}" ry="${eyeR * 0.86}" fill="#2f2620"/>
        <circle cx="83.4" cy="${eyeY - 1.4}" r="1.1" fill="#fff" opacity=".8"/>
        <circle cx="119.4" cy="${eyeY - 1.4}" r="1.1" fill="#fff" opacity=".8"/>
        <path d="M100 108 Q97 119 101 122" fill="none" stroke="${skinShade}" stroke-width="2" stroke-linecap="round" opacity=".8"/>
        ${mouth}
        ${mustacheSvg}
        ${frontHair}
        ${glassesSvg}
        <rect width="200" height="240" fill="url(#v)"/>
      </svg>`;
    return enc(svg);
  }

  /* ---------- Scenic placeholder images ---------- */
  const PALETTES = {
    morning: { skyTop: '#f6e6c4', skyBot: '#f0c78f', sun: '#fff3d1', far: '#cb9a72', mid: '#a06e51', near: '#5a4234', ground: '#8a6a4b', water: '#d9c39c', roof: '#8a4a3a', wall: '#e9d8b8' },
    dusk:    { skyTop: '#f0cf9f', skyBot: '#d9926a', sun: '#ffe6b0', far: '#a86a55', mid: '#7c4b40', near: '#3f2d2a', ground: '#6e4c3a', water: '#c98c63', roof: '#5d2f2a', wall: '#e2c39c' },
    green:   { skyTop: '#e8ecd2', skyBot: '#c9d6ad', sun: '#fbf4d8', far: '#9db184', mid: '#6f8f62', near: '#3f5a40', ground: '#7c945e', water: '#b9cdb0', roof: '#7a4a36', wall: '#eadfc4' },
    mist:    { skyTop: '#e9e4d6', skyBot: '#cfc6b1', sun: '#fbf5e3', far: '#a9a08d', mid: '#7d7767', near: '#4a473d', ground: '#8b836f', water: '#c8c2b2', roof: '#6c4a3c', wall: '#e7dcc6' },
    kitchen: { skyTop: '#f3ddb8', skyBot: '#e3bd8c', sun: '#fff1cf', far: '#b98a62', mid: '#8d6146', near: '#4a3428', ground: '#8f6a4c', water: '#d9b98e', roof: '#8a4a35', wall: '#f0dcb8' }
  };

  function tree(cx, baseY, scale, colors) {
    const { trunk, leaf1, leaf2 } = colors;
    return `<g transform="translate(${cx} ${baseY}) scale(${scale})">
      <rect x="-7" y="-62" width="14" height="64" rx="4" fill="${trunk}"/>
      <circle cx="0" cy="-92" r="38" fill="${leaf1}"/>
      <circle cx="-26" cy="-70" r="26" fill="${leaf2}"/>
      <circle cx="27" cy="-72" r="27" fill="${leaf2}"/>
      <circle cx="2" cy="-116" r="24" fill="${leaf1}"/>
    </g>`;
  }

  function birds(x, y, c = '#5d4a3a') {
    return `<g fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity=".55">
      <path d="M${x} ${y} q6 -6 12 0 q6 -6 12 0"/>
      <path d="M${x + 34} ${y + 12} q5 -5 10 0 q5 -5 10 0"/>
    </g>`;
  }

  function motifArt(motif, p) {
    const sun = `<circle cx="300" cy="72" r="34" fill="${p.sun}" opacity=".9"/><circle cx="300" cy="72" r="58" fill="${p.sun}" opacity=".22"/>`;
    const far = `<path d="M0 190 C70 150 120 170 180 156 C250 140 320 170 400 150 L400 300 L0 300 Z" fill="${p.far}" opacity=".75"/>`;
    const mid = `<path d="M0 220 C90 190 170 210 240 200 C310 190 360 205 400 196 L400 300 L0 300 Z" fill="${p.mid}" opacity=".8"/>`;
    const ground = `<rect y="238" width="400" height="62" fill="${p.ground}"/>`;

    if (motif === 'house') {
      return `${sun}${far}${mid}${ground}
        ${tree(66, 250, 1.05, { trunk: p.near, leaf1: p.mid, leaf2: p.far })}
        ${tree(342, 246, 0.85, { trunk: p.near, leaf1: p.mid, leaf2: p.green || p.far })}
        <g transform="translate(200 244)">
          <rect x="-16" y="-6" width="10" height="42" fill="${p.near}"/><rect x="66" y="-6" width="10" height="42" fill="${p.near}"/>
          <rect x="-78" y="-68" width="156" height="66" fill="${p.wall}"/>
          <path d="M-100 -64 L0 -124 L100 -64 Z" fill="${p.roof}"/>
          <path d="M-100 -64 L0 -124 L100 -64 L88 -64 L0 -114 L-88 -64 Z" fill="${p.near}" opacity=".35"/>
          <rect x="-14" y="-42" width="30" height="40" fill="${p.roof}"/>
          <rect x="-60" y="-46" width="28" height="26" fill="#ffd98a"/><path d="M-60 -33 h28 M-46 -46 v26" stroke="${p.roof}" stroke-width="3"/>
          <rect x="34" y="-46" width="28" height="26" fill="#ffd98a"/><path d="M34 -33 h28 M48 -46 v26" stroke="${p.roof}" stroke-width="3"/>
        </g>
        <path d="M120 284 q40 -14 80 0 q40 14 80 0" fill="none" stroke="${p.water}" stroke-width="4" opacity=".6"/>
        ${birds(110, 80)}`;
    }
    if (motif === 'garden') {
      return `${sun}${far}${mid}${ground}
        ${tree(86, 262, 1.3, { trunk: p.near, leaf1: p.mid, leaf2: p.far })}
        ${tree(330, 250, 0.8, { trunk: p.near, leaf1: p.mid, leaf2: p.far })}
        <g transform="translate(212 236)">
          <rect x="-54" y="-10" width="108" height="8" rx="3" fill="${p.near}"/>
          <rect x="-58" y="-34" width="116" height="7" rx="3" fill="${p.near}"/>
          <rect x="-46" y="-10" width="6" height="26" fill="${p.near}"/><rect x="40" y="-10" width="6" height="26" fill="${p.near}"/>
          <rect x="-48" y="-34" width="6" height="26" fill="${p.near}"/><rect x="42" y="-34" width="6" height="26" fill="${p.near}"/>
        </g>
        ${[[150, 270, '#d97a6c'], [262, 276, '#e9b45c'], [300, 268, '#d97a6c'], [172, 282, '#f0d27a']].map(([x, y, c]) =>
          `<circle cx="${x}" cy="${y}" r="5" fill="${c}"/><path d="M${x} ${y + 5} v9" stroke="${p.near}" stroke-width="2"/>`).join('')}
        ${birds(300, 90, '#4c5a3c')}`;
    }
    if (motif === 'kitchen') {
      return `<rect width="400" height="300" fill="${p.skyTop}"/>
        <rect y="168" width="400" height="132" fill="${p.mid}"/>
        <rect y="160" width="400" height="12" fill="${p.near}"/>
        <g opacity=".5">
          <rect x="40" y="40" width="90" height="64" rx="6" fill="${p.skyBot}"/><path d="M85 40 v64 M40 72 h90" stroke="${p.near}" stroke-width="4"/>
          <rect x="262" y="34" width="100" height="70" rx="6" fill="${p.skyBot}"/><path d="M312 34 v70 M262 69 h100" stroke="${p.near}" stroke-width="4"/>
        </g>
        <g stroke="${p.near}" stroke-width="4" stroke-linecap="round" opacity=".8">
          <path d="M150 28 v26 M170 28 v18 M190 28 v24"/>
          <circle cx="150" cy="64" r="10" fill="${p.far}"/><path d="M170 52 l-8 20 h16 Z" fill="${p.far}"/><ellipse cx="190" cy="66" rx="12" ry="8" fill="${p.far}"/>
        </g>
        <rect x="30" y="204" width="340" height="18" rx="4" fill="${p.near}"/>
        <rect x="52" y="222" width="12" height="58" fill="${p.near}"/><rect x="336" y="222" width="12" height="58" fill="${p.near}"/>
        <g transform="translate(120 204)">
          <ellipse cx="0" cy="-26" rx="46" ry="28" fill="${p.far}"/>
          <ellipse cx="0" cy="-52" rx="46" ry="10" fill="${p.near}" opacity=".8"/>
          <circle cx="0" cy="-62" r="8" fill="${p.near}"/>
        </g>
        <g fill="none" stroke="#fff8ea" stroke-width="5" stroke-linecap="round" opacity=".7">
          <path d="M112 132 q-8 -14 0 -26 q8 -12 0 -22"/><path d="M126 134 q8 -12 0 -24"/>
        </g>
        <g transform="translate(238 204)">
          <path d="M-34 0 h68 l-8 -28 h-52 Z" fill="${p.wall}"/><ellipse cx="0" cy="-28" rx="26" ry="7" fill="#e9c98c"/>
          <circle cx="-8" cy="-34" r="7" fill="#d9a05c"/><circle cx="9" cy="-33" r="6" fill="#c98749"/>
        </g>
        <g transform="translate(312 204)">
          <rect x="-22" y="-46" width="44" height="46" rx="6" fill="${p.roof}"/>
          <path d="M-30 -46 h60 l-8 -10 h-44 Z" fill="${p.near}"/>
        </g>`;
    }
    if (motif === 'river') {
      return `${sun}${far}${mid}${ground}
        <rect y="206" width="400" height="94" fill="${p.water}" opacity=".85"/>
        <path d="M0 230 q50 -8 100 0 t100 0 t100 0 t100 0" fill="none" stroke="#fff" stroke-width="3" opacity=".35"/>
        <path d="M0 254 q60 8 120 0 t120 0 t160 0" fill="none" stroke="${p.near}" stroke-width="3" opacity=".25"/>
        ${tree(60, 214, 0.9, { trunk: p.near, leaf1: p.mid, leaf2: p.far })}
        ${tree(352, 212, 0.75, { trunk: p.near, leaf1: p.mid, leaf2: p.far })}
        <g transform="translate(200 246)">
          <path d="M-72 0 Q0 30 72 0 L54 -6 H-54 Z" fill="${p.near}"/>
          <rect x="-4" y="-62" width="6" height="58" fill="${p.near}"/>
          <path d="M2 -60 L52 -16 L2 -16 Z" fill="${p.wall}"/>
          <path d="M-8 -20 h26 v16 h-26 Z" fill="${p.roof}"/>
          <circle cx="34" cy="-16" r="7" fill="${p.near}"/>
        </g>
        ${birds(90, 86)}`;
    }
    /* temple */
    return `${sun}${far}${mid}${ground}
      ${tree(70, 250, 1, { trunk: p.near, leaf1: p.mid, leaf2: p.far })}
      ${tree(340, 252, 0.85, { trunk: p.near, leaf1: p.mid, leaf2: p.far })}
      <g transform="translate(200 248)">
        <rect x="-92" y="-16" width="184" height="16" fill="${p.wall}"/>
        <path d="M-100 -16 L0 -52 L100 -16 Z" fill="${p.roof}"/>
        <path d="M-100 -16 Q0 -34 100 -16" fill="none" stroke="${p.near}" stroke-width="5"/>
        <rect x="-50" y="-96" width="100" height="44" fill="${p.wall}"/>
        <path d="M-64 -96 L0 -132 L64 -96 Z" fill="${p.roof}"/>
        <path d="M-70 -96 Q0 -112 70 -96" fill="none" stroke="${p.near}" stroke-width="4"/>
        <path d="M-12 -132 h24 l-6 -46 h-12 Z" fill="${p.sun}"/>
        <path d="M0 -178 v-22" stroke="${p.near}" stroke-width="4"/><circle cx="0" cy="-204" r="6" fill="${p.sun}"/>
        <rect x="-16" y="-44" width="32" height="28" fill="${p.near}"/>
      </g>
      ${birds(120, 76)}`;
  }

  function scenicSVG(paletteId, motif) {
    const p = PALETTES[paletteId] || PALETTES.morning;
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="${p.skyTop}"/><stop offset="1" stop-color="${p.skyBot}"/>
          </linearGradient>
          <radialGradient id="g" cx="50%" cy="50%" r="75%">
            <stop offset=".55" stop-color="#2a1a0c" stop-opacity="0"/><stop offset="1" stop-color="#2a1a0c" stop-opacity=".34"/>
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill="url(#s)"/>
        ${motifArt(motif || 'house', p)}
        <rect width="400" height="300" fill="url(#g)"/>
      </svg>`;
    return enc(svg);
  }

  window.ProtoArt = { portraitSVG, scenicSVG, PALETTES };
})();
