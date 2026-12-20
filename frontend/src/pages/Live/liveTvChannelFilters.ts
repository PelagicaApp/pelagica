import type { LiveTvChannelFilterOptions } from '@pelagica/core';

export type ChannelCategoryFilter =
    'all' | 'favorites' | 'movies' | 'series' | 'news' | 'kids' | 'sports';

export const ALL_CATEGORY_FILTERS: ChannelCategoryFilter[] = [
    'all',
    'favorites',
    'movies',
    'series',
    'news',
    'kids',
    'sports',
];

export const CATEGORY_FILTER_OPTIONS: Record<ChannelCategoryFilter, LiveTvChannelFilterOptions> = {
    all: {},
    favorites: { isFavorite: true },
    movies: { isMovie: true },
    series: { isSeries: true },
    news: { isNews: true },
    kids: { isKids: true },
    sports: { isSports: true },
};

export function isChannelCategoryFilter(value: unknown): value is ChannelCategoryFilter {
    return ALL_CATEGORY_FILTERS.includes(value as ChannelCategoryFilter);
}
