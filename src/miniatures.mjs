// A set of matching miniature product illustrations, in the same material as the main stack.
const images = {
  machine: `<path d="m10 46 30 16 30-16-30-16Z" fill="currentColor" opacity=".23"/>
    <path d="m10 44 30 16 30-16v6L40 66 10 50Z" fill="url(#machine-g)" opacity=".7"/>
    <path d="M10 34 40 18l30 16-30 16Z" fill="#102856" stroke="currentColor"/>
    <path d="M10 34v6l30 16 30-16v-6L40 50Z" fill="url(#machine-g)"/>
    <path d="M10 23 40 7l30 16-30 16Z" fill="url(#machine-g)" stroke="#c1ebff"/>
    <path d="M10 23v6l30 16 30-16v-6L40 39Z" fill="currentColor" opacity=".62"/>
    <path d="m29 23 11-6 11 6-11 6Z" fill="#defaff"/>`,
  chip: `<g stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M24 11v52m10-52v52m11-52v52m10-52v52M12 21h56M12 32h56M12 42h56M12 53h56"/></g>
    <rect x="18" y="16" width="44" height="44" rx="8" fill="url(#chip-g)" stroke="#e1dfff"/>
    <rect x="23" y="21" width="34" height="34" rx="5" fill="#191b55" stroke="currentColor"/>
    <rect x="29" y="27" width="22" height="22" rx="3" fill="url(#chip-g)" stroke="#d9daff"/>
    <path d="M34 32h9M34 32v5" stroke="#fff" stroke-width="2"/>`,
  meter: `<path d="M15 54a29 29 0 1 1 50 0L40 62Z" fill="url(#meter-g)" opacity=".17"/>
    <path d="M15 54a29 29 0 1 1 50 0" stroke="url(#meter-g)" stroke-width="6" stroke-linecap="round"/>
    <path d="M20 49a22 22 0 1 1 40 0" stroke="currentColor" stroke-width="4" stroke-dasharray="1.5 6.2"/>
    <path d="M36 41 59 20 44 47Z" fill="#cafbff"/>
    <circle cx="40" cy="44" r="6" fill="url(#meter-g)" stroke="#bdfafd" stroke-width="2"/>
    <path d="M32 59h16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`,
  scriptTile: `<rect x="16" y="10" width="55" height="42" rx="7" stroke="currentColor" fill="url(#scriptTile-g)" opacity=".47"/>
    <rect x="9" y="19" width="55" height="42" rx="6" stroke="url(#scriptTile-g)" stroke-width="2" fill="#10294b"/>
    <path d="M9 31h55" stroke="currentColor"/><circle cx="16" cy="25" r="1.5" fill="#d0edff"/><circle cx="22" cy="25" r="1.5" fill="currentColor"/>
    <path d="m21 39 8 7-8 7M35 53h14" stroke="url(#scriptTile-g)" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>`
};

export function miniatures() {
  return Object.fromEntries(Object.entries(images).map(([key, svg]) => [key, `<svg viewBox="0 0 80 72" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
    <defs><linearGradient id="${key}-g" x2=".8" y2="1"><stop stop-color="#e5f7ff"/><stop offset=".5" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity=".38"/></linearGradient></defs>
    ${svg}</svg>`]));
}
