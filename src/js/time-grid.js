/** @import DateTime from '@fr0st/datetime'; */

import $ from '@fr0st/query';
import { createGrid, createTable } from './helpers.js';

/**
 * Builds time choices while preserving lower-order time fields and DST boundaries.
 * @param {object} options The view settings.
 * @param {Record<string, string>} options.classes The component classes.
 * @param {Record<string, string>} options.icons The component icons.
 * @param {DateTime|null} options.date The selected date.
 * @param {DateTime} options.initial The initial focus date.
 * @param {boolean} options.hours Whether to render hours.
 * @param {number} options.minuteStepping The minute increment.
 * @param {(date: DateTime, granularity: string) => boolean|null} options.validate Returns null if disposed.
 * @param {(item: HTMLElement, focused: boolean) => void} options.addItem Registers a keyboard target.
 * @returns {HTMLTableElement} The time grid.
 */
export function createTimeGrid({ classes, icons, date, initial, hours, minuteStepping, validate, addItem }) {
    const last = hours ? initial.endOfDay() : initial.endOfHour();
    const stepping = minuteStepping === 1 ? 5 : minuteStepping;
    const matches = (date, current) => hours ? date.isSameHour(current) : date.isSameMinute(current);

    return createTable(classes, icons, {
        borderless: true,
        body: (tbody) => {
            const row = createGrid(classes, tbody);
            let current = hours ? initial.withHours(0) : initial.withMinutes(0);

            while (hours ? current.isSameOrBeforeHour(last) : current.isSameOrBeforeMinute(last)) {
                const text = current.format(hours ? 'HH' : 'mm');
                const item = $.create(hours ? 'div' : 'span', {
                    text,
                    class: hours ? classes.hourColumn : classes.timeColumn,
                    attributes: { 'aria-label': text, 'tabindex': -1 },
                });
                $.append(row, item);

                const valid = validate(current, hours ? 'hour' : 'minute');
                if (valid === null) {
                    return;
                }

                if (valid) {
                    $.addClass(item, classes.action);
                    $.setDataset(item, hours ?
                        { uiAction: 'setHours', uiHour: current.getHours() } :
                        { uiAction: 'setMinutes', uiMinute: current.getMinutes() },
                    );
                    $.setAttribute(item, { role: 'button' });
                } else {
                    $.addClass(item, classes.disabled);
                }

                addItem(item, matches(initial, current));
                if (date && matches(date, current)) {
                    $.addClass(item, classes.active);
                    $.setAttribute(item, { 'aria-pressed': true });
                }

                current = hours ? current.addHour() : current.addMinutes(stepping);
            }
        },
    });
}
