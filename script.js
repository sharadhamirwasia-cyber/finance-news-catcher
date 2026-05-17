const sampleArticles = [
  {
    title: "Major bank reports stronger-than-expected Q1 profits",
    source: "Finance Daily",
    publishedAt: "2026-05-17",
    brief: "A large bank reported quarterly profit growth driven by higher trading revenue and lower credit losses.",
    impact: "This signals that parts of the banking industry may be more resilient than expected, which can boost lender stocks and financial sector ETFs.",
    futureImplication: "If the bank keeps credit quality stable, peers may also see improved investor confidence, while regulators may continue monitoring capital levels.",
    marketNote: "Watch for bond yield moves and the bank index, as stronger bank earnings can affect the broader market sentiment."
  },
  {
    title: "Energy company announces $2 billion investment in clean power",
    source: "Market Pulse",
    publishedAt: "2026-05-16",
    brief: "A major energy firm committed to a multi-year investment in wind and solar projects to reduce emissions and diversify its portfolio.",
    impact: "This may pressure traditional oil and gas peers to accelerate their own clean energy plans and shift investor interest toward transition-focused names.",
    futureImplication: "The move could reshape valuations in the energy sector if clean power becomes a larger share of revenue over the next five years.",
    marketNote: "Monitor renewable energy project approvals and sector re-rating headlines this quarter."
  },
  {
    title: "Tech giant explores cross-border payments business",
    source: "Business Wire",
    publishedAt: "2026-05-15",
    brief: "A large technology company is reportedly evaluating a new payments service to simplify international transfers for businesses.",
    impact: "Financial services companies and payments processors may face competitive pressure if the new product launches with favorable pricing.",
    futureImplication: "If successful, it may accelerate fintech disruption and make the company a larger strategic threat for banks and payment networks.",
    marketNote: "Keep an eye on regulatory updates and partner agreements that signal the speed of the rollout."
  }
];

const NEWS_DATA_API_KEY = 'pub_f39ea12832594e92adacb80195068018';
const MEDIASTACK_API_KEY = '46f80c416e0adbcda3f07fe5b906db34';
const NEWS_SOURCES = [
  { name: 'NewsData.io', fetcher: fetchFromNewsData },
  { name: 'Mediastack', fetcher: fetchFromMediastack }
];

const SECTOR_FILTERS = {
  All: '',
  Banking: 'banking OR capital markets OR banks OR investment banking',
  Insurance: 'insurance OR insurers OR life insurance OR property casualty',
  AssetManagement: 'asset management OR wealth management OR asset manager OR wealth manager',
  PrivateEquity: 'private equity OR buyout OR acquisitions OR PE firm',
  Others: 'financial services OR markets OR business news'
};

const LIFE_INSURANCE_COMPANIES = [
  'Aflac',
  'MetLife',
  'Prudential Financial',
  'Lincoln Financial Group',
  'Principal Financial',
  'Unum Group',
  'The Hartford',
  'Globe Life'
];

const articleList = document.getElementById('articleList');
const refreshButton = document.getElementById('refreshButton');
const applyFiltersButton = document.getElementById('applyFiltersButton');
const sectorSelect = document.getElementById('sectorSelect');
const companySelect = document.getElementById('companySelect');

function renderArticles(articles) {
  articleList.innerHTML = '';

  articles.forEach(article => {
    const card = document.createElement('article');
    card.className = 'article-card';

    card.innerHTML = `
      <h3>${article.title}</h3>
      <p><strong>Source:</strong> ${article.source} · <strong>Date:</strong> ${article.publishedAt}</p>
      <p>${article.brief}</p>
      <p class="label"><span class="badge">Impact</span>${article.impact}</p>
      <p class="label"><span class="badge">Future</span>${article.futureImplication}</p>
      <p class="label"><span class="badge">Market note</span>${article.marketNote}</p>
    `;

    articleList.appendChild(card);
  });
}

function buildSearchQuery() {
  const sectorValue = sectorSelect.value;
  const companyValue = companySelect.value;
  const sectorQuery = SECTOR_FILTERS[sectorValue] || '';

  const queryParts = ['finance market'];
  if (sectorQuery) {
    queryParts.push(sectorQuery);
  }

  if (companyValue === 'AllLifeInsurance') {
    queryParts.push(LIFE_INSURANCE_COMPANIES.map(name => `"${name}"`).join(' OR '));
  } else if (companyValue) {
    queryParts.push(`"${companyValue}"`);
  }

  return queryParts.filter(Boolean).join(' ');
}

async function fetchFromNewsData(query) {
  const url = `https://newsdata.io/api/1/news?apikey=${NEWS_DATA_API_KEY}&q=${encodeURIComponent(query)}&language=en&page=1`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`NewsData.io request failed: ${response.status}`);
  }

  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error('NewsData.io returned no articles');
  }

  return data.results.map(article => ({
    title: article.title || 'Untitled',
    source: article.source_id || (article.creator && article.creator[0]) || 'NewsData.io',
    publishedAt: article.pubDate ? article.pubDate.slice(0, 10) : 'Unknown date',
    brief: article.description || article.title || '',
    impact: 'Impact summary will be added here based on the topic of the article.',
    futureImplication: 'Future implication will be added here based on industry trends.',
    marketNote: 'Use this section to note how peers and broader markets may react.'
  }));
}

async function fetchFromMediastack(query) {
  const url = `https://api.mediastack.com/v1/news?access_key=${MEDIASTACK_API_KEY}&languages=en&keywords=${encodeURIComponent(query)}&limit=5`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Mediastack request failed: ${response.status}`);
  }

  const data = await response.json();
  if (!data.data || data.data.length === 0) {
    throw new Error('Mediastack returned no articles');
  }

  return data.data.map(article => ({
    title: article.title || 'Untitled',
    source: article.source || 'Mediastack',
    publishedAt: article.published_at ? article.published_at.slice(0, 10) : 'Unknown date',
    brief: article.description || article.title || '',
    impact: 'Impact summary will be added here based on the topic of the article.',
    futureImplication: 'Future implication will be added here based on industry trends.',
    marketNote: 'Use this section to note how peers and broader markets may react.'
  }));
}

async function fetchLiveNews() {
  const query = buildSearchQuery();

  for (const source of NEWS_SOURCES) {
    try {
      const articles = await source.fetcher(query);
      if (articles && articles.length > 0) {
        console.log(`${source.name} returned ${articles.length} articles for query: ${query}`);
        return articles;
      }
    } catch (error) {
      console.warn(`${source.name} failed:`, error);
    }
  }

  return null;
}

async function refreshArticles() {
  const liveArticles = await fetchLiveNews();

  if (liveArticles && liveArticles.length > 0) {
    renderArticles(liveArticles);
    return;
  }

  renderArticles(sampleArticles);
}

refreshButton.addEventListener('click', refreshArticles);
applyFiltersButton.addEventListener('click', refreshArticles);
window.addEventListener('DOMContentLoaded', () => {
  renderArticles(sampleArticles);
});
