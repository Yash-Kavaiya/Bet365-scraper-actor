# Bet365 API Actor

[![Apify](https://img.shields.io/badge/Apify-Actor-blue)](https://apify.com)
[![License](https://img.shields.io/badge/License-Apache%202.0-green.svg)](LICENSE)

The **Bet365 API Actor** is a powerful web scraping tool that automates the extraction of sports betting data from Bet365. It provides real-time access to odds, match details, and betting market data across multiple sports including football, basketball, tennis, horse racing, and more.

## Features

### Core Capabilities

- **Real-time Odds Monitoring**: Track live odds and price movements across different betting markets
- **Multi-Sport Coverage**: Supports 10+ sports including football, basketball, tennis, horse racing, ice hockey, baseball, cricket, and more
- **Historical Data Collection**: Store odds progression over time for trend analysis (perfect for scheduled runs)
- **Customizable Filtering**: Filter by specific sports, leagues, bet types, and match status
- **Multiple Scraping Methods**: Choose between API-first (fast), browser-based (reliable), or hybrid approach
- **Anti-Detection Measures**: Built-in proxy support, user-agent rotation, and stealth mode

### Betting Markets Supported

- Match Result (1X2)
- Over/Under Goals
- Asian Handicap
- Both Teams to Score (BTTS)
- Correct Score
- Half Time/Full Time
- Double Chance
- Draw No Bet

## Target Audience

This Actor is designed for:

- **Sports Analysts & Data Scientists**: Requiring betting market data for research and analysis
- **Affiliate Marketers**: In the sports betting industry needing current odds for comparison sites
- **Sports Betting Enthusiasts**: Interested in tracking and analyzing betting trends
- **Developers**: Building sports data applications or betting-related tools

## Installation

### Using Apify Platform

1. Visit the [Apify Store](https://apify.com/store)
2. Search for "Bet365 API Actor"
3. Click "Try for Free" or "Add to Your Actors"

### Running Locally

```bash
# Clone the repository
git clone https://github.com/your-username/bet365-scraper-actor.git
cd bet365-scraper-actor

# Install dependencies
npm install

# Run the Actor
npm start
```

## Usage

### Input Configuration

The Actor accepts the following input parameters:

```json
{
  "sports": ["football", "basketball", "tennis"],
  "leagues": ["Premier League", "NBA", "Champions League"],
  "betTypes": ["1X2", "Over/Under"],
  "matchStatus": ["live", "upcoming"],
  "maxMatches": 50,
  "includeHistoricalData": true,
  "scrapingMethod": "hybrid",
  "proxyConfiguration": {
    "useApifyProxy": true,
    "apifyProxyGroups": ["RESIDENTIAL"]
  }
}
```

### Input Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `sports` | Array | Yes | `["football", "basketball", "tennis"]` | Sports to scrape data from |
| `leagues` | Array | No | `[]` | Specific leagues to filter (empty = all leagues) |
| `betTypes` | Array | No | `["1X2", "Over/Under"]` | Betting markets to extract |
| `matchStatus` | Array | No | `["live", "upcoming"]` | Filter by match status |
| `maxMatches` | Integer | No | `50` | Maximum matches per sport (1-500) |
| `includeHistoricalData` | Boolean | No | `true` | Track odds changes over time |
| `scrapingMethod` | String | No | `"hybrid"` | Method: `"api"`, `"browser"`, or `"hybrid"` |
| `maxConcurrency` | Integer | No | `5` | Concurrent requests (1-20) |
| `delayBetweenRequests` | Integer | No | `2000` | Delay between requests in ms |
| `proxyConfiguration` | Object | No | Apify Proxy | Proxy settings |

### Output Format

The Actor outputs data in the following JSON format:

```json
{
  "matchId": "12345",
  "sport": "football",
  "league": "Premier League",
  "teams": ["Manchester United", "Liverpool"],
  "datetime": "2025-11-10T20:00:00Z",
  "status": "live",
  "url": "https://www.bet365.com/#/AC/football/12345/",
  "scrapedAt": "2025-11-10T19:45:00Z",
  "markets": [
    {
      "type": "1X2",
      "odds": {
        "home": 2.50,
        "draw": 3.20,
        "away": 2.80
      },
      "timestamp": "2025-11-10T19:45:00Z"
    },
    {
      "type": "Over/Under",
      "odds": {
        "over": 1.85,
        "under": 1.95
      },
      "timestamp": "2025-11-10T19:45:00Z"
    }
  ]
}
```

## Examples

### Example 1: Scrape Live Football Matches

```json
{
  "sports": ["football"],
  "matchStatus": ["live"],
  "betTypes": ["1X2", "Over/Under", "Both Teams to Score"],
  "maxMatches": 20,
  "scrapingMethod": "api"
}
```

### Example 2: Track Specific Leagues

```json
{
  "sports": ["football", "basketball"],
  "leagues": ["Premier League", "La Liga", "NBA", "EuroLeague"],
  "betTypes": ["1X2", "Handicap"],
  "matchStatus": ["upcoming"],
  "maxMatches": 100
}
```

### Example 3: Historical Data Collection (Scheduled Runs)

```json
{
  "sports": ["tennis", "football"],
  "betTypes": ["1X2", "Over/Under"],
  "includeHistoricalData": true,
  "maxMatches": 50,
  "scrapingMethod": "hybrid"
}
```

Schedule this Actor to run every hour to track odds movements over time.

## Scraping Methods

### API Mode (Fast)
- Uses Bet365's internal APIs
- Fastest method
- May require more frequent updates if endpoints change
- Best for: High-volume, frequent scraping

### Browser Mode (Reliable)
- Uses Playwright for browser automation
- More reliable but slower
- Better at handling dynamic content
- Best for: Complex scenarios, when API fails

### Hybrid Mode (Recommended)
- Tries API first, falls back to browser
- Balanced approach
- Best for: General use cases

## Anti-Detection Features

The Actor includes several anti-detection measures:

- **Proxy Rotation**: Supports Apify Proxy (residential, datacenter)
- **User-Agent Rotation**: Randomly rotates user agents
- **Request Delays**: Configurable delays between requests
- **Stealth Mode**: Uses Playwright stealth plugins
- **Rate Limiting**: Respects rate limits to avoid blocks

## Best Practices

1. **Use Proxies**: Always use proxies (especially residential) for reliable scraping
2. **Respect Rate Limits**: Keep `maxConcurrency` low (3-5) and `delayBetweenRequests` high (2000ms+)
3. **Schedule for Historical Data**: Run hourly/daily to build historical odds database
4. **Monitor Failures**: Check logs for blocked requests and adjust settings
5. **Start Small**: Test with `maxMatches: 10` before scaling up

## Scheduling for Historical Data

To track odds over time:

1. Go to Actor → Schedules
2. Create new schedule (e.g., "Every hour")
3. Use consistent input configuration
4. Data will accumulate in your dataset with timestamps

## Data Export

The Actor stores data in Apify Dataset, which can be exported as:

- JSON
- CSV
- Excel
- HTML Table

Access via:
- Apify Console → Storage → Datasets
- API: `https://api.apify.com/v2/datasets/{DATASET_ID}/items`

## Cost Considerations

- **Compute Units**: Depends on scraping method and volume
  - API mode: ~0.01 CU per 100 matches
  - Browser mode: ~0.05 CU per 100 matches
- **Proxy**: Residential proxies cost more but are more reliable
- **Storage**: Dataset storage is $0.10/GB

## Limitations

- **Terms of Service**: Scraping may violate Bet365's ToS. Use for research/educational purposes only.
- **Geo-Restrictions**: Bet365 may block certain regions. Use appropriate proxies.
- **Rate Limits**: Aggressive scraping may result in temporary blocks
- **Dynamic Content**: Bet365 frequently updates their website structure
- **Login Required**: Some markets may require authentication (not currently supported)

## Troubleshooting

### No Data Returned
- Check if proxies are working
- Try switching from API to browser mode
- Increase `delayBetweenRequests`

### Blocked/403 Errors
- Use residential proxies
- Reduce `maxConcurrency`
- Increase delays between requests

### Incomplete Data
- Some markets may not be available for all matches
- Try browser mode for better coverage

## Legal Disclaimer

This Actor is provided for educational and research purposes only. Web scraping may violate the Terms of Service of the target website. Users are responsible for ensuring compliance with all applicable laws and website policies. The authors and Apify are not responsible for misuse of this tool.

## Support & Contributions

- **Issues**: Report bugs or request features via GitHub Issues
- **Contributions**: Pull requests are welcome
- **Documentation**: Full Apify docs at [docs.apify.com](https://docs.apify.com)

## License

Apache 2.0 - See LICENSE file for details

## Author

Built with ❤️ for the sports data community

---

**Note**: This is an unofficial tool and is not affiliated with or endorsed by Bet365.