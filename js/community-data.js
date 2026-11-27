// Community on the map. Members are placed per city (privacy + clean clustering).
// city: key in CITIES. type: 'person' | 'project' (startup/company/protocol). img: path or URL (96x96 webp ideal),
// omit for initials. featured: shown first in the city pin stack.
// desc: longer text for the detail view. links: { website, x, github, telegram, discord, linkedin, docs } (url = website fallback, '#' = none).
// City position: lat/lon (auto-projected) or x/y in map viewBox units (1237x636) to fine-tune.
// PLACEHOLDER DATA – CZ project logos real (cities/taglines guessed); person pics = MonkeDAO SMB; people without img get a pixel identicon.
window.CITIES = {
  prague:     { name: 'Prague',     lat: 50.08, lon: 14.42 },
  brno:       { name: 'Brno',       lat: 49.19, lon: 16.61 },
  ostrava:    { name: 'Ostrava',    lat: 49.82, lon: 18.26 },
  plzen:      { name: 'Plzeň',      lat: 49.75, lon: 13.38 },
  olomouc:    { name: 'Olomouc',    lat: 49.59, lon: 17.25 },
  bratislava: { name: 'Bratislava', lat: 48.15, lon: 17.11 },
  zilina:     { name: 'Žilina',     lat: 49.22, lon: 18.74 },
  kosice:     { name: 'Košice',     lat: 48.72, lon: 21.26 }
};

window.COMMUNITY = [
  { name: 'Tropic Square', type: 'project', city: 'prague', tagline: 'Open-source secure chip', desc: 'Building TROPIC01, the first auditable, open-architecture secure element chip.', links: { website: 'https://tropicsquare.com', x: 'https://x.com/tropicsquare', github: 'https://github.com/tropicsquare' }, img: 'assets/images/projects/tropicsquare.svg', featured: true },
  { name: 'Trezor', type: 'project', city: 'prague', tagline: 'Hardware wallets', desc: 'The original hardware wallet, built in Prague. Open-source, self-custody first.', links: { website: 'https://trezor.io', x: 'https://x.com/Trezor', github: 'https://github.com/trezor' }, img: 'assets/images/projects/trezor.jpg', featured: true },
  { name: 'RockawayX', type: 'project', city: 'prague', tagline: 'Venture & infra', desc: 'Venture fund and infrastructure provider backing crypto founders.', links: { website: 'https://rockawayx.com', x: 'https://x.com/Rockaway_X' }, img: 'assets/images/projects/rockawayx.jpg' },
  { name: 'Confirmo', type: 'project', city: 'prague', tagline: 'Crypto payments', desc: 'Crypto payment gateway for merchants and payouts.', links: { website: 'https://confirmo.net', x: 'https://x.com/confirmo_net' }, img: 'assets/images/projects/confirmo.png' },
  { name: 'Accretion', type: 'project', city: 'prague', tagline: 'Solana infra & security', url: '#', img: 'assets/images/projects/accretion.jpg' },
  { name: 'Bybit EU', type: 'project', city: 'prague', tagline: 'Exchange', desc: 'Regulated crypto exchange for the European market.', links: { website: 'https://www.bybit.eu' }, img: 'assets/images/projects/bybit.svg' },
  { name: 'Marinade', type: 'project', city: 'prague', tagline: 'Liquid staking', desc: 'Liquid staking protocol on Solana. Stake SOL, get mSOL, stay liquid.', links: { website: 'https://marinade.finance', x: 'https://x.com/MarinadeFinance', github: 'https://github.com/marinade-finance' }, img: 'assets/images/projects/marinade.jpg' },
  { name: 'Carbium', type: 'project', city: 'prague', tagline: 'Solana infrastructure', url: '#', img: 'assets/images/projects/carbium.svg' },
  { name: 'Ownit', type: 'project', city: 'prague', tagline: 'Onchain ownership', url: '#', img: 'assets/images/projects/ownit.svg' },
  { name: 'Pepe Agency', type: 'project', city: 'prague', tagline: 'Web3 marketing', url: '#', img: 'assets/images/projects/pepeagency.jpg' },
  { name: 'Token Ventures', type: 'project', city: 'prague', tagline: 'Tokenization', url: '#', img: 'assets/images/projects/tokenventures.png' },
  { name: 'Codespect', type: 'project', city: 'brno', tagline: 'Smart contract security', url: '#', img: 'assets/images/projects/codespect.jpg', featured: true },
  { name: 'MitonC', type: 'project', city: 'brno', tagline: 'Blockchain dev studio', url: '#', img: 'assets/images/projects/mitonc.jpg' },
  { name: 'NodeMonster', type: 'project', city: 'ostrava', tagline: 'Node infrastructure', url: '#', img: 'assets/images/projects/nodemonster.jpg' },

  { name: 'Jana Nováková', type: 'person', city: 'prague', tagline: 'Rust dev, Anchor wizard', url: '#', featured: true },
  { name: 'Petr Svoboda', type: 'person', city: 'prague', tagline: 'Product designer', url: '#', img: 'assets/images/community/monke-1.jpg', featured: true },
  { name: 'Tomáš Dvořák', type: 'person', city: 'prague', tagline: 'Founder, DeFi tooling', url: '#', img: 'assets/images/community/monke-2.jpg' },
  { name: 'Eva Černá', type: 'person', city: 'prague', tagline: 'Community & events', url: '#' },
  { name: 'Lukáš Procházka', type: 'person', city: 'prague', tagline: 'Fullstack, mobile', url: '#', img: 'assets/images/community/monke-3.jpg' },
  { name: 'Kateřina Kučerová', type: 'person', city: 'prague', tagline: 'Researcher', url: '#' },
  { name: 'Martin Veselý', type: 'person', city: 'prague', tagline: 'Smart contract auditor', url: '#', img: 'assets/images/community/monke-4.jpg' },
  { name: 'Ondřej Horák', type: 'person', city: 'prague', tagline: 'Growth', url: '#' },
  { name: 'Lucie Marková', type: 'person', city: 'prague', tagline: 'Frontend dev', url: '#', img: 'assets/images/community/monke-5.jpg' },
  { name: 'Jakub Pokorný', type: 'person', city: 'prague', tagline: 'Data engineer', url: '#', img: 'assets/images/community/monke-6.jpg' },
  { name: 'Adéla Králová', type: 'person', city: 'prague', tagline: 'Legal & compliance', url: '#' },
  { name: 'Filip Němec', type: 'person', city: 'brno', tagline: 'Rust dev', url: '#', img: 'assets/images/community/monke-7.jpg' },
  { name: 'Tereza Pospíšilová', type: 'person', city: 'brno', tagline: 'Designer', url: '#' },
  { name: 'Vojtěch Hájek', type: 'person', city: 'brno', tagline: 'Student builder', url: '#', img: 'assets/images/community/monke-8.jpg' },
  { name: 'Radim Kolář', type: 'person', city: 'ostrava', tagline: 'Validator operator', url: '#' },
  { name: 'Hana Šimková', type: 'person', city: 'olomouc', tagline: 'Content creator', url: '#', img: 'assets/images/community/monke-9.jpg' },
  { name: 'Michal Horváth', type: 'person', city: 'bratislava', tagline: 'Founder', url: '#', featured: true },
  { name: 'Zuzana Kováčová', type: 'person', city: 'bratislava', tagline: 'Product manager', url: '#', img: 'assets/images/community/monke-10.jpg' },
  { name: 'Peter Baláž', type: 'person', city: 'bratislava', tagline: 'Backend dev', url: '#' },
  { name: 'Matej Varga', type: 'person', city: 'zilina', tagline: 'Solidity → Rust convert', url: '#', img: 'assets/images/community/monke-11.jpg' },
  { name: 'Lucia Tóthová', type: 'person', city: 'kosice', tagline: 'Hackathon winner', url: '#', img: 'assets/images/community/monke-12.jpg' }
];
