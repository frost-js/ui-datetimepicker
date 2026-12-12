/** @import { DateInput } from './date-time-picker.js'; */

import DateTime from '@fr0st/datetime';
import $ from '@fr0st/query';
import { isAfterInstant, isBeforeInstant } from './comparisons.js';

/**
 * Clamps a date between min and max dates.
 * @param {DateTime} date The input date.
 * @param {DateTime|null} min The lower bound.
 * @param {DateTime|null} max The upper bound.
 * @returns {DateTime} The clamped date.
 */
export function clampDate(date, min, max) {
    if (min && !isAfterInstant(date, min)) {
        date = min;
    }

    if (max && !isBeforeInstant(date, max)) {
        date = max;
    }

    return date;
}

/**
 * Clamps a date to the nearest stepping interval.
 * @param {DateTime|null} date The input date.
 * @param {number} step The minute interval.
 * @returns {DateTime|null} The clamped date.
 */
export function clampStepping(date, step) {
    if (!date || step === 1) {
        return date;
    }

    const minutes = date.getMinutes();
    const stepMinutes = Math.min($._toStep(minutes, step), 60);

    if (minutes !== stepMinutes) {
        return date.withMinutes(stepMinutes);
    }

    return date;
}

/**
 * Parses a date input. Strings use the configured format or altFormats.
 * @param {DateInput} date The date to parse.
 * @param {string} format The primary format.
 * @param {string[]} altFormats Additional accepted formats.
 * @param {{locale: string, timeZone: string}} dateOptions The date settings.
 * @returns {DateTime|null} The parsed date, or null for missing or invalid input.
 */
export function parseDate(date, format, altFormats, dateOptions) {
    if (date === null || date === undefined || date === '') {
        return null;
    }

    if (date instanceof DateTime) {
        return date.isValid && Number.isFinite(date.getTimestamp()) ?
            date.withLocale(dateOptions.locale).withTimeZone(dateOptions.timeZone) :
            null;
    }

    if (typeof date === 'string') {
        return parseFormattedDate(date.trim(), [format, ...altFormats], dateOptions);
    }

    let parsed;

    try {
        if (date instanceof Date && Number.isFinite(date.getTime())) {
            parsed = DateTime.fromDate(date, dateOptions);
        } else if (typeof date === 'number' && Number.isFinite(date)) {
            parsed = DateTime.fromTimestamp(date, dateOptions);
        } else if (
            Array.isArray(date) &&
            date.length &&
            date.length <= 7 &&
            date.every((value) => Number.isFinite(value))
        ) {
            parsed = DateTime.fromArray(date, dateOptions);
        }
    } catch {
        return null;
    }

    return parsed?.isValid && Number.isFinite(parsed.getTimestamp()) ? parsed : null;
}

/**
 * Tries the configured formats in priority order.
 * @param {string} date The trimmed date string.
 * @param {string[]} formats The accepted formats.
 * @param {{locale: string, timeZone: string}} dateOptions The date settings.
 * @returns {DateTime|null} The first valid date.
 */
function parseFormattedDate(date, formats, dateOptions) {
    if (!date) {
        return null;
    }

    for (const format of formats) {
        try {
            const newDate = DateTime.fromFormat(format, date, dateOptions);

            if (!newDate.isValid) {
                continue;
            }

            return newDate;
        } catch {
            // A format mismatch may still match one of the alternate formats.
        }
    }

    return null;
}
