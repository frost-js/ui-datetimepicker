/** @import DateTime from '@fr0st/datetime'; */

/**
 * @typedef {object} TimeChoice
 * @property {DateTime} date The candidate including lower-order fields.
 * @property {string} text The formatted label.
 * @property {object} dataset The action and value to select.
 * @property {boolean} focused Whether the candidate matches the initial focus.
 * @property {boolean} active Whether the candidate matches the selection.
 */

/**
 * Walks the local day using calendar arithmetic across daylight saving changes.
 * @param {DateTime} initial The focus date.
 * @param {DateTime|null} selected The current selection.
 * @yields {TimeChoice} The next local hour.
 */
export function* hourChoices(initial, selected) {
    const last = initial.endOfDay();
    for (let date = initial.withHours(0); date.isSameOrBeforeHour(last); date = date.addHour()) {
        yield {
            date,
            text: date.format('HH'),
            dataset: { uiAction: 'setHours', uiHour: date.getHours() },
            focused: initial.isSameHour(date),
            active: Boolean(selected?.isSameHour(date)),
        };
    }
}

/**
 * Uses a five-minute grid for single-minute entry, preserving the input's finer precision.
 * @param {DateTime} initial The focus date.
 * @param {DateTime|null} selected The current selection.
 * @param {number} stepping The configured minute increment.
 * @yields {TimeChoice} The next minute in this hour.
 */
export function* minuteChoices(initial, selected, stepping) {
    const last = initial.endOfHour();
    const step = stepping === 1 ? 5 : stepping;
    for (let date = initial.withMinutes(0); date.isSameOrBeforeMinute(last); date = date.addMinutes(step)) {
        yield {
            date,
            text: date.format('mm'),
            dataset: { uiAction: 'setMinutes', uiMinute: date.getMinutes() },
            focused: initial.isSameMinute(date),
            active: Boolean(selected?.isSameMinute(date)),
        };
    }
}
