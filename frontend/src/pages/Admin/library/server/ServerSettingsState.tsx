import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui/skeleton';

/** Shows a skeleton while the server configuration loads, or an error if it couldn't. */
export const ServerSettingsState = ({
    isLoading,
    isError,
    children,
}: {
    isLoading: boolean;
    isError: boolean;
    children: ReactNode;
}) => {
    const { t } = useTranslation('admin');
    if (isError) {
        return <p className="text-sm text-muted-foreground">{t('server_settings_error')}</p>;
    }
    if (isLoading) {
        return (
            <div className="rounded-2xl border border-border bg-background/60 p-4 flex flex-col gap-3">
                <Skeleton className="h-4 w-40" />
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full rounded-xl" />
                ))}
            </div>
        );
    }
    return <div className="flex flex-col gap-4">{children}</div>;
};
