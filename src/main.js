import { Actor } from 'apify';
import { PlaywrightCrawler, Dataset } from 'crawlee';
import { extractMatchesFromAPI } from './scrapers/apiScraper.js';
import { extractMatchesFromBrowser } from './scrapers/browserScraper.js';
import { SPORT_URLS, BET_TYPE_SELECTORS } from './config/constants.js';
import { log } from 'crawlee';

/**
 * Main Actor entry point
 * Orchestrates the scraping of Bet365 sports betting data
 */
await Actor.main(async () => {
    // Get input from the Actor
    const input = await Actor.getInput();

    // Validate and set defaults
    const {
        sports = ['football', 'basketball', 'tennis'],
        leagues = [],
        betTypes = ['1X2', 'Over/Under'],
        matchStatus = ['live', 'upcoming'],
        maxMatches = 50,
        includeHistoricalData = true,
        proxyConfiguration,
        maxConcurrency = 5,
        scrapingMethod = 'hybrid',
        delayBetweenRequests = 2000,
        outputFormat = {
            includeUrl: true,
            includeTimestamp: true,
            flattenMarkets: false
        }
    } = input || {};

    log.info('Starting Bet365 API Actor', {
        sports,
        leagues: leagues.length > 0 ? leagues : 'all',
        betTypes,
        matchStatus,
        scrapingMethod,
        maxMatches
    });

    // Initialize proxy configuration
    const proxyConfig = await Actor.createProxyConfiguration(proxyConfiguration);

    // Open dataset for storing results
    const dataset = await Dataset.open();

    // Track statistics
    let stats = {
        totalMatches: 0,
        successfulExtractions: 0,
        failedExtractions: 0,
        sportBreakdown: {}
    };

    // Process each sport
    for (const sport of sports) {
        log.info(`Processing sport: ${sport}`);

        try {
            let matches = [];

            // Choose scraping method based on input
            if (scrapingMethod === 'api' || scrapingMethod === 'hybrid') {
                log.info(`Attempting API scraping for ${sport}`);
                try {
                    matches = await extractMatchesFromAPI({
                        sport,
                        leagues,
                        betTypes,
                        matchStatus,
                        maxMatches,
                        proxyConfig,
                        delayBetweenRequests
                    });
                    log.info(`API scraping successful for ${sport}: ${matches.length} matches found`);
                } catch (apiError) {
                    log.warning(`API scraping failed for ${sport}: ${apiError.message}`);

                    // Fallback to browser if hybrid mode
                    if (scrapingMethod === 'hybrid') {
                        log.info(`Falling back to browser scraping for ${sport}`);
                        matches = await extractMatchesFromBrowser({
                            sport,
                            leagues,
                            betTypes,
                            matchStatus,
                            maxMatches,
                            proxyConfig,
                            maxConcurrency,
                            delayBetweenRequests
                        });
                    } else {
                        throw apiError;
                    }
                }
            } else if (scrapingMethod === 'browser') {
                log.info(`Using browser scraping for ${sport}`);
                matches = await extractMatchesFromBrowser({
                    sport,
                    leagues,
                    betTypes,
                    matchStatus,
                    maxMatches,
                    proxyConfig,
                    maxConcurrency,
                    delayBetweenRequests
                });
            }

            // Filter by leagues if specified
            if (leagues.length > 0) {
                matches = matches.filter(match =>
                    leagues.some(league =>
                        match.league.toLowerCase().includes(league.toLowerCase())
                    )
                );
                log.info(`After league filtering: ${matches.length} matches`);
            }

            // Process and format matches
            for (const match of matches) {
                try {
                    const formattedMatch = formatMatchData(match, outputFormat, includeHistoricalData);
                    await dataset.pushData(formattedMatch);
                    stats.successfulExtractions++;
                } catch (formatError) {
                    log.error(`Error formatting match data: ${formatError.message}`);
                    stats.failedExtractions++;
                }
            }

            stats.totalMatches += matches.length;
            stats.sportBreakdown[sport] = matches.length;

            log.info(`Completed processing ${sport}: ${matches.length} matches extracted`);

            // Delay between sports to avoid rate limiting
            if (sports.indexOf(sport) < sports.length - 1) {
                await sleep(delayBetweenRequests * 2);
            }

        } catch (sportError) {
            log.error(`Failed to process sport ${sport}: ${sportError.message}`);
            stats.sportBreakdown[sport] = 0;
        }
    }

    // Log final statistics
    log.info('Scraping completed', stats);

    // Save statistics to key-value store
    await Actor.setValue('SCRAPING_STATS', stats);

    log.info(`Total matches extracted: ${stats.totalMatches}`);
    log.info(`Successful extractions: ${stats.successfulExtractions}`);
    log.info(`Failed extractions: ${stats.failedExtractions}`);
});

/**
 * Format match data according to output preferences
 */
function formatMatchData(match, outputFormat, includeHistoricalData) {
    const formatted = {
        matchId: match.matchId,
        sport: match.sport,
        league: match.league,
        teams: match.teams,
        datetime: match.datetime,
        status: match.status
    };

    // Add URL if requested
    if (outputFormat.includeUrl) {
        formatted.url = match.url;
    }

    // Add timestamp if requested
    if (outputFormat.includeTimestamp) {
        formatted.scrapedAt = new Date().toISOString();
    }

    // Format markets
    if (outputFormat.flattenMarkets && match.markets) {
        // Flatten markets into separate fields
        match.markets.forEach(market => {
            formatted[`${market.type}_odds`] = market.odds;
        });
    } else {
        formatted.markets = match.markets || [];
    }

    // Add historical tracking metadata if enabled
    if (includeHistoricalData) {
        formatted.oddsHistory = match.oddsHistory || [];
        formatted.lastUpdated = new Date().toISOString();
    }

    return formatted;
}

/**
 * Sleep utility function
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
