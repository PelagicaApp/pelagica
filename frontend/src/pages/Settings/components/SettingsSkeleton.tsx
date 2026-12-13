import { memo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export const SettingsSkeleton = memo(() => (
    <div className="flex flex-col gap-4">
        {Array.from({ length: 2 }).map((_, section) => (
            <div
                key={section}
                className="rounded-2xl border border-border bg-background/60 p-4 flex flex-col gap-3"
            >
                <Skeleton className="h-4 w-40" />
                {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full rounded-xl" />
                ))}
            </div>
        ))}
    </div>
));
