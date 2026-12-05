const element = id => document.getElementById(id);
const category = element('category');
const query = element('query');
const pager = document.querySelector('.pager');
const locale = new URLSearchParams(location.search).get('lang') === 'ja' ? 'ja' : 'en';
const japanese = locale === 'ja';
if (japanese) {
  document.documentElement.lang = 'ja';
  document.title = '呪術廻戦 ファンアーカイブ';
  document.querySelector('meta[name="description"]').content = 'キャラクター立ち絵、場面カット、公式の告知画像を出典付きで閲覧できます。';
  for (const node of document.querySelectorAll('[data-ja]')) node.textContent = node.dataset.ja;
  const language = element('language');
  language.href = '?lang=en';
  language.lang = language.hreflang = 'en';
  language.textContent = 'English';
  query.placeholder = 'キャラクター名・話数・章・タイトル';
}
const groups = {
  'cursed-clash': 'Cursed Clash 戦華双乱',
  kaigyokugyokusetsu: 'Hidden Inventory Premature Death 懐玉・玉折 劇場版総集編',
  shibuyashimetsu: 'Shibuya Incident Culling Game 渋谷事変 死滅回游 先行上映',
  'phantom-parade-2ndanniversary': 'Phantom Parade 2nd anniversary ファントムパレード 2周年',
  'phantom-parade-2.5thanniversary': 'Phantom Parade 2.5th anniversary ファントムパレード 2.5周年',
  'phantom-parade-3rdanniversary': 'Phantom Parade 3rd anniversary ファントムパレード 3周年',
  specialevent: 'Juju Fes 2021 じゅじゅフェス',
  jujufes2023: 'Juju Fes 2023 じゅじゅフェス', jujufes2024: 'Juju Fes 2024 じゅじゅフェス',
  jujufes2026: 'Juju Fes 2026 じゅじゅフェス', specialproject2024: 'Jump Festa 2024 ジャンプフェスタ',
  'hidden-inventory': 'Hidden Inventory 懐玉 玉折', shibuya: 'Shibuya Incident 渋谷事変',
  'culling-game': 'Culling Game 死滅回游', 'movie-0': 'Jujutsu Kaisen 0 劇場版 呪術廻戦 0',
  'season-1': 'Season 1 第1期', 'season-2': 'Season 2 第2期', 'season-3': 'Season 3 第3期',
  'shibuya-culling-game': 'Shibuya Incident Culling Game 渋谷事変 死滅回游',
  'anniversary-gallery': '5th anniversary アニメ5周年', 'phantom-parade-anniversary': 'Phantom Parade ファントムパレード',
  'manga-exhibition': 'Akutami Exhibition 芥見下々展', 'animation-exhibition': 'Animation Exhibition アニメーション呪術廻戦展'
};
const aliases = [
  ['五条悟', 'satoru', 'gojo'], ['伏黒恵', 'megumi', 'fushiguro'], ['虎杖悠仁', 'itadori', 'yuji'],
  ['釘崎野薔薇', 'kugisaki', 'nobara'], ['両面宿儺', 'sukuna'], ['乙骨憂太', 'okkotsu', 'yuta'],
  ['夏油傑', 'suguru', 'geto'], ['禪院真希', 'zenin maki'], ['狗巻棘', 'inumaki'], ['パンダ', 'panda'],
  ['脹相', 'choso'], ['七海建人', 'nanami'], ['伏黒甚爾', 'toji']
];
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
const pageSize = 36;
let items = [];
let categories = {};
let page = 0;

function render() {
  const terms = query.value.trim().split(/\s+/).map(normalize);
  const matches = items.filter(item =>
    (!category.value || item.category === category.value) && terms.every(term => item.keywords.includes(term))
  );
  const pages = Math.ceil(matches.length / pageSize);
  const cards = document.createDocumentFragment();
  for (const item of matches.slice(page * pageSize, (page + 1) * pageSize)) {
    const card = element('card').content.cloneNode(true);
    const preview = card.querySelector('.preview');
    preview.href = item.file;
    preview.setAttribute('aria-label', item.title);
    card.querySelector('img').src = item.thumb;
    card.querySelector('small').textContent = categories[item.category][locale] + ' · ' + item.size;
    const name = card.querySelector('.name');
    name.href = item.file;
    name.textContent = item.title;
    const source = card.querySelector('.source');
    source.href = item.source;
    source.textContent = japanese ? '出典 ↗' : 'Source ↗';
    cards.append(card);
  }
  element('results').replaceChildren(cards);
  element('status').textContent = matches.length
    ? new Intl.NumberFormat(locale).format(matches.length) + (japanese ? ' 点' : ' images')
    : (japanese ? '該当する画像がありません。' : 'No matching images.');
  pager.hidden = pages < 2;
  element('page').textContent = (page + 1) + ' / ' + pages;
  element('previous').disabled = page === 0;
  element('next').disabled = page + 1 >= pages;
}

function filter() { page = 0; render(); }
function changePage(delta) {
  page += delta;
  render();
  element('status').scrollIntoView({block: 'start'});
}

async function start() {
  const response = await fetch('collection.json');
  if (!response.ok) throw new Error('catalog unavailable');
  const data = await response.json();
  categories = data.categories;
  items = data.items;
  for (const [id, name] of Object.entries(categories)) category.add(new Option(name[locale], id));
  for (const item of items) {
    const base = normalize([item.title, ...Object.values(categories[item.category]), groups[item.group] || item.group, item.group].join(' '));
    const synonyms = aliases.filter(names => names.some(name => base.includes(normalize(name)))).flat();
    item.keywords = base + normalize(synonyms.join(' '));
  }
  category.addEventListener('change', filter);
  query.addEventListener('input', filter);
  document.querySelector('form').addEventListener('submit', event => event.preventDefault());
  element('previous').addEventListener('click', () => changePage(-1));
  element('next').addEventListener('click', () => changePage(1));
  render();
}
start().catch(() => { element('status').textContent = japanese ? '目録を読み込めませんでした。GitHub からも閲覧できます。' : 'The collection could not be loaded. Refresh or browse it on GitHub.'; });
