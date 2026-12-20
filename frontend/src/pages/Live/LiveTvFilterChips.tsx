import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';
import { Baby, Clapperboard, Heart, LayoutGrid, Newspaper, Trophy, Tv } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ALL_CATEGORY_FILTERS, type ChannelCategoryFilter } from './liveTvChannelFilters';

const CATEGORY_FILTER_ICONS: Record<ChannelCategoryFilter, JSX.Element> = {
    all: <LayoutGrid />,
    favorites: <Heart />,
    movies: <Clapperboard />,
    series: <Tv />,
    news: <Newspaper />,
    kids: <Baby />,
    sports: <Trophy />,
};

interface LiveTvFilterChipsProps {
    value: ChannelCategoryFilter;
    onChange: (value: ChannelCategoryFilter) => void;
}

const LiveTvFilterChips = ({ value, onChange }: LiveTvFilterChipsProps) => {
    const { t } = useTranslation('live');

    return (
        <div
            role="radiogroup"
            className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1 py-0.5"
        >
            {ALL_CATEGORY_FILTERS.map((filter) => {
                const active = filter === value;
                return (
                    <button
                        key={filter}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChange(filter)}
                        className={cn(
                            'flex shrink-0 items-center gap-1.5 rounded-full border px-3 h-8 text-sm transition-colors cursor-pointer [&>svg]:size-3.5',
                            active
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-background hover:bg-muted text-muted-foreground hover:text-foreground'
                        )}
                    >
                        {CATEGORY_FILTER_ICONS[filter]}
                        {t(`filter_${filter}`)}
                    </button>
                );
            })}
        </div>
    );
};

export default LiveTvFilterChips;
