import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useTranslation } from 'react-i18next';
import { Circle, CircleDot } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CATEGORY_STYLES, getProgramCategory } from './liveTvUtils';

const CATEGORY_LABEL_KEYS = {
    movie: 'live:filter_movies',
    sports: 'live:filter_sports',
    news: 'live:filter_news',
    kids: 'live:filter_kids',
    series: 'live:filter_series',
} as const;

interface ProgramBadgesProps {
    program: BaseItemDto;
    showCategory?: boolean;
    showRecording?: boolean;
    className?: string;
}

const badgeClass =
    'inline-flex items-center gap-1 rounded px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide leading-4';

const ProgramBadges = ({
    program,
    showCategory = true,
    showRecording = true,
    className,
}: ProgramBadgesProps) => {
    const { t } = useTranslation('live');
    const category = getProgramCategory(program);

    const badges = [
        showCategory && category && (
            <span key="category" className={cn(badgeClass, CATEGORY_STYLES[category].tag)}>
                {t(CATEGORY_LABEL_KEYS[category])}
            </span>
        ),
        program.IsLive && (
            <span
                key="live"
                className={cn(badgeClass, 'bg-red-500/15 text-red-600 dark:text-red-400')}
            >
                {t('badge_live')}
            </span>
        ),
        program.IsPremiere && (
            <span key="premiere" className={cn(badgeClass, 'bg-primary/15 text-primary')}>
                {t('badge_premiere')}
            </span>
        ),
        program.IsRepeat && (
            <span key="repeat" className={cn(badgeClass, 'bg-muted text-muted-foreground')}>
                {t('badge_repeat')}
            </span>
        ),
        showRecording && (program.TimerId || program.SeriesTimerId) && (
            <span
                key="recording"
                className={cn(badgeClass, 'text-red-600 dark:text-red-400 px-0')}
                title={
                    program.SeriesTimerId
                        ? t('series_recording_scheduled')
                        : t('recording_scheduled')
                }
            >
                {program.SeriesTimerId ? (
                    <CircleDot className="size-3" />
                ) : (
                    <Circle className="size-3 fill-current" />
                )}
            </span>
        ),
    ].filter(Boolean);

    if (badges.length === 0) return null;
    return <div className={cn('flex flex-wrap items-center gap-1', className)}>{badges}</div>;
};

export default ProgramBadges;
