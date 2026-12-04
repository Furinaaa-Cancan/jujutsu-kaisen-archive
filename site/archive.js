const element = id => document.getElementById(id);
const category = element('category');
const query = element('query');
const pager = document.querySelector('.pager');
const groups = {
  'hidden-inventory': '怀玉・玉折', shibuya: '涩谷事变', 'culling-game': '死灭回游',
  'movie-0': '剧场版 0', 'season-1': '第一季', 'season-2': '第二季', 'season-3': '第三季',
  'shibuya-culling-game': '涩谷事变 × 死灭回游', 'anniversary-gallery': '五周年画廊',
  shueisha: '集英社', manga: '原作', modulo: '咒术回战≡', publicity: '游戏宣传',
  stage: '舞台剧', exhibition: '原作展', 'official-goods': '官方周边', 'blu-ray-dvd': '影碟',
  soundtrack: '音乐', 'official-video': '官方视频', tv: 'TV 动画'
};
const aliases = [
  ['五条悟', '五条悟', 'gojo'], ['伏黒恵', '伏黑惠', 'megumi'], ['虎杖悠仁', 'itadori', 'yuji'],
  ['釘崎野薔薇', '钉崎野蔷薇', 'nobara'], ['両面宿儺', '两面宿傩', 'sukuna'],
  ['乙骨憂太', '乙骨忧太', 'yuta'], ['夏油傑', '夏油杰', 'geto'], ['禪院真希', '禅院真希', 'maki'],
  ['狗巻棘', '狗卷棘', 'inumaki'], ['パンダ', '熊猫', 'panda'], ['懐玉', '怀玉'], ['渋谷', '涩谷'],
  ['死滅回游', '死灭回游'], ['脹相', '胀相'], ['七海建人', 'nanami'], ['伏黒甚爾', '伏黑甚尔', 'toji']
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
    card.querySelector('small').textContent = categories[item.category] + ' · ' + item.size;
    const name = card.querySelector('.name');
    name.href = item.file;
    name.textContent = item.title;
    card.querySelector('.source').href = item.source;
    cards.append(card);
  }
  element('results').replaceChildren(cards);
  element('status').textContent = matches.length ? matches.length + ' 张素材' : '没有找到匹配的素材，试试其他分类或关键词。';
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
  for (const [id, name] of Object.entries(categories)) category.add(new Option(name, id));
  for (const item of items) {
    const base = normalize([item.title, categories[item.category], groups[item.group] || item.group, item.group].join(' '));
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
start().catch(() => { element('status').textContent = '清单载入失败。请刷新页面，或通过上方 GitHub 链接浏览。'; });
