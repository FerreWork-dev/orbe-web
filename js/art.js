'use strict';
/* Orbe — illustrations maison : logo, nom dessiné, avatars, produits, médailles. */

/* Symbole : un anneau or champagne et un satellite menthe en orbite. */
function mark(s = 32, anim = false) {
  const a = gid(), b = gid();
  return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true"><defs>
<linearGradient id="${a}" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#F2DED9"/><stop offset=".42" stop-color="#A8706A"/><stop offset="1" stop-color="#7E4F4B"/></linearGradient>
<radialGradient id="${b}"><stop offset="0" stop-color="#F3F6F1"/><stop offset=".45" stop-color="#6F7E6A"/><stop offset="1" stop-color="#6F7E6A" stop-opacity="0"/></radialGradient></defs>
<circle ${anim ? 'class="band" pathLength="100"' : ''} cx="24" cy="24" r="14.5" fill="none" stroke="url(#${a})" stroke-width="7" transform="rotate(-90 24 24)"/>
<path d="M13.6 17.2a12.8 12.8 0 0 1 8.6-5.4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/>
<g ${anim ? 'class="dot"' : ''}><circle cx="38.4" cy="9.6" r="6.4" fill="url(#${b})"/><circle cx="38.4" cy="9.6" r="2.9" fill="#D3DACD"/></g></svg>`;
}

/* Le nom ORBE, lettres dessinées au trait. */
function wordmark(h = 18) {
  const w = h * 3.7;
  return `<svg width="${w}" height="${h}" viewBox="-1.4 -1.4 74 22.8" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round" aria-label="Orbe">
<circle cx="10" cy="10" r="8.7"/><path d="M26 18.7V1.3h6.2a4.7 4.7 0 0 1 0 9.4H26M31.4 10.7l5.6 8"/>
<path d="M42.5 18.7V1.3h6a4.2 4.2 0 0 1 0 8.4h-6M42.5 9.7h7a4.5 4.5 0 0 1 0 9h-7z"/><path d="M68 1.3H58v17.4h10M58 10h8.4"/></svg>`;
}

const hue = n => { let h = 0; for (const c of String(n || '?')) h = (h * 31 + c.charCodeAt(0)) % 360; return (h + 250) % 360; };
function avatar(name, s = 44) {
  const n = String(name || '').trim();
  return `<span class="avt" style="--h:${hue(n || 'Orbe')};width:${s}px;height:${s}px;font-size:${Math.round(s * .42)}px">${n ? esc(n[0].toUpperCase()) : icf('user', Math.round(s * .5))}</span>`;
}

/* Avatar du coach : une petite orbe vivante. */
function corb(s = 44, talk = false) {
  return `<span class="corb ${talk ? 'talk' : ''}" style="width:${s}px;height:${s}px"><span class="cob">${ic("sparkles", Math.round(s * .42))}</span></span>`;
}

function starPath(cx, cy, R, r) {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r : R;
    d += (k ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(2) + ' ' + (cy + Math.sin(a) * q).toFixed(2);
  }
  return d + 'Z';
}

/* Produits de la boutique (viewBox 160 × 120). */
const PART = {
  box: () => `<svg viewBox="0 0 160 120" aria-hidden="true"><defs>
<linearGradient id="pbB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4A4252"/><stop offset=".5" stop-color="#6E6476"/><stop offset="1" stop-color="#3A333F"/></linearGradient>
<linearGradient id="pbR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2DED9"/><stop offset=".45" stop-color="#A8706A"/><stop offset="1" stop-color="#7E4F4B"/></linearGradient></defs>
<ellipse cx="80" cy="107" rx="54" ry="6" fill="#2A2530" opacity=".14"/>
<ellipse cx="80" cy="54" rx="48" ry="15" fill="#5A5260"/><ellipse cx="80" cy="55.5" rx="39" ry="10.5" fill="#2A2530"/>
<ellipse cx="80" cy="49" rx="15" ry="20" fill="none" stroke="url(#pbR)" stroke-width="7"/>
<path d="M69.5 37a15 20 0 0 1 8-8" stroke="#fff" stroke-opacity=".75" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M32 54a48 15 0 0 0 96 0v24a26 26 0 0 1-26 26H58a26 26 0 0 1-26-26z" fill="url(#pbB)"/>
<path d="M32 54a48 15 0 0 0 96 0" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.5"/>
<rect x="66" y="84" width="28" height="10" rx="5" fill="#6F7E6A" opacity=".22"/><rect x="71" y="87.3" width="18" height="3.4" rx="1.7" fill="#6F7E6A"/>
<path d="M40 70c0 12 6 22 18 28" stroke="#fff" stroke-opacity=".12" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,

  kit: () => `<svg viewBox="0 0 160 120" aria-hidden="true"><defs>
<linearGradient id="pkB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3F6F1" stop-opacity=".95"/><stop offset="1" stop-color="#A9B5A3" stop-opacity=".85"/></linearGradient>
<linearGradient id="pkC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#857B88"/><stop offset="1" stop-color="#A39AA5"/></linearGradient></defs>
<ellipse cx="80" cy="107" rx="56" ry="6" fill="#2A2530" opacity=".14"/>
<path d="M82 72l42-9 11 35-44 9z" fill="url(#pkC)"/><path d="M86 81l40-8.4M89 91l40-8.4" stroke="#fff" stroke-opacity=".2" stroke-width="2"/>
<path d="M124 63l11 35" stroke="#000" stroke-opacity=".2" stroke-width="3"/>
<rect x="44" y="42" width="34" height="63" rx="12" fill="url(#pkB)"/><rect x="47" y="88" width="28" height="14" rx="8" fill="#6F7E6A" opacity=".45"/>
<rect x="44" y="42" width="34" height="63" rx="12" fill="none" stroke="#fff" stroke-opacity=".5"/>
<rect x="50" y="60" width="22" height="24" rx="6" fill="#fff"/><circle cx="61" cy="72" r="5.6" fill="none" stroke="#A8706A" stroke-width="2.6"/>
<rect x="53" y="33" width="16" height="10" rx="3" fill="#4A4252"/>
<path d="M50 20h24a4 4 0 0 1 4 4v8H50a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4z" fill="#5A5260"/><path d="M78 23.5h8a3.2 3.2 0 0 1 0 6.4h-8z" fill="#4A4252"/>
<path d="M51 23h20" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>
<g fill="#D3DACD"><circle cx="95" cy="26.5" r="2.1" opacity=".9"/><circle cx="101" cy="21.5" r="1.6" opacity=".7"/><circle cx="102" cy="31" r="1.5" opacity=".7"/><circle cx="108" cy="26" r="1.2" opacity=".5"/><circle cx="113" cy="20" r="1" opacity=".4"/></g>
<path d="M50 50v40" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/></svg>`,

  case: () => `<svg viewBox="0 0 160 120" aria-hidden="true"><defs>
<linearGradient id="pcA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B98580"/><stop offset=".55" stop-color="#8E5A55"/><stop offset="1" stop-color="#5E3C39"/></linearGradient>
<linearGradient id="pcG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2DED9"/><stop offset="1" stop-color="#A8706A"/></linearGradient></defs>
<ellipse cx="80" cy="107" rx="58" ry="6" fill="#2A2530" opacity=".14"/>
<path d="M28 62c0-14 10-24 24-24h56c14 0 24 10 24 24v18c0 14-10 24-24 24H52c-14 0-24-10-24-24z" fill="url(#pcA)"/>
<path d="M28 65h104" stroke="#2A2530" stroke-opacity=".55" stroke-width="2.4"/>
<path d="M34 61c0-10 8-17 19-17h54c11 0 19 7 19 17" fill="none" stroke="#E6CFCA" stroke-opacity=".5" stroke-dasharray="3 3" stroke-width="1.4"/>
<path d="M34 71v7c0 11 8 19 19 19h54c11 0 19-8 19-19v-7" fill="none" stroke="#E6CFCA" stroke-opacity=".45" stroke-dasharray="3 3" stroke-width="1.4"/>
<rect x="69" y="57" width="22" height="15" rx="4.5" fill="url(#pcG)"/><rect x="76" y="62" width="8" height="5" rx="2.5" fill="#5E3C39" opacity=".6"/>
<circle cx="80" cy="85" r="7" fill="none" stroke="#2A2530" stroke-opacity=".35" stroke-width="3"/><circle cx="85.2" cy="79.8" r="1.6" fill="#2A2530" fill-opacity=".35"/>
<path d="M44 46c10-4 30-5 52-4" stroke="#fff" stroke-opacity=".22" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`,

  chm: () => `<svg viewBox="0 0 160 120" aria-hidden="true"><defs>
<linearGradient id="pmG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2DED9"/><stop offset="1" stop-color="#A8706A"/></linearGradient>
<linearGradient id="pmS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#857B88"/></linearGradient>
<linearGradient id="pmP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E6CFCA"/><stop offset="1" stop-color="#8E5A55"/></linearGradient>
<mask id="pmM"><rect width="160" height="120" fill="#fff"/><circle cx="87" cy="72" r="11" fill="#000"/></mask></defs>
<ellipse cx="80" cy="108" rx="50" ry="5" fill="#2A2530" opacity=".12"/>
<path d="M24 26c34 22 78 22 112 0" fill="none" stroke="url(#pmS)" stroke-width="2.4" stroke-dasharray="4 2.4" stroke-linecap="round"/>
<g fill="none" stroke-width="2.4"><circle cx="48" cy="40" r="3.4" stroke="url(#pmG)"/><circle cx="80" cy="43" r="3.4" stroke="url(#pmS)"/><circle cx="112" cy="40" r="3.4" stroke="url(#pmP)"/></g>
<path d="M48 43.4v8M80 46.4v12M112 43.4v10" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/>
<path d="${starPath(48, 68, 17, 7.2)}" fill="url(#pmG)" stroke="#fff" stroke-opacity=".5" stroke-linejoin="round"/>
<circle cx="80" cy="76" r="15" fill="url(#pmS)" mask="url(#pmM)"/>
<path d="M112 92c-1 0-1.6-.4-2.2-.8C101 85 96 80 96 73c0-5 3.6-8.6 8-8.6 3.2 0 5.8 1.8 8 4.6 2.2-2.8 4.8-4.6 8-4.6 4.4 0 8 3.6 8 8.6 0 7-5 12-13.8 18.2-.6.4-1.2.8-2.2.8z" fill="url(#pmP)"/>
<path d="M101 70.5a5 5 0 0 1 4.6-3" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round" fill="none"/></svg>`
};

/* Médaille (records, badges). */
function medal(c1, c2, icon, s = 64) {
  const id = 'md' + (c1 + c2).replace(/[^a-z0-9]/gi, '');
  return `<svg width="${s}" height="${s * 1.16}" viewBox="0 0 64 74" aria-hidden="true"><defs>
<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
<radialGradient id="${id}h" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<path d="M19 2h11l6 24H25z" fill="${c2}" opacity=".85"/><path d="M45 2H34l-6 24h11z" fill="${c1}"/>
<circle cx="32" cy="46" r="25" fill="url(#${id})"/><circle cx="32" cy="46" r="25" fill="url(#${id}h)"/>
<circle cx="32" cy="46" r="19.5" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.4" stroke-dasharray="2 3"/>
<svg x="19" y="33" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[icon] || ''}</svg></svg>`;
}
