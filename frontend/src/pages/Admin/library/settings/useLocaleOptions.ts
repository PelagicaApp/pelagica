import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useCountries, useCultures } from '@pelagica/core';
import { NONE } from './features';

type Option = { value: string; label: string };

const sortOptions = (options: Option[], locale: string) =>
    options.sort((a, b) => a.label.localeCompare(b.label, locale));

export function useLocaleOptions({ withAny }: { withAny: boolean }) {
    const { t, i18n } = useTranslation('admin');
    const { data: cultures } = useCultures();
    const { data: countries } = useCountries();
    const any = useMemo(
        () => (withAny ? [{ value: NONE, label: t('library_any') }] : []),
        [withAny, t]
    );

    const languageOptions = useMemo(
        () => [
            ...any,
            ...sortOptions(
                (cultures ?? [])
                    .filter((c) => c.TwoLetterISOLanguageName)
                    .map((c) => ({
                        value: c.TwoLetterISOLanguageName!,
                        label: c.DisplayName ?? c.Name ?? c.TwoLetterISOLanguageName!,
                    })),
                i18n.language
            ),
        ],
        [any, cultures, i18n.language]
    );

    const countryOptions = useMemo(
        () => [
            ...any,
            ...sortOptions(
                (countries ?? [])
                    .filter((c) => c.TwoLetterISORegionName)
                    .map((c) => ({
                        value: c.TwoLetterISORegionName!,
                        label: c.DisplayName ?? c.Name ?? c.TwoLetterISORegionName!,
                    })),
                i18n.language
            ),
        ],
        [any, countries, i18n.language]
    );

    return { languageOptions, countryOptions };
}
