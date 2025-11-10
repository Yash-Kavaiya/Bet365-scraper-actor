/**
 * Utility helper functions for the Bet365 Actor
 */

import { log } from 'crawlee';
import { USER_AGENTS } from '../config/constants.js';

/**
 * Sleep for specified milliseconds
 */
export function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 */
export async function retryWithBackoff(fn, maxRetries = 3, baseDelay = 1000) {
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;
            log.warning(`Attempt ${attempt}/${maxRetries} failed: ${error.message}`);

            if (attempt < maxRetries) {
                const delay = baseDelay * Math.pow(2, attempt - 1);
                log.info(`Retrying in ${delay}ms...`);
                await sleep(delay);
            }
        }
    }

    throw new Error(`Failed after ${maxRetries} attempts: ${lastError.message}`);
}

/**
 * Generate a random user agent from the pool
 */
export function generateRandomUserAgent() {
    const index = Math.floor(Math.random() * USER_AGENTS.length);
    return USER_AGENTS[index];
}

/**
 * Validate and sanitize input parameters
 */
export function validateInput(input) {
    const errors = [];

    if (!input.sports || !Array.isArray(input.sports) || input.sports.length === 0) {
        errors.push('At least one sport must be specified');
    }

    if (input.maxMatches && (input.maxMatches < 1 || input.maxMatches > 500)) {
        errors.push('maxMatches must be between 1 and 500');
    }

    if (input.maxConcurrency && (input.maxConcurrency < 1 || input.maxConcurrency > 20)) {
        errors.push('maxConcurrency must be between 1 and 20');
    }

    if (input.delayBetweenRequests && input.delayBetweenRequests < 500) {
        errors.push('delayBetweenRequests must be at least 500ms');
    }

    if (errors.length > 0) {
        throw new Error(`Input validation failed: ${errors.join(', ')}`);
    }

    return true;
}

/**
 * Format odds to consistent decimal format
 */
export function formatOdds(odds) {
    if (typeof odds === 'number') {
        return parseFloat(odds.toFixed(2));
    }

    if (typeof odds === 'string') {
        // Remove any non-numeric characters except decimal point and /
        const cleaned = odds.replace(/[^\d./]/g, '');

        // Check if fractional (e.g., "5/2")
        if (cleaned.includes('/')) {
            const [numerator, denominator] = cleaned.split('/').map(Number);
            if (!isNaN(numerator) && !isNaN(denominator) && denominator !== 0) {
                return parseFloat((1 + numerator / denominator).toFixed(2));
            }
        }

        // Try decimal
        const decimal = parseFloat(cleaned);
        if (!isNaN(decimal)) {
            return parseFloat(decimal.toFixed(2));
        }
    }

    return null;
}

/**
 * Parse date string to ISO format
 */
export function parseDateTime(dateString) {
    try {
        const date = new Date(dateString);
        if (!isNaN(date.getTime())) {
            return date.toISOString();
        }
    } catch (error) {
        log.debug(`Could not parse date: ${dateString}`);
    }
    return new Date().toISOString();
}

/**
 * Generate unique ID
 */
export function generateUniqueId(prefix = '') {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 10);
    return `${prefix}${timestamp}-${random}`;
}

/**
 * Clean and normalize text
 */
export function cleanText(text) {
    if (!text) return '';
    return text
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/\n+/g, ' ')
        .replace(/[^\w\s.-]/g, '');
}

/**
 * Check if response indicates rate limiting
 */
export function isRateLimited(error) {
    if (!error) return false;

    const errorMessage = error.message?.toLowerCase() || '';
    const statusCode = error.statusCode || error.status;

    return (
        statusCode === 429 ||
        errorMessage.includes('rate limit') ||
        errorMessage.includes('too many requests') ||
        errorMessage.includes('throttle')
    );
}

/**
 * Check if response indicates blocking/captcha
 */
export function isBlocked(error) {
    if (!error) return false;

    const errorMessage = error.message?.toLowerCase() || '';
    const statusCode = error.statusCode || error.status;

    return (
        statusCode === 403 ||
        statusCode === 451 ||
        errorMessage.includes('blocked') ||
        errorMessage.includes('captcha') ||
        errorMessage.includes('cloudflare')
    );
}

/**
 * Calculate success rate
 */
export function calculateSuccessRate(successful, failed) {
    const total = successful + failed;
    if (total === 0) return 0;
    return ((successful / total) * 100).toFixed(2);
}

/**
 * Format duration in human-readable format
 */
export function formatDuration(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
        return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    }
    if (minutes > 0) {
        return `${minutes}m ${seconds % 60}s`;
    }
    return `${seconds}s`;
}

/**
 * Chunk array into smaller arrays
 */
export function chunkArray(array, size) {
    const chunks = [];
    for (let i = 0; i < array.length; i += size) {
        chunks.push(array.slice(i, i + size));
    }
    return chunks;
}

/**
 * Remove duplicates from array of objects by key
 */
export function removeDuplicates(array, key = 'matchId') {
    const seen = new Set();
    return array.filter(item => {
        const value = item[key];
        if (seen.has(value)) {
            return false;
        }
        seen.add(value);
        return true;
    });
}

/**
 * Safe JSON parse
 */
export function safeJsonParse(str, defaultValue = null) {
    try {
        return JSON.parse(str);
    } catch (error) {
        log.debug(`JSON parse error: ${error.message}`);
        return defaultValue;
    }
}

/**
 * Create rate limiter
 */
export function createRateLimiter(requestsPerMinute) {
    const queue = [];
    const interval = 60000 / requestsPerMinute; // ms between requests

    let lastRequestTime = 0;

    return async function () {
        const now = Date.now();
        const timeSinceLastRequest = now - lastRequestTime;

        if (timeSinceLastRequest < interval) {
            const waitTime = interval - timeSinceLastRequest;
            await sleep(waitTime);
        }

        lastRequestTime = Date.now();
    };
}

/**
 * Sanitize filename
 */
export function sanitizeFilename(filename) {
    return filename
        .replace(/[^a-zA-Z0-9.-]/g, '_')
        .replace(/_{2,}/g, '_')
        .toLowerCase();
}

/**
 * Deep clone object
 */
export function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

/**
 * Merge objects deeply
 */
export function deepMerge(target, source) {
    const output = { ...target };

    if (isObject(target) && isObject(source)) {
        Object.keys(source).forEach(key => {
            if (isObject(source[key])) {
                if (!(key in target)) {
                    Object.assign(output, { [key]: source[key] });
                } else {
                    output[key] = deepMerge(target[key], source[key]);
                }
            } else {
                Object.assign(output, { [key]: source[key] });
            }
        });
    }

    return output;
}

/**
 * Check if value is an object
 */
function isObject(item) {
    return item && typeof item === 'object' && !Array.isArray(item);
}

/**
 * Extract domain from URL
 */
export function extractDomain(url) {
    try {
        const urlObj = new URL(url);
        return urlObj.hostname;
    } catch (error) {
        return null;
    }
}

/**
 * Check if URL is valid
 */
export function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (error) {
        return false;
    }
}

export default {
    sleep,
    retryWithBackoff,
    generateRandomUserAgent,
    validateInput,
    formatOdds,
    parseDateTime,
    generateUniqueId,
    cleanText,
    isRateLimited,
    isBlocked,
    calculateSuccessRate,
    formatDuration,
    chunkArray,
    removeDuplicates,
    safeJsonParse,
    createRateLimiter,
    sanitizeFilename,
    deepClone,
    deepMerge,
    extractDomain,
    isValidUrl
};
