import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useActivityLog } from '@pelagica/core';
import { ActivityEntryRow, ActivityRowsSkeleton } from './ActivityEntryRow';

export const ActivityList = ({ limit = 10 }: { limit?: number }) => {
    const { t } = useTranslation('admin');
    const { data, isLoading, isError } = useActivityLog({ limit });
    const entries = data?.Items ?? [];

    return (
        <section className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
                <h2 className="font-semibold">{t('recent_activity')}</h2>
                <Link
                    to="/admin/activity"
                    className="text-sm text-muted-foreground hover:text-foreground"
                >
                    {t('view_all')}
                </Link>
            </div>

            {isLoading && <ActivityRowsSkeleton />}

            {isError && <p className="text-sm text-muted-foreground">{t('activity_error')}</p>}

            {data && entries.length === 0 && (
                <p className="text-sm text-muted-foreground">{t('activity_empty')}</p>
            )}

            {entries.length > 0 && (
                <ul className="flex flex-col gap-3">
                    {entries.map((entry) => (
                        <ActivityEntryRow key={entry.Id} entry={entry} />
                    ))}
                </ul>
            )}
        </section>
    );
};
