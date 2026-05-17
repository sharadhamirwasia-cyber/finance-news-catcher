const NEWS_DATA_API_KEY = 'pub_f39ea12832594e92adacb80195068018';
const MEDIASTACK_API_KEY = '46f80c416e0adbcda3f07fe5b906db34';
const NEWS_QUERY = 'finance market';
const MAX_ARTICLES = 5;

const LIFE_INSURANCE_COMPANIES = [
  {
    name: 'Aflac',
    ticker: 'AFL',
    rss: 'https://investors.aflac.com/rss/news.xml',
    page: 'https://investors.aflac.com/news-and-events'
  },
  {
    name: 'MetLife',
    ticker: 'MET',
    rss: 'https://investor.metlife.com/rss/news-releases.xml',
    page: 'https://investor.metlife.com/news-releases'
  },
  {
    name: 'Prudential Financial',
    ticker: 'PRU',
    rss: 'https://www.prudential.com/marketing/customer-service/rss/news',
    page: 'https://www.prudential.com/links/about/news'
  },
  {
    name: 'Lincoln Financial Group',
    ticker: 'LNC',
    rss: 'https://news.lincolnfinancial.com/rss.xml',
    page: 'https://news.lincolnfinancial.com'
  },
  {
    name: 'Principal Financial',
    ticker: 'PFG',
    rss: 'https://investor.principal.com/news-releases/rss',
    page: 'https://investor.principal.com/news-releases'
  },
  {
    name: 'Unum Group',
    ticker: 'UNM',
    rss: 'https://investor.unum.com/rss/news-releases.xml',
    page: 'https://investor.unum.com/news-releases'
  },
  {
    name: 'The Hartford',
    ticker: 'HIG',
    rss: 'https://investor.hartfordfunds.com/rss/news.xml',
    page: 'https://www.thehartford.com/newsroom'
  },
  {
    name: 'Globe Life',
    ticker: 'GL',
    rss: 'https://investors.globelifeinsurance.com/rss/news.xml',
    page: 'https://investors.globelifeinsurance.com/news'
  }
];

function fetchFromNewsData() {
  const url = `https://newsdata.io/api/1/news?apikey=${NEWS_DATA_API_KEY}&q=${encodeURIComponent(NEWS_QUERY)}&language=en&page=1`;
  const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  const status = response.getResponseCode();

  if (status !== 200) {
    throw new Error('NewsData.io error: ' + status + '\n' + response.getContentText());
  }

  const data = JSON.parse(response.getContentText());
  if (!data.results || data.results.length === 0) {
    throw new Error('NewsData.io returned no articles');
  }

  return data.results.map(article => ({
    title: article.title || 'Untitled',
    source: article.source_id || 'NewsData.io',
    publishedAt: article.pubDate ? article.pubDate.split('T')[0] : 'Unknown date',
    description: article.description || article.title || '',
    url: article.link || ''
  }));
}

function fetchFromMediastack() {
  const url = `https://api.mediastack.com/v1/news?access_key=${MEDIASTACK_API_KEY}&languages=en&keywords=${encodeURIComponent(NEWS_QUERY)}&limit=${MAX_ARTICLES}`;
  const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  const status = response.getResponseCode();

  if (status !== 200) {
    throw new Error('Mediastack error: ' + status + '\n' + response.getContentText());
  }

  const data = JSON.parse(response.getContentText());
  if (!data.data || data.data.length === 0) {
    throw new Error('Mediastack returned no articles');
  }

  return data.data.map(article => ({
    title: article.title || 'Untitled',
    source: article.source || 'Mediastack',
    publishedAt: article.published_at ? article.published_at.split(' ')[0] : 'Unknown date',
    description: article.description || article.title || '',
    url: article.url || article.image || ''
  }));
}

function parseRssFeed(xmlText) {
  try {
    const doc = XmlService.parse(xmlText);
    const channel = doc.getRootElement().getChild('channel');
    if (!channel) {
      return [];
    }

    return channel.getChildren('item').map(item => ({
      title: item.getChildText('title') || 'Untitled',
      source: item.getChildText('source') || 'Life insurance company',
      publishedAt: item.getChildText('pubDate') ? item.getChildText('pubDate').split(' ')[0] : 'Unknown date',
      description: item.getChildText('description') || item.getChildText('title') || '',
      url: item.getChildText('link') || ''
    }));
  } catch (error) {
    return [];
  }
}

function extractLinksFromHtml(html, pageUrl) {
  const results = [];
  const linkRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([^<]+)<\/a>/gi;
  let match;
  const baseUrl = pageUrl.match(/^https?:\/\/[^\/]+/i);
  const origin = baseUrl ? baseUrl[0] : '';

  while (results.length < 3 && (match = linkRegex.exec(html))) {
    let href = match[1];
    const title = match[2].trim();

    if (!title || title.length < 20) {
      continue;
    }
    if (/read more|view more|learn more|privacy policy|cookie/i.test(title)) {
      continue;
    }

    if (!href.startsWith('http')) {
      href = href.startsWith('/') ? `${origin}${href}` : `${origin}/${href}`;
    }

    results.push({
      title,
      source: origin || 'Life insurance company',
      publishedAt: 'Unknown date',
      description: 'Scraped from the company news site',
      url: href
    });
  }

  return results;
}

function fetchCompanyArticles(company) {
  const articles = [];

  if (company.rss) {
    try {
      const response = UrlFetchApp.fetch(company.rss, { muteHttpExceptions: true });
      if (response.getResponseCode() === 200) {
        const feedArticles = parseRssFeed(response.getContentText());
        if (feedArticles.length > 0) {
          return feedArticles.slice(0, 3).map(item => ({
            title: item.title,
            source: company.name,
            publishedAt: item.publishedAt,
            description: item.description,
            url: item.url
          }));
        }
      }
    } catch (error) {
      Logger.log('RSS fetch failed for ' + company.name + ': ' + error.message);
    }
  }

  if (company.page) {
    try {
      const response = UrlFetchApp.fetch(company.page, { muteHttpExceptions: true });
      if (response.getResponseCode() === 200) {
        const html = response.getContentText();
        const scraped = extractLinksFromHtml(html, company.page);
        if (scraped.length > 0) {
          return scraped.slice(0, 3).map(item => ({
            title: item.title,
            source: company.name,
            publishedAt: item.publishedAt,
            description: item.description,
            url: item.url
          }));
        }
      }
    } catch (error) {
      Logger.log('Page scrape failed for ' + company.name + ': ' + error.message);
    }
  }

  return articles;
}

function fetchLifeInsuranceNews() {
  const results = [];

  LIFE_INSURANCE_COMPANIES.forEach(company => {
    try {
      const companyArticles = fetchCompanyArticles(company);
      if (companyArticles && companyArticles.length > 0) {
        results.push(companyArticles[0]);
      }
    } catch (error) {
      Logger.log('Company news error for ' + company.name + ': ' + error.message);
    }
  });

  return results.slice(0, 10);
}

function fetchNewsArticles() {
  try {
    return fetchFromNewsData();
  } catch (error) {
    Logger.log('NewsData.io failed, falling back to Mediastack: ' + error.message);
  }

  return fetchFromMediastack();
}

function buildSummaryEmail(articles, companyArticles) {
  let body = 'Finance News Catcher - Daily Summary\n\n';

  articles.forEach((article, index) => {
    body += `${index + 1}. ${article.title}\n`;
    body += `Source: ${article.source} · Date: ${article.publishedAt}\n`;
    body += `Link: ${article.url}\n`;
    body += `Brief: ${article.description}\n`;
    body += 'Impact: This article may influence related companies and sector sentiment.\n';
    body += 'Future implication: Watch for follow-up announcements and peer performance.\n';
    body += 'Market note: Consider how this may affect broader market trends.\n\n';
  });

  if (companyArticles && companyArticles.length > 0) {
    body += 'Company-specific US Life Insurance News:\n\n';
    companyArticles.forEach((article, index) => {
      body += `${index + 1}. ${article.title}\n`;
      body += `Company: ${article.source} · Date: ${article.publishedAt}\n`;
      body += `Link: ${article.url}\n`;
      body += `Brief: ${article.description}\n\n`;
    });
  }

  return body;
}

function sendDailySummary() {
  const articles = fetchNewsArticles();
  const companyArticles = fetchLifeInsuranceNews();
  const emailBody = buildSummaryEmail(articles, companyArticles);

  GmailApp.sendEmail(Session.getActiveUser().getEmail(), 'Finance News Catcher - Daily Summary', emailBody);
}

function createTriggers() {
  const existingTriggers = ScriptApp.getProjectTriggers();
  existingTriggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === 'sendDailySummary') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger('sendDailySummary')
    .timeBased()
    .atHour(9)
    .nearMinute(0)
    .everyDays(1)
    .create();

  ScriptApp.newTrigger('sendDailySummary')
    .timeBased()
    .atHour(18)
    .nearMinute(0)
    .everyDays(1)
    .create();
}
