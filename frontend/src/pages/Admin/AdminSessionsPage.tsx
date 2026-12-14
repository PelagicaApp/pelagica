import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageSquare } from 'lucide-react';
import type { SessionInfoDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useSessions } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SessionCard } from './sessions/SessionCard';
import { SendMessageDialog } from './sessions/SendMessageDialog';
import { canSendMessage } from './sessions/sessionDisplay';

const byLastActivity = (a: SessionInfoDto, b: SessionInfoDto) =>
    new Date(b.LastActivityDate ?? 0).getTime() - new Date(a.LastActivityDate ?? 0).getTime();

const SessionsSkeleton = () => (
    <ul className="grid gap-4 xl:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
            <li
                key={i}
                className="rounded-2xl border border-border bg-background/60 p-4 flex flex-col gap-4"
            >
                <div className="flex items-center gap-3">
                    <Skeleton className="size-9 rounded-full" />
                    <div className="flex flex-col gap-1.5 flex-1">
                        <Skeleton className="h-3.5 w-40" />
                        <Skeleton className="h-3 w-28" />
                    </div>
                </div>
                <div className="flex gap-3">
                    <Skeleton className="h-16 aspect-video rounded-lg" />
                    <div className="flex flex-col justify-center gap-1.5 flex-1">
                        <Skeleton className="h-3.5 w-1/2" />
                        <Skeleton className="h-3 w-1/3" />
                    </div>
                </div>
                <Skeleton className="h-1.5 w-full rounded-full" />
            </li>
        ))}
    </ul>
);

const SessionGroup = ({ title, sessions }: { title: string; sessions: SessionInfoDto[] }) =>
    sessions.length === 0 ? null : (
        <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium text-muted-foreground">
                {title} <span className="tabular-nums">({sessions.length})</span>
            </h2>
            <ul className="grid gap-4 xl:grid-cols-2 items-start">
                {sessions.map((session) => (
                    <SessionCard key={session.Id} session={session} />
                ))}
            </ul>
        </section>
    );

const AdminSessionsPage = () => {
    const { t } = useTranslation('admin');
    const { data: sessions, isLoading, isError } = useSessions();

    const { playing, idle, messageable } = useMemo(() => {
        const all = sessions ?? [];
        return {
            playing: all.filter((session) => session.NowPlayingItem).sort(byLastActivity),
            idle: all.filter((session) => !session.NowPlayingItem).sort(byLastActivity),
            messageable: all.filter(canSendMessage),
        };
    }, [sessions]);

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <h1 className="text-2xl font-semibold">{t('sessions')}</h1>
                {messageable.length > 1 && (
                    <SendMessageDialog sessions={messageable}>
                        <Button variant="outline" className="rounded-full">
                            <MessageSquare />
                            {t('session_message_all')}
                        </Button>
                    </SendMessageDialog>
                )}
            </div>

            {isLoading && <SessionsSkeleton />}

            {isError && <p className="text-sm text-muted-foreground">{t('sessions_error')}</p>}

            {sessions && sessions.length === 0 && (
                <p className="text-sm text-muted-foreground">{t('sessions_empty')}</p>
            )}

            <SessionGroup title={t('sessions_playing')} sessions={playing} />
            <SessionGroup title={t('sessions_idle')} sessions={idle} />
        </div>
    );
};

export default AdminSessionsPage;
