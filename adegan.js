/* Gambar pembuka: pesisir Nias dengan rumah adat dan jaringan JTM. Warnanya mengikuti jam, diatur di style.css. */
const jamKini = ms => +new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hourCycle: "h23" }).format(ms);
export function waktuLangit(ms = Date.now()) {
  const j = jamKini(ms);
  return j >= 5 && j < 10 ? "pagi" : j >= 10 && j < 16 ? "siang" : j >= 16 && j < 19 ? "senja" : "malam";
}
export const jamDinding = (ms = Date.now()) => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" }).format(ms);

const rumah = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="g-atap" d="M0 70C16 48 26 4 38-32q12-16 24 0C74 4 84 48 100 70z"/><path class="g-dinding" d="M8 70h84v26H8z"/><path class="g-kaki" d="M14 96v28M32 96v28M50 96v28M68 96v28M86 96v28M14 124l18-28M68 124l18-28"/><path class="g-jendela" d="M20 77h14v11H20zM43 77h14v11H43zM66 77h14v11H66z"/></g>`;
const tiang = (x, y, s) => `<g class="g-tiang" transform="translate(${x} ${y}) scale(${s})"><path d="M0 2v250M-42 22h84M-30 50h60M-36 22v-13M0 22v-13M36 22v-13"/></g>`;
const jalur = a => { const x = a * 36, y = a ? 0 : -8; return `M-20 ${62 + y}Q90 ${108 + y} ${200 + x} ${38 + y}Q420 ${116 + y} ${610 + x * .85} ${58 + y}Q800 ${116 + y} ${960 + x * .7} ${82 + y}Q1100 ${122 + y} 1230 ${88 + y}`; };
const bintang = [[560, -120], [690, -20], [640, -170], [730, -70], [840, -140], [930, -60], [430, 20], [780, 10], [330, 40]];

export const adegan = `<svg class="adegan" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <g class="g-bintang">${bintang.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.6 : 2.4}"/>`).join("")}</g>
  <circle class="g-surya" cx="905" cy="150" r="44"/>
  <path class="g-bukit jauh" d="M0 190c120-92 210-96 330-34s210-26 330-8 150 42 240 42z"/>
  <path class="g-laut" d="M0 188h1200v112H0z"/>
  <path class="g-kilau" d="M826 206h158M852 221h106M878 236h54"/>
  <path class="g-bukit" d="M0 188c70-52 170-70 270-38s170 26 240 38z"/>
  <path class="g-darat" d="M0 226c210-40 430-30 650 4s370 22 550-12v82H0z"/>
  ${rumah(300, 102, .92)}${rumah(424, 124, .7)}${rumah(724, 130, .66)}
  <g class="g-kawat">${[-1, 0, 1].map(a => `<path d="${jalur(a)}"/>`).join("")}<path class="g-arus" pathLength="100" d="${jalur(0)}"/></g>
  ${tiang(200, 28, 1)}${tiang(610, 50, .85)}${tiang(960, 76, .7)}</svg>`;
