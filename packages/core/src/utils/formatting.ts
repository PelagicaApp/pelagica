/** Jellyfin uses this for "no user" */
export const EMPTY_GUID = '00000000-0000-0000-0000-000000000000';

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * 24 * 60 * 60],
    ['month', 30 * 24 * 60 * 60],
    ['week', 7 * 24 * 60 * 60],
    ['day', 24 * 60 * 60],
    ['hour', 60 * 60],
    ['minute', 60],
];

export const formatRelativeTime = (date: string | Date, locale: string) => {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    const seconds = (new Date(date).getTime() - Date.now()) / 1000;
    for (const [unit, size] of RELATIVE_UNITS) {
        if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
    }
    return rtf.format(0, 'minute');
};

export const formatDuration = (milliseconds: number, locale: string) => {
    const seconds = Math.max(0, milliseconds / 1000);
    const [value, unit] =
        seconds < 60
            ? [Math.round(seconds), 'second']
            : seconds < 3600
              ? [Math.round(seconds / 60), 'minute']
              : [Math.round((seconds / 3600) * 10) / 10, 'hour'];

    return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short' }).format(
        value
    );
};

const BYTE_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte'];

export const formatBytes = (bytes: number, locale: string) => {
    let value = bytes;
    let unit = 0;
    while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
        value /= 1024;
        unit++;
    }
    return new Intl.NumberFormat(locale, {
        style: 'unit',
        unit: BYTE_UNITS[unit],
        unitDisplay: 'short',
        maximumFractionDigits: value < 10 ? 1 : 0,
    }).format(value);
};
