# Finance News Catcher

A beginner-friendly finance news webpage with article summaries and sample email automation setup.

## Files included
- `index.html` — simple webpage layout.
- `style.css` — styling for the article dashboard.
- `script.js` — loads sample articles and contains a template for connecting a news API.
- `apps-script/Code.gs` — sample Google Apps Script code for sending two daily summary emails.

## How to view the webpage
1. Open `index.html` in your browser.
2. The page will display sample finance articles automatically.
3. Click the "Refresh articles" button to attempt a live news fetch if you add an API key.

## How to connect live news
1. The page now uses multiple free news sources: NewsData.io and Mediastack.
2. NewsData.io is already configured with the provided key.
3. To add Mediastack support, get a free key from [https://mediastack.com/](https://mediastack.com/) and replace `YOUR_MEDIASTACK_KEY` in `script.js` and `apps-script/Code.gs`.
4. Use the filter controls on the page to choose:
   - Banking & capital markets
   - Insurance
   - Asset & wealth management
   - Private equity
   - Others
5. To see company-specific life insurance news, select the company dropdown or choose "All US life insurance".
6. Note: some browser requests may still be blocked by CORS. If that happens, the page will fall back to sample articles.

## Free source options included
- NewsData.io: free tier with finance search support.
- Mediastack: free tier for general news search.
- Future options: Currents API, RSS feeds, or other free aggregator APIs.

## Email automation with Google Apps Script
1. Open Google Drive and create a new Apps Script project.
2. Copy the contents of `apps-script/Code.gs` into the Apps Script editor.
3. Replace `YOUR_MEDIASTACK_KEY` with your Mediastack key if you want the fallback source.
4. The script now scrapes RSS feeds and company news pages for US-listed life insurance companies when generating the daily summary.
5. Save and run the `sendDailySummary` function once to authorize Gmail access.
6. Run the `createTriggers` function to schedule two emails every day.

## What this project does next
- Shows article headlines with brief summaries, impact, future implication, and market notes.
- Sends email summaries through Gmail using Google Apps Script.
- Can be extended later with AI-powered summaries or company-specific filters.
