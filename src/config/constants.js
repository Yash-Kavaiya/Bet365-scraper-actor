/**
 * Configuration constants for Bet365 scraping
 */

// Base URLs
export const BASE_URL = 'https://www.bet365.com';
export const MOBILE_BASE_URL = 'https://mobile.bet365.com';

// Sport-specific URLs and API endpoints
export const SPORT_URLS = {
    'football': {
        web: `${BASE_URL}/#/HO/`,
        mobile: `${MOBILE_BASE_URL}/sport/football`,
        api: '/api/inplaydiary/v1/inplaydiary?sportid=1'
    },
    'basketball': {
        web: `${BASE_URL}/#/HO/`,
        mobile: `${MOBILE_BASE_URL}/sport/basketball`,
        api: '/api/inplaydiary/v1/inplaydiary?sportid=18'
    },
    'tennis': {
        web: `${BASE_URL}/#/HO/`,
        mobile: `${MOBILE_BASE_URL}/sport/tennis`,
        api: '/api/inplaydiary/v1/inplaydiary?sportid=13'
    },
    'horse-racing': {
        web: `${BASE_URL}/#/HO/`,
        mobile: `${MOBILE_BASE_URL}/sport/horse-racing`,
        api: '/api/horseracing/v1/races'
    },
    'ice-hockey': {
        web: `${BASE_URL}/#/HO/`,
        mobile: `${MOBILE_BASE_URL}/sport/ice-hockey`,
        api: '/api/inplaydiary/v1/inplaydiary?sportid=17'
    },
    'baseball': {
        web: `${BASE_URL}/#/HO/`,
        mobile: `${MOBILE_BASE_URL}/sport/baseball`,
        api: '/api/inplaydiary/v1/inplaydiary?sportid=16'
    },
    'american-football': {
        web: `${BASE_URL}/#/HO/`,
        mobile: `${MOBILE_BASE_URL}/sport/american-football`,
        api: '/api/inplaydiary/v1/inplaydiary?sportid=15'
    },
    'cricket': {
        web: `${BASE_URL}/#/HO/`,
        mobile: `${MOBILE_BASE_URL}/sport/cricket`,
        api: '/api/inplaydiary/v1/inplaydiary?sportid=3'
    },
    'volleyball': {
        web: `${BASE_URL}/#/HO/`,
        mobile: `${MOBILE_BASE_URL}/sport/volleyball`,
        api: '/api/inplaydiary/v1/inplaydiary?sportid=91'
    },
    'handball': {
        web: `${BASE_URL}/#/HO/`,
        mobile: `${MOBILE_BASE_URL}/sport/handball`,
        api: '/api/inplaydiary/v1/inplaydiary?sportid=78'
    }
};

// CSS Selectors for browser-based scraping
export const SELECTORS = {
    // Match containers
    matchContainer: '.sl-CouponParticipantWithBookCloses',
    matchCard: '.sl-MarketCouponItem',
    liveMatch: '.ipe-EventHeader',

    // Match details
    matchTeams: '.sl-CouponParticipantWithBookCloses_Name',
    matchTime: '.sl-CouponParticipantWithBookCloses_BookCloses',
    matchScore: '.ipe-EventHeader_Score',
    leagueName: '.sl-MarketCouponAdvancedBase_CN',

    // Odds and markets
    marketGroup: '.sl-MarketGroup',
    marketName: '.sl-MarketHeaderButton_Text',
    oddsButton: '.sl-Fraction',
    oddsValue: '.sl-Fraction_Numerator, .sl-Fraction_Denominator',

    // Navigation
    sportMenu: '.wl-SplashCoordinator',
    leagueMenu: '.sl-MarketGroupButton'
};

// Bet type mappings
export const BET_TYPE_SELECTORS = {
    '1X2': {
        selector: '[data-markettype="match-result"]',
        outcomes: ['home', 'draw', 'away']
    },
    'Over/Under': {
        selector: '[data-markettype="over-under"]',
        outcomes: ['over', 'under']
    },
    'Handicap': {
        selector: '[data-markettype="handicap"]',
        outcomes: ['home', 'away']
    },
    'Both Teams to Score': {
        selector: '[data-markettype="btts"]',
        outcomes: ['yes', 'no']
    },
    'Correct Score': {
        selector: '[data-markettype="correct-score"]',
        outcomes: []
    },
    'Half Time/Full Time': {
        selector: '[data-markettype="ht-ft"]',
        outcomes: []
    },
    'Double Chance': {
        selector: '[data-markettype="double-chance"]',
        outcomes: ['1X', '12', 'X2']
    },
    'Draw No Bet': {
        selector: '[data-markettype="draw-no-bet"]',
        outcomes: ['home', 'away']
    }
};

// API Headers (common headers used by Bet365)
export const API_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept-Encoding': 'gzip, deflate, br',
    'Origin': BASE_URL,
    'Referer': BASE_URL,
    'Sec-Fetch-Dest': 'empty',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Site': 'same-origin'
};

// Retry configuration
export const RETRY_CONFIG = {
    maxRetries: 3,
    retryDelay: 2000,
    exponentialBackoff: true
};

// Rate limiting
export const RATE_LIMITS = {
    requestsPerMinute: 30,
    delayBetweenRequests: 2000,
    maxConcurrentRequests: 5
};

// Timeouts
export const TIMEOUTS = {
    pageLoad: 30000,
    navigation: 20000,
    apiRequest: 15000
};

// User agents for rotation (anti-detection)
export const USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
];

export default {
    BASE_URL,
    MOBILE_BASE_URL,
    SPORT_URLS,
    SELECTORS,
    BET_TYPE_SELECTORS,
    API_HEADERS,
    RETRY_CONFIG,
    RATE_LIMITS,
    TIMEOUTS,
    USER_AGENTS
};
