import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const out = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/public/images/store');
const GOLD = '#D4AF37', BLACK = '#0B0B0B';
const bg = (c1, c2) => `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
<linearGradient id="gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".3" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="800" height="800" fill="url(#bg)"/>`;
const lid = `<rect x="290" y="150" width="220" height="60" rx="10" fill="${GOLD}"/><rect x="290" y="150" width="220" height="14" rx="7" fill="#fff" opacity=".35"/>`;
function honey(label, size, tone = '#E8A317', bgc = ['#1a1a1a', '#0B0B0B']) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">${bg(...bgc)}
<ellipse cx="400" cy="680" rx="220" ry="26" fill="#000" opacity=".5"/>
${lid}<rect x="305" y="205" width="190" height="26" rx="6" fill="#b8932b"/>
<path d="M270 250 Q270 232 300 232 H500 Q530 232 530 250 V640 Q530 680 490 680 H310 Q270 680 270 640 Z" fill="${tone}"/>
<path d="M270 250 Q270 232 300 232 H500 Q530 232 530 250 V640 Q530 680 490 680 H310 Q270 680 270 640 Z" fill="url(#gl)"/>
<path d="M270 330 H530 V640 Q530 680 490 680 H310 Q270 680 270 640 Z" fill="#000" opacity=".12"/>
<rect x="315" y="360" width="170" height="230" rx="10" fill="#F9F9F9"/>
<rect x="315" y="360" width="170" height="8" fill="${GOLD}"/><rect x="315" y="582" width="170" height="8" fill="${GOLD}"/>
<text x="400" y="420" font-family="Georgia,serif" font-size="22" font-weight="700" fill="${BLACK}" text-anchor="middle" letter-spacing="2">PUNJAB NATURAL</text>
<line x1="350" y1="436" x2="450" y2="436" stroke="${GOLD}" stroke-width="2"/>
<text x="400" y="480" font-family="Georgia,serif" font-size="26" fill="${BLACK}" text-anchor="middle">${label}</text>
<text x="400" y="560" font-family="Georgia,serif" font-size="30" font-weight="700" fill="${GOLD}" text-anchor="middle">${size}</text></svg>`;
}
function butter(label, size, tone = '#F6E27A', bgc = ['#1a1a1a', '#0B0B0B']) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">${bg(...bgc)}
<ellipse cx="400" cy="640" rx="260" ry="30" fill="#000" opacity=".5"/>
<path d="M170 380 L400 300 L630 380 L630 600 L400 680 L170 600 Z" fill="${tone}"/>
<path d="M170 380 L400 300 L630 380 L400 460 Z" fill="#fff" opacity=".35"/>
<path d="M400 460 L630 380 L630 600 L400 680 Z" fill="#000" opacity=".12"/>
<path d="M170 380 L400 460 L400 680 L170 600 Z" fill="${tone}"/>
<path d="M190 470 L390 540 L390 650 L190 580 Z" fill="#F9F9F9"/>
<rect x="190" y="470" width="4" height="110" fill="${GOLD}" transform="skewY(19)" opacity="0"/>
<text x="290" y="558" font-family="Georgia,serif" font-size="20" font-weight="700" fill="${BLACK}" text-anchor="middle" transform="rotate(19 290 558)" letter-spacing="1">PUNJAB NATURAL</text>
<text x="290" y="590" font-family="Georgia,serif" font-size="19" fill="${BLACK}" text-anchor="middle" transform="rotate(19 290 590)">${label}</text>
<text x="290" y="624" font-family="Georgia,serif" font-size="24" font-weight="700" fill="${GOLD}" text-anchor="middle" transform="rotate(19 290 624)">${size}</text>
<path d="M170 380 L400 300 L630 380" fill="none" stroke="${GOLD}" stroke-width="3"/></svg>`;
}
function combo(label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">${bg('#1a1a1a', '#0B0B0B')}
<ellipse cx="400" cy="690" rx="300" ry="28" fill="#000" opacity=".5"/>
<g transform="translate(-90 20)"><rect x="290" y="250" width="180" height="46" rx="8" fill="${GOLD}"/><path d="M250 300 Q250 284 280 284 H480 Q510 284 510 300 V620 Q510 660 470 660 H290 Q250 660 250 620 Z" fill="#E8A317"/><path d="M250 300 Q250 284 280 284 H480 Q510 284 510 300 V620 Q510 660 470 660 H290 Q250 660 250 620 Z" fill="url(#gl)"/><rect x="290" y="400" width="140" height="170" rx="8" fill="#F9F9F9"/><text x="360" y="470" font-family="Georgia,serif" font-size="16" font-weight="700" text-anchor="middle" fill="${BLACK}">PUNJAB NATURAL</text><text x="360" y="505" font-family="Georgia,serif" font-size="18" text-anchor="middle" fill="${GOLD}">Honey</text></g>
<g transform="translate(150 190)"><path d="M40 190 L230 125 L420 190 L420 390 L230 455 L40 390 Z" fill="#F6E27A"/><path d="M40 190 L230 125 L420 190 L230 255 Z" fill="#fff" opacity=".35"/><path d="M230 255 L420 190 L420 390 L230 455 Z" fill="#000" opacity=".12"/><path d="M52 270 L222 330 L222 420 L52 360 Z" fill="#F9F9F9"/><text x="137" y="352" font-family="Georgia,serif" font-size="15" font-weight="700" text-anchor="middle" fill="${BLACK}" transform="rotate(19 137 352)">PUNJAB NATURAL</text><text x="137" y="378" font-family="Georgia,serif" font-size="16" text-anchor="middle" fill="${GOLD}" transform="rotate(19 137 378)">Butter</text></g>
<text x="400" y="750" font-family="Georgia,serif" font-size="26" text-anchor="middle" fill="${GOLD}" letter-spacing="3">${label}</text></svg>`;
}
function detail(kind, variant) {
  const honeyDetail = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">${bg('#2a2108', '#0B0B0B')}
<g fill="${GOLD}" opacity=".9">${Array.from({length:30},(_,i)=>{const x=80+(i%6)*120+(Math.floor(i/6)%2)*60,y=110+Math.floor(i/6)*130;return `<polygon points="${[0,1,2,3,4,5].map(k=>`${x+55*Math.cos(Math.PI/3*k+Math.PI/6)},${y+55*Math.sin(Math.PI/3*k+Math.PI/6)}`).join(' ')}" fill="none" stroke="${GOLD}" stroke-width="3" opacity="${0.25+((i*7)%10)/14}"/>`}).join('')}</g>
<path d="M300 0 Q310 220 400 300 Q490 220 500 0 Z" fill="#E8A317"/><ellipse cx="400" cy="560" rx="170" ry="60" fill="#E8A317"/><ellipse cx="400" cy="545" rx="170" ry="55" fill="#F5C242"/><ellipse cx="400" cy="535" rx="90" ry="22" fill="#fff" opacity=".25"/></svg>`;
  const butterDetail = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">${bg('#2a2410', '#0B0B0B')}
<ellipse cx="400" cy="610" rx="300" ry="40" fill="#000" opacity=".4"/>
<rect x="150" y="360" width="500" height="240" rx="26" fill="#F6E27A"/><rect x="150" y="360" width="500" height="60" rx="26" fill="#fff" opacity=".3"/>
<path d="M440 360 Q560 300 640 360 L600 395 Q540 355 470 395 Z" fill="#F9E98E"/><path d="M180 590 H640" stroke="${GOLD}" stroke-width="4"/></svg>`;
  return kind === 'honey' ? honeyDetail : butterDetail;
}
const files = {
  'honey-250.svg': honey('Pure Honey', '250g'),
  'honey-500.svg': honey('Pure Honey', '500g'),
  'honey-1kg.svg': honey('Pure Honey', '1kg'),
  'honey-detail.svg': detail('honey'),
  'wild-250.svg': honey('Wild Forest', '250g', '#B8741A'),
  'wild-500.svg': honey('Wild Forest', '500g', '#B8741A'),
  'acacia-250.svg': honey('Acacia', '250g', '#F2D16B'),
  'acacia-500.svg': honey('Acacia', '500g', '#F2D16B'),
  'butter-250.svg': butter('Organic Butter', '250g'),
  'butter-500.svg': butter('Organic Butter', '500g'),
  'butter-1kg.svg': butter('Organic Butter', '1kg'),
  'butter-detail.svg': detail('butter'),
  'ghee-250.svg': butter('Cultured Butter', '250g', '#F1D24F'),
  'ghee-500.svg': butter('Cultured Butter', '500g', '#F1D24F'),
  'combo-gold.svg': combo('THE GOLD DUO'),
  'combo-family.svg': combo('FAMILY HAMPER'),
  'hero.svg': combo('PURE NATURE'),
};
fs.mkdirSync(out, { recursive: true });
for (const [n, s] of Object.entries(files)) fs.writeFileSync(`${out}/${n}`, s);
console.log(Object.keys(files).length, 'images written to', out);
