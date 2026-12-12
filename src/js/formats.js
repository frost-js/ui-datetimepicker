/** @import { DateTimePickerOptions } from './date-time-picker.js'; */

const dayPeriods = {};
const defaultFormats = {};
const defaultDateFormats = {};
const defaultTimeFormats = {};

/**
 * Checks a locale for day period component (and cache).
 * @param {string} locale The locale to check.
 * @returns {boolean} Whether the locale uses a day period component.
 */
export function checkDayPeriod(locale) {
    if (!(locale in dayPeriods)) {
        const formatter = new Intl.DateTimeFormat(locale, {
            hour: '2-digit',
        });

        dayPeriods[locale] = Boolean(
            formatter.formatToParts(new Date())
                .find((part) => part.type === 'dayPeriod'),
        );
    }

    return dayPeriods[locale];
}

/**
 * Gets the default date format for a locale.
 * @param {string} locale The input locale.
 * @returns {string} The default date format.
 */
export function getDefaultDateFormat(locale) {
    if (!(locale in defaultDateFormats)) {
        defaultDateFormats[locale] = formatFromParts(locale, {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        });
    }

    return defaultDateFormats[locale];
}

/**
 * Gets the default format for a locale.
 * @param {string} locale The input locale.
 * @param {boolean} [hasDayPeriod] Whether to use a 12-hour clock; defaults to the locale.
 * @returns {string} The default format.
 */
export function getDefaultFormat(locale, hasDayPeriod = checkDayPeriod(locale)) {
    const key = `${locale}:${hasDayPeriod}`;

    if (!(key in defaultFormats)) {
        defaultFormats[key] = formatFromParts(locale, {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        }, hasDayPeriod);
    }

    return defaultFormats[key];
}

/**
 * Gets the default time format for a locale.
 * @param {string} locale The input locale.
 * @param {boolean} [hasDayPeriod] Whether to use a 12-hour clock; defaults to the locale.
 * @returns {string} The default time format.
 */
export function getDefaultTimeFormat(locale, hasDayPeriod = checkDayPeriod(locale)) {
    const key = `${locale}:${hasDayPeriod}`;

    if (!(key in defaultTimeFormats)) {
        defaultTimeFormats[key] = formatFromParts(locale, {
            hour: '2-digit',
            minute: '2-digit',
        }, hasDayPeriod);
    }

    return defaultTimeFormats[key];
}

/**
 * Resolves the format and calendar views for a selection mode.
 * @param {DateTimePickerOptions} options The picker options.
 * @param {string} locale The resolved locale.
 * @returns {object} The format, enabled fields and calendar views.
 */
export function getFormatInfo(options, locale) {
    let useDayPeriod = checkDayPeriod(locale);
    const pattern = options.format || (options.multiDate || options.range ?
        getDefaultDateFormat(locale) :
        getDefaultFormat(locale, useDayPeriod));

    let hasYear = false;
    let hasMonth = false;
    let hasDate = false;
    let hasHours = false;
    let hasMinutes = false;

    const tokens = pattern.matchAll(/([a-z])\1*|'[^']*'/ig);
    for (const token of tokens) {
        if (!token[1]) {
            continue;
        }

        switch (token[1]) {
            case 'y':
            case 'Y':
                hasYear = true;
                break;
            case 'M':
            case 'L':
                hasMonth = true;
                break;
            case 'd':
            case 'D':
                hasDate = true;
                break;
            case 'h':
            case 'K':
                useDayPeriod = true;
                hasHours = true;
                break;
            case 'H':
            case 'k':
                useDayPeriod = false;
                hasHours = true;
                break;
            case 'm':
                hasMinutes = true;
                break;
        }
    }

    if (hasDate && !hasMonth) {
        throw new Error('Date selector requires a month.');
    }

    if (hasMonth && !hasYear) {
        throw new Error('Month selector requires a year.');
    }

    if (hasMinutes && !hasHours) {
        throw new Error('Minute selector requires hours.');
    }

    if (hasHours && hasYear && !hasDate) {
        throw new Error('Date/time selector requires a day of month.');
    }

    if (hasHours && options.multiDate) {
        throw new Error('Time selector cannot be used with multiDate option.');
    }

    if (options.range) {
        if (options.multiDate) {
            throw new Error('Range selection cannot be used with multiDate option.');
        }

        if (!hasDate || hasHours) {
            throw new Error('Range selection requires a date-only format with year, month, and day.');
        }

        if (typeof options.rangeSeparator !== 'string' || !options.rangeSeparator.length) {
            throw new TypeError('rangeSeparator must be a nonempty string.');
        }
    }

    const views = [];
    if (hasDate) {
        views.push('days');
    }
    if (hasMonth) {
        views.push('months');
    }
    if (hasYear) {
        views.push('years');
    }

    const minView = views[0];
    const defaultView = views.includes(options.defaultView) ? options.defaultView : minView;

    return { pattern, hasYear, hasMonth, hasDate, hasHours, hasMinutes, useDayPeriod, minView, defaultView };
}

/**
 * Creates a date format from a locale and options.
 * @param {string} locale The input locale.
 * @param {Intl.DateTimeFormatOptions} options Options for the formatter.
 * @param {boolean} [hasDayPeriod] Whether to use a 12-hour clock.
 * @returns {string} The date format.
 */
function formatFromParts(locale, options, hasDayPeriod) {
    const formatter = new Intl.DateTimeFormat(locale, {
        ...options,
        hour12: hasDayPeriod,
    });

    return formatter.formatToParts(new Date())
        .map(
            (part) => {
                switch (part.type) {
                    case 'year':
                        return 'yyyy';
                    case 'month':
                        return 'MM';
                    case 'day':
                        return 'dd';
                    case 'hour':
                        return hasDayPeriod ?
                            'hh' :
                            'HH';
                    case 'minute':
                        return 'mm';
                    case 'dayPeriod':
                        return 'a';
                }

                if (part.value === ', ') {
                    return ' ';
                }

                if (!/[a-z]/i.test(part.value)) {
                    return part.value;
                }

                return `'${part.value}'`;
            },
        ).join('');
}
