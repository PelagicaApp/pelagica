import SectionScroller from '@/components/SectionScroller';
import { Skeleton } from '@/components/ui/skeleton';
import { buildPlayerUrl } from '@/utils/playerUrl';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import {
    getBackdropUrl,
    getPrimaryImageUrl,
    ticksToReadableMusicTime,
    ticksToReadableTime,
    useSpecialFeatures,
} from '@pelagica/core';
import { Dot, ImageOff, Play } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

interface ExtrasRowProps {
    title?: React.ReactNode;
    item: BaseItemDto;
}

const skeletonItems = Array.from({ length: 4 }, (_, index) => (
    <div key={index} className="w-48 lg:w-64 2xl:w-80">
        <Skeleton className="w-full aspect-video rounded-md mb-2" />
        <Skeleton className="w-40 lg:w-52 h-4 mb-1" />
        <Skeleton className="w-24 h-3" />
    </div>
));

const ExtraCard = ({ extra, parent }: { extra: BaseItemDto; parent: BaseItemDto }) => {
    const { t } = useTranslation('item');
    const location = useLocation();
    const [imageIndex, setImageIndex] = useState(0);

    const imageUrls = useMemo(() => {
        const urls: string[] = [];
        const size = { width: 640 };
        if (extra.Id && extra.ImageTags?.Primary) {
            urls.push(getPrimaryImageUrl(extra.Id, size, extra.ImageTags.Primary));
        }
        if (parent.Id && parent.BackdropImageTags?.length) {
            urls.push(getBackdropUrl(parent.Id, size, parent.BackdropImageTags[0]));
        }
        return urls;
    }, [extra, parent]);

    const imageSrc = imageUrls[imageIndex];
    const typeLabel = extra.ExtraType ? t(`extra_type_${extra.ExtraType}`) : null;
    const runtime = extra.RunTimeTicks
        ? extra.RunTimeTicks >= 36_000_000_000
            ? ticksToReadableTime(extra.RunTimeTicks)
            : ticksToReadableMusicTime(extra.RunTimeTicks)
        : null;

    const watched = extra.UserData?.PlaybackPositionTicks ?? 0;
    const progress = extra.RunTimeTicks ? (watched / extra.RunTimeTicks) * 100 : 0;

    return (
        <Link
            to={buildPlayerUrl(extra.Id!, location.pathname + location.search)}
            className="group shrink-0 w-48 lg:w-64 2xl:w-80"
            title={extra.Name ?? undefined}
        >
            <div className="relative w-full aspect-video rounded-md overflow-hidden">
                {!imageSrc ? (
                    <div className="w-full h-full bg-muted flex items-center justify-center rounded-md">
                        <ImageOff className="w-12 h-12 text-muted-foreground" />
                    </div>
                ) : (
                    <img
                        src={imageSrc}
                        alt={extra.Name || ''}
                        loading="lazy"
                        className="w-full h-full object-cover rounded-md group-hover:opacity-75 transition-all group-hover:scale-105"
                        onError={() => setImageIndex((index) => index + 1)}
                    />
                )}
                {progress > 0 && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-700">
                        <div style={{ width: `${progress}%` }} className="h-full bg-brand" />
                    </div>
                )}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-black/60 rounded-full p-4">
                        <Play className="w-6 h-6 text-white fill-white" />
                    </div>
                </div>
                <div className="absolute inset-0 rounded-md pointer-events-none poster-card-outline z-20" />
            </div>
            <p className="mt-2 text-sm line-clamp-1 text-ellipsis break-all">{extra.Name}</p>
            <div className="flex items-center text-xs text-muted-foreground">
                {typeLabel && <span className="truncate">{typeLabel}</span>}
                {typeLabel && runtime && <Dot className="w-5 shrink-0" />}
                {runtime && <span className="whitespace-nowrap">{runtime}</span>}
            </div>
        </Link>
    );
};

const ExtrasRow: React.FC<ExtrasRowProps> = memo(({ title, item }) => {
    const { data: extras, isLoading } = useSpecialFeatures(item.Id);

    const itemElements = useMemo(
        () =>
            (extras ?? [])
                .filter((extra) => extra.Id)
                .map((extra) => <ExtraCard key={extra.Id} extra={extra} parent={item} />),
        [extras, item]
    );

    if (isLoading) {
        return <SectionScroller title={title} items={skeletonItems} />;
    }

    if (itemElements.length === 0) return null;

    return <SectionScroller title={title} items={itemElements} />;
});

ExtrasRow.displayName = 'ExtrasRow';

export default ExtrasRow;
