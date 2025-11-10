/**
 * API-based scraper for Bet365
 * Uses internal Bet365 APIs to fetch match and odds data
 */

import { log } from 'crawlee';
import { BASE_URL, SPORT_URLS, API_HEADERS, RETRY_CONFIG, TIMEOUTS } from '../config/constants.js';
import { sleep, retryWithBackoff, generateRandomUserAgent } from '../utils/helpers.js';

/**
 * Extract matches from Bet365 API endpoints
 */
export async function extractMatchesFromAPI({
    sport,
    leagues,
    betTypes,
    matchStatus,
    maxMatches,
    proxyConfig,
    delayBetweenRequests
}) {
    log.info(`Starting API extraction for ${sport}`);

    const matches = [];
    const sportConfig = SPORT_URLS[sport];

    if (!sportConfig || !sportConfig.api) {
        throw new Error(`No API endpoint configured for sport: ${sport}`);
    }

    try {
        // Build API URL
        const apiUrl = `${BASE_URL}${sportConfig.api}`;

        // Fetch matches from API
        const matchesData = await fetchWithRetry(apiUrl, {
            proxyConfig,
            headers: {
                ...API_HEADERS,
                'User-Agent': generateRandomUserAgent()
            },
            timeout: TIMEOUTS.apiRequest
        });

        if (!matchesData || !matchesData.events) {
            log.warning(`No events found in API response for ${sport}`);
            return matches;
        }

        // Process each event/match
        for (const event of matchesData.events) {
            // Stop if we've reached max matches
            if (matches.length >= maxMatches) {
                break;
            }

            // Filter by status if specified
            const eventStatus = determineEventStatus(event);
            if (!matchStatus.includes(eventStatus)) {
                continue;
            }

            // Extract match details
            const match = await extractMatchDetails(event, sport, betTypes, proxyConfig);

            if (match) {
                matches.push(match);
                log.debug(`Extracted match: ${match.teams.join(' vs ')}`);
            }

            // Delay between processing matches
            await sleep(delayBetweenRequests / 2);
        }

        log.info(`API extraction completed for ${sport}: ${matches.length} matches`);
        return matches;

    } catch (error) {
        log.error(`API extraction failed for ${sport}: ${error.message}`);
        throw error;
    }
}

/**
 * Fetch data from API with retry logic
 */
async function fetchWithRetry(url, options) {
    return retryWithBackoff(async () => {
        log.debug(`Fetching: ${url}`);

        // Build fetch options
        const fetchOptions = {
            method: 'GET',
            headers: options.headers || API_HEADERS,
            signal: AbortSignal.timeout(options.timeout || TIMEOUTS.apiRequest)
        };

        // Add proxy if configured
        if (options.proxyConfig) {
            const proxyUrl = await options.proxyConfig.newUrl();
            fetchOptions.agent = proxyUrl;
        }

        const response = await fetch(url, fetchOptions);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        return data;

    }, RETRY_CONFIG.maxRetries, RETRY_CONFIG.retryDelay);
}

/**
 * Extract detailed match information from event data
 */
async function extractMatchDetails(event, sport, betTypes, proxyConfig) {
    try {
        // Extract basic match information
        const match = {
            matchId: event.id || event.eventId || generateMatchId(event),
            sport: sport,
            league: event.competition?.name || event.league || 'Unknown',
            teams: extractTeamNames(event),
            datetime: parseEventDateTime(event),
            status: determineEventStatus(event),
            url: constructMatchUrl(event, sport),
            markets: []
        };

        // Extract odds/markets
        if (event.markets) {
            for (const betType of betTypes) {
                const marketData = findMarketByType(event.markets, betType);
                if (marketData) {
                    const market = {
                        type: betType,
                        odds: extractOddsFromMarket(marketData, betType),
                        timestamp: new Date().toISOString()
                    };
                    match.markets.push(market);
                }
            }
        }

        return match;

    } catch (error) {
        log.error(`Error extracting match details: ${error.message}`);
        return null;
    }
}

/**
 * Extract team names from event data
 */
function extractTeamNames(event) {
    // Try different possible field names
    if (event.teams) {
        return event.teams.map(t => t.name);
    }

    if (event.participants) {
        return event.participants.map(p => p.name);
    }

    if (event.homeTeam && event.awayTeam) {
        return [event.homeTeam.name, event.awayTeam.name];
    }

    if (event.name) {
        // Try to split match name (e.g., "Team A v Team B")
        const parts = event.name.split(/\sv\s|\svs\s/i);
        if (parts.length === 2) {
            return parts.map(p => p.trim());
        }
    }

    return ['Unknown', 'Unknown'];
}

/**
 * Parse event date/time
 */
function parseEventDateTime(event) {
    if (event.startTime) {
        return new Date(event.startTime).toISOString();
    }

    if (event.timestamp) {
        return new Date(event.timestamp * 1000).toISOString();
    }

    if (event.date) {
        return new Date(event.date).toISOString();
    }

    return new Date().toISOString();
}

/**
 * Determine event status (live, upcoming, finished)
 */
function determineEventStatus(event) {
    if (event.isLive || event.inPlay || event.status === 'live') {
        return 'live';
    }

    if (event.isFinished || event.status === 'finished') {
        return 'finished';
    }

    return 'upcoming';
}

/**
 * Construct full match URL
 */
function constructMatchUrl(event, sport) {
    const eventId = event.id || event.eventId;
    if (eventId) {
        return `${BASE_URL}/#/AC/${sport}/${eventId}/`;
    }
    return SPORT_URLS[sport]?.web || BASE_URL;
}

/**
 * Find market data by bet type
 */
function findMarketByType(markets, betType) {
    // Market name mappings
    const marketMappings = {
        '1X2': ['match result', 'match winner', '1x2'],
        'Over/Under': ['over/under', 'goals over/under', 'total goals'],
        'Handicap': ['handicap', 'asian handicap'],
        'Both Teams to Score': ['both teams to score', 'btts'],
        'Correct Score': ['correct score'],
        'Half Time/Full Time': ['half time/full time', 'ht/ft'],
        'Double Chance': ['double chance'],
        'Draw No Bet': ['draw no bet']
    };

    const targetNames = marketMappings[betType] || [betType.toLowerCase()];

    return markets.find(market => {
        const marketName = (market.name || market.type || '').toLowerCase();
        return targetNames.some(name => marketName.includes(name));
    });
}

/**
 * Extract odds from market data
 */
function extractOddsFromMarket(market, betType) {
    const odds = {};

    if (!market.selections && !market.outcomes) {
        return odds;
    }

    const selections = market.selections || market.outcomes || [];

    // Process based on bet type
    if (betType === '1X2') {
        selections.forEach(selection => {
            const name = selection.name?.toLowerCase() || '';
            if (name.includes('home') || name === '1') {
                odds.home = parseOdds(selection);
            } else if (name.includes('draw') || name === 'x') {
                odds.draw = parseOdds(selection);
            } else if (name.includes('away') || name === '2') {
                odds.away = parseOdds(selection);
            }
        });
    } else if (betType === 'Over/Under') {
        selections.forEach(selection => {
            const name = selection.name?.toLowerCase() || '';
            if (name.includes('over')) {
                odds.over = parseOdds(selection);
            } else if (name.includes('under')) {
                odds.under = parseOdds(selection);
            }
        });
    } else {
        // Generic extraction for other bet types
        selections.forEach((selection, index) => {
            const key = selection.name || `option${index + 1}`;
            odds[key] = parseOdds(selection);
        });
    }

    return odds;
}

/**
 * Parse odds from selection data
 */
function parseOdds(selection) {
    // Try different odds formats
    if (selection.odds) {
        return parseFloat(selection.odds);
    }

    if (selection.price) {
        return parseFloat(selection.price);
    }

    if (selection.decimal) {
        return parseFloat(selection.decimal);
    }

    // Try fractional odds conversion
    if (selection.fractional) {
        const [numerator, denominator] = selection.fractional.split('/').map(Number);
        return 1 + (numerator / denominator);
    }

    return null;
}

/**
 * Generate a unique match ID from event data
 */
function generateMatchId(event) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `${event.name?.replace(/\s/g, '-') || 'match'}-${timestamp}-${random}`;
}
