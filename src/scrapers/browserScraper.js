/**
 * Browser-based scraper for Bet365
 * Uses Playwright for dynamic content extraction with stealth mode
 */

import { PlaywrightCrawler, log } from 'crawlee';
import { SPORT_URLS, SELECTORS, TIMEOUTS, BET_TYPE_SELECTORS } from '../config/constants.js';
import { sleep, generateRandomUserAgent } from '../utils/helpers.js';

/**
 * Extract matches using browser automation
 */
export async function extractMatchesFromBrowser({
    sport,
    leagues,
    betTypes,
    matchStatus,
    maxMatches,
    proxyConfig,
    maxConcurrency,
    delayBetweenRequests
}) {
    log.info(`Starting browser extraction for ${sport}`);

    const matches = [];
    const sportConfig = SPORT_URLS[sport];

    if (!sportConfig || !sportConfig.web) {
        throw new Error(`No web URL configured for sport: ${sport}`);
    }

    // Configure crawler
    const crawler = new PlaywrightCrawler({
        proxyConfiguration: proxyConfig,
        maxConcurrency: maxConcurrency || 2,
        navigationTimeoutSecs: TIMEOUTS.navigation / 1000,
        launchContext: {
            launchOptions: {
                headless: true,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-accelerated-2d-canvas',
                    '--disable-gpu',
                    '--window-size=1920,1080'
                ]
            },
            userAgent: generateRandomUserAgent()
        },

        async requestHandler({ page, request, enqueueLinks }) {
            try {
                log.info(`Processing: ${request.url}`);

                // Wait for page to load
                await page.waitForLoadState('domcontentloaded', { timeout: TIMEOUTS.pageLoad });
                await sleep(3000); // Wait for dynamic content

                // Handle cookie consent if present
                await handleCookieConsent(page);

                // Navigate to sport section if needed
                await navigateToSport(page, sport);
                await sleep(2000);

                // Filter by match status (live/upcoming)
                if (matchStatus.includes('live')) {
                    await selectLiveMatches(page);
                    await sleep(2000);
                }

                // Extract matches from page
                const pageMatches = await extractMatchesFromPage(page, sport, betTypes, maxMatches);

                // Add to results
                matches.push(...pageMatches);

                log.info(`Extracted ${pageMatches.length} matches from ${request.url}`);

            } catch (error) {
                log.error(`Error processing page: ${error.message}`);
            }
        },

        failedRequestHandler({ request, error }) {
            log.error(`Request ${request.url} failed: ${error.message}`);
        }
    });

    // Run crawler
    await crawler.run([sportConfig.web]);

    // Filter by leagues if specified
    if (leagues.length > 0) {
        const filtered = matches.filter(match =>
            leagues.some(league =>
                match.league.toLowerCase().includes(league.toLowerCase())
            )
        );
        log.info(`After league filtering: ${filtered.length} matches`);
        return filtered.slice(0, maxMatches);
    }

    return matches.slice(0, maxMatches);
}

/**
 * Handle cookie consent popup
 */
async function handleCookieConsent(page) {
    try {
        // Common cookie consent selectors
        const consentSelectors = [
            'button:has-text("Accept")',
            'button:has-text("Accept All")',
            '.cookie-consent-accept',
            '#onetrust-accept-btn-handler'
        ];

        for (const selector of consentSelectors) {
            try {
                const button = await page.$(selector);
                if (button) {
                    await button.click();
                    log.debug('Clicked cookie consent button');
                    await sleep(1000);
                    break;
                }
            } catch (e) {
                // Continue to next selector
            }
        }
    } catch (error) {
        log.debug('No cookie consent found or already accepted');
    }
}

/**
 * Navigate to specific sport section
 */
async function navigateToSport(page, sport) {
    try {
        // Try to find and click sport menu item
        const sportSelectors = [
            `a[href*="${sport}"]`,
            `button:has-text("${sport}")`,
            `.sport-${sport}`,
            `[data-sport="${sport}"]`
        ];

        for (const selector of sportSelectors) {
            try {
                const element = await page.$(selector);
                if (element) {
                    await element.click();
                    log.debug(`Navigated to ${sport} section`);
                    return;
                }
            } catch (e) {
                // Continue to next selector
            }
        }

        log.warning(`Could not find navigation element for ${sport}`);
    } catch (error) {
        log.error(`Error navigating to sport: ${error.message}`);
    }
}

/**
 * Select live matches view
 */
async function selectLiveMatches(page) {
    try {
        const liveSelectors = [
            'button:has-text("Live")',
            'a:has-text("Live")',
            '.live-matches',
            '[data-view="live"]'
        ];

        for (const selector of liveSelectors) {
            try {
                const element = await page.$(selector);
                if (element) {
                    await element.click();
                    log.debug('Selected live matches view');
                    return;
                }
            } catch (e) {
                // Continue to next selector
            }
        }
    } catch (error) {
        log.debug('Could not select live matches view');
    }
}

/**
 * Extract matches from current page
 */
async function extractMatchesFromPage(page, sport, betTypes, maxMatches) {
    const matches = [];

    try {
        // Wait for match containers to load
        await page.waitForSelector(SELECTORS.matchContainer, {
            timeout: 10000,
            state: 'attached'
        }).catch(() => {
            log.warning('Match containers not found with primary selector');
        });

        // Get all match elements
        const matchElements = await page.$$(SELECTORS.matchContainer);

        if (matchElements.length === 0) {
            log.warning('No match elements found on page');
            // Try alternative selectors
            const altMatches = await page.$$('.event-holder, .event-item, [class*="match"], [class*="event"]');
            matchElements.push(...altMatches);
        }

        log.info(`Found ${matchElements.length} match elements`);

        // Extract data from each match
        for (let i = 0; i < Math.min(matchElements.length, maxMatches); i++) {
            const matchEl = matchElements[i];

            try {
                const match = await extractMatchFromElement(matchEl, page, sport, betTypes);
                if (match) {
                    matches.push(match);
                }
            } catch (error) {
                log.error(`Error extracting match ${i}: ${error.message}`);
            }
        }

    } catch (error) {
        log.error(`Error extracting matches from page: ${error.message}`);
    }

    return matches;
}

/**
 * Extract match data from a single match element
 */
async function extractMatchFromElement(element, page, sport, betTypes) {
    try {
        // Extract teams
        const teams = await extractTeamsFromElement(element);
        if (!teams || teams.length < 2) {
            return null;
        }

        // Extract league
        const league = await extractLeagueFromElement(element);

        // Extract time/status
        const datetime = await extractDateTimeFromElement(element);
        const status = await extractStatusFromElement(element);

        // Extract match ID (from URL or data attribute)
        const matchId = await extractMatchIdFromElement(element);

        // Click to expand odds if needed
        try {
            await element.click();
            await sleep(500);
        } catch (e) {
            log.debug('Could not click match element to expand');
        }

        // Extract odds/markets
        const markets = [];
        for (const betType of betTypes) {
            try {
                const market = await extractMarketFromElement(element, betType, page);
                if (market) {
                    markets.push(market);
                }
            } catch (error) {
                log.debug(`Could not extract ${betType} market: ${error.message}`);
            }
        }

        // Get current URL
        const url = page.url();

        return {
            matchId: matchId || generateMatchId(teams),
            sport,
            league: league || 'Unknown',
            teams,
            datetime: datetime || new Date().toISOString(),
            status: status || 'upcoming',
            url,
            markets
        };

    } catch (error) {
        log.error(`Error extracting match from element: ${error.message}`);
        return null;
    }
}

/**
 * Extract team names from match element
 */
async function extractTeamsFromElement(element) {
    try {
        // Try multiple selector patterns
        const teamSelectors = [
            SELECTORS.matchTeams,
            '.participant-name',
            '.team-name',
            '[class*="team"]',
            '[class*="participant"]'
        ];

        for (const selector of teamSelectors) {
            const teamElements = await element.$$(selector);
            if (teamElements.length >= 2) {
                const teams = await Promise.all(
                    teamElements.map(async (el) => {
                        const text = await el.textContent();
                        return text.trim();
                    })
                );
                return teams.slice(0, 2);
            }
        }

        // Fallback: try to parse from text content
        const text = await element.textContent();
        const match = text.match(/(.+?)\s+v\s+(.+)/i);
        if (match) {
            return [match[1].trim(), match[2].trim()];
        }

        return null;
    } catch (error) {
        return null;
    }
}

/**
 * Extract league name from match element
 */
async function extractLeagueFromElement(element) {
    try {
        const leagueEl = await element.$(SELECTORS.leagueName);
        if (leagueEl) {
            return (await leagueEl.textContent()).trim();
        }

        // Try to find league in parent elements
        const parentLeague = await element.$('xpath=ancestor::*[contains(@class, "league") or contains(@class, "competition")]');
        if (parentLeague) {
            return (await parentLeague.textContent()).trim();
        }

        return 'Unknown';
    } catch (error) {
        return 'Unknown';
    }
}

/**
 * Extract date/time from match element
 */
async function extractDateTimeFromElement(element) {
    try {
        const timeEl = await element.$(SELECTORS.matchTime);
        if (timeEl) {
            const timeText = await timeEl.textContent();
            // Try to parse time
            return new Date(timeText.trim()).toISOString();
        }
    } catch (error) {
        // Return current time if can't parse
    }
    return new Date().toISOString();
}

/**
 * Extract match status
 */
async function extractStatusFromElement(element) {
    try {
        const text = await element.textContent();
        if (text.includes('LIVE') || text.includes('In-Play')) {
            return 'live';
        }
        if (text.includes('FT') || text.includes('Finished')) {
            return 'finished';
        }
        return 'upcoming';
    } catch (error) {
        return 'upcoming';
    }
}

/**
 * Extract match ID from element
 */
async function extractMatchIdFromElement(element) {
    try {
        const id = await element.getAttribute('data-id')
            || await element.getAttribute('data-event-id')
            || await element.getAttribute('id');
        return id;
    } catch (error) {
        return null;
    }
}

/**
 * Extract market/odds from match element
 */
async function extractMarketFromElement(element, betType, page) {
    const marketConfig = BET_TYPE_SELECTORS[betType];
    if (!marketConfig) {
        return null;
    }

    try {
        // Find odds elements
        const oddsElements = await element.$$(SELECTORS.oddsButton);

        if (oddsElements.length === 0) {
            return null;
        }

        const odds = {};

        // Extract odds based on bet type
        if (betType === '1X2' && oddsElements.length >= 3) {
            odds.home = await extractOddsValue(oddsElements[0]);
            odds.draw = await extractOddsValue(oddsElements[1]);
            odds.away = await extractOddsValue(oddsElements[2]);
        } else if (betType === 'Over/Under' && oddsElements.length >= 2) {
            odds.over = await extractOddsValue(oddsElements[0]);
            odds.under = await extractOddsValue(oddsElements[1]);
        } else {
            // Generic extraction
            for (let i = 0; i < oddsElements.length; i++) {
                odds[`option${i + 1}`] = await extractOddsValue(oddsElements[i]);
            }
        }

        return {
            type: betType,
            odds,
            timestamp: new Date().toISOString()
        };

    } catch (error) {
        return null;
    }
}

/**
 * Extract odds value from element
 */
async function extractOddsValue(element) {
    try {
        const text = await element.textContent();
        const cleaned = text.trim().replace(/\s+/g, '');

        // Try to parse as decimal
        const decimal = parseFloat(cleaned);
        if (!isNaN(decimal)) {
            return decimal;
        }

        // Try to parse as fraction (e.g., "5/2")
        const fractionMatch = cleaned.match(/(\d+)\/(\d+)/);
        if (fractionMatch) {
            const numerator = parseInt(fractionMatch[1]);
            const denominator = parseInt(fractionMatch[2]);
            return 1 + (numerator / denominator);
        }

        return null;
    } catch (error) {
        return null;
    }
}

/**
 * Generate match ID from teams
 */
function generateMatchId(teams) {
    const timestamp = Date.now();
    const teamSlug = teams.join('-').replace(/\s+/g, '-').toLowerCase();
    return `${teamSlug}-${timestamp}`;
}
