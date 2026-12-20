import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    Play,
    SearchIcon,
    TriangleAlert,
    Tv,
} from 'lucide-react';
import { useLiveTvProgramWindows } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from '@/components/ui/empty';
import { cn } from '@/lib/utils';
import { buildPlayerUrl } from '@/utils/playerUrl';
import ChannelLogo from './ChannelLogo';
import ProgramBadges from './ProgramBadges';
import { useProgramDetails } from './ProgramDetailsSheet';
import {
    CATEGORY_STYLES,
    formatTime,
    getChannelNumber,
    getProgramCategory,
    getWindowStart,
    groupProgramsByChannel,
    PROGRAM_WINDOW_MS,
    useNow,
} from './liveTvUtils';

const CHANNEL_COL_WIDTH = 200;
const ROW_HEIGHT = 64;
const ROW_GAP = 6;
const HEADER_HEIGHT = 36;
const PX_PER_MINUTE = 5;
const MINUTE_MS = 60000;
const SLOT_MINUTES = 30;
const LOOKBACK_MS = 60 * MINUTE_MS;
const GUIDE_DAYS = 7;
const JUMP_MS = 2 * 60 * MINUTE_MS;
const NOW_SCROLL_PADDING_PX = 80;

function roundDownToSlot(ms: number): number {
    const d = new Date(ms);
    d.setSeconds(0, 0);
    d.setMinutes(d.getMinutes() - (d.getMinutes() % SLOT_MINUTES));
    return d.getTime();
}

function startOfDay(ms: number): number {
    const d = new Date(ms);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
}

function msToPx(ms: number) {
    return (ms / MINUTE_MS) * PX_PER_MINUTE;
}

function pxToMs(px: number) {
    return (px / PX_PER_MINUTE) * MINUTE_MS;
}

interface GuideCellProps {
    program: BaseItemDto;
    left: number;
    width: number;
    now: number;
    onOpen: () => void;
}

const GuideCell = ({ program, left, width, now, onOpen }: GuideCellProps) => {
    const start = new Date(program.StartDate!).getTime();
    const end = new Date(program.EndDate!).getTime();
    const isCurrent = start <= now && now < end;
    const isPast = end <= now;
    const category = getProgramCategory(program);

    return (
        <button
            type="button"
            onClick={onOpen}
            className={cn(
                'absolute top-0 bottom-0 flex flex-col justify-center gap-0.5 rounded-md pl-3 pr-2 text-left text-xs overflow-hidden cursor-pointer transition-colors',
                isCurrent
                    ? 'bg-primary/10 ring-1 ring-inset ring-primary/40 hover:bg-primary/20'
                    : 'bg-muted/50 hover:bg-muted',
                isPast && 'opacity-50 hover:opacity-80'
            )}
            style={{ left: left + 2, width: Math.max(0, width - 4) }}
            title={program.Name ?? undefined}
        >
            {category && (
                <span
                    className={cn(
                        'absolute left-0 top-2 bottom-2 w-0.75 rounded-full',
                        CATEGORY_STYLES[category].bar
                    )}
                />
            )}
            <span className="flex items-center gap-1.5 min-w-0">
                <span className="font-medium line-clamp-1">{program.Name}</span>
                {width > 160 && (
                    <ProgramBadges
                        program={program}
                        showCategory={false}
                        className="shrink-0 flex-nowrap"
                    />
                )}
            </span>
            {width > 70 && (
                <span className="text-muted-foreground line-clamp-1 tabular-nums">
                    {formatTime(program.StartDate!)} – {formatTime(program.EndDate!)}
                </span>
            )}
        </button>
    );
};

interface LiveTvGuideProps {
    channels: BaseItemDto[];
    totalChannels: number;
    isLoading: boolean;
    isError: boolean;
}

const LiveTvGuide = ({ channels, totalChannels, isLoading, isError }: LiveTvGuideProps) => {
    const { t } = useTranslation(['live', 'common']);
    const navigate = useNavigate();
    const { openProgram } = useProgramDetails();
    const now = useNow();
    const scrollRef = useRef<HTMLDivElement>(null);
    const hasScrolledToNow = useRef(false);

    // Fixed for the lifetime of the guide so pixel positions don't shift while scrolling
    const [guideStart] = useState(() => roundDownToSlot(Date.now() - LOOKBACK_MS));
    const guideEnd = useMemo(
        () => startOfDay(guideStart) + GUIDE_DAYS * 24 * 60 * MINUTE_MS,
        [guideStart]
    );
    const guideWidth = msToPx(guideEnd - guideStart);

    const [viewport, setViewport] = useState({ left: 0, width: 1200 });
    const frameRef = useRef<number | null>(null);
    const updateViewport = useCallback(() => {
        if (frameRef.current !== null) return;
        frameRef.current = requestAnimationFrame(() => {
            frameRef.current = null;
            const el = scrollRef.current;
            if (!el) return;
            setViewport((prev) => {
                const next = {
                    left: el.scrollLeft,
                    width: el.clientWidth - CHANNEL_COL_WIDTH,
                };
                return prev.left === next.left && prev.width === next.width ? prev : next;
            });
        });
    }, []);

    useEffect(() => {
        window.addEventListener('resize', updateViewport);
        return () => {
            window.removeEventListener('resize', updateViewport);
            if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
        };
    }, [updateViewport]);

    // Visible time range, padded by one screen on each side so scrolling doesn't show blanks
    const visibleStart = guideStart + pxToMs(viewport.left);
    const visibleEnd = visibleStart + pxToMs(viewport.width);
    const bufferMs = pxToMs(viewport.width);
    const renderStart = Math.max(guideStart, visibleStart - bufferMs);
    const renderEnd = Math.min(guideEnd, visibleEnd + bufferMs);

    const firstWindow = getWindowStart(renderStart);
    const lastWindow = getWindowStart(renderEnd);
    const windowStarts = useMemo(() => {
        const starts: Date[] = [];
        for (let w = firstWindow; w <= lastWindow; w += PROGRAM_WINDOW_MS) starts.push(new Date(w));
        return starts;
    }, [firstWindow, lastWindow]);

    const channelIds = useMemo(
        () => channels.map((c) => c.Id).filter((id): id is string => Boolean(id)),
        [channels]
    );
    const { programs, isLoading: isLoadingPrograms } = useLiveTvProgramWindows({
        channelIds,
        windowStarts,
        windowMs: PROGRAM_WINDOW_MS,
    });
    const programsByChannel = useMemo(() => groupProgramsByChannel(programs), [programs]);

    // eslint-disable-next-line react-hooks/incompatible-library
    const rowVirtualizer = useVirtualizer({
        count: channels.length,
        getScrollElement: () => scrollRef.current,
        estimateSize: () => ROW_HEIGHT + ROW_GAP,
        overscan: 6,
        paddingStart: HEADER_HEIGHT + ROW_GAP,
    });

    const scrollToTime = useCallback(
        (ms: number, behavior: ScrollBehavior = 'smooth') => {
            scrollRef.current?.scrollTo({
                left: Math.max(0, msToPx(ms - guideStart) - NOW_SCROLL_PADDING_PX),
                behavior,
            });
        },
        [guideStart]
    );

    useLayoutEffect(() => {
        if (isLoading || hasScrolledToNow.current || !scrollRef.current) return;
        hasScrolledToNow.current = true;
        scrollToTime(Date.now(), 'auto');
        updateViewport();
    }, [isLoading, scrollToTime, updateViewport]);

    const timeSlots = useMemo(() => {
        const slots: number[] = [];
        const slotMs = SLOT_MINUTES * MINUTE_MS;
        const first = Math.max(guideStart, Math.floor(renderStart / slotMs) * slotMs);
        for (let s = first; s < renderEnd; s += slotMs) slots.push(s);
        return slots;
    }, [guideStart, renderStart, renderEnd]);

    const days = useMemo(() => {
        const result: number[] = [];
        for (let d = startOfDay(guideStart); d < guideEnd; d += 24 * 60 * MINUTE_MS) {
            result.push(startOfDay(d + 12 * 60 * MINUTE_MS)); // DST-safe
        }
        return result;
    }, [guideStart, guideEnd]);
    const visibleDay = startOfDay(visibleStart + pxToMs(NOW_SCROLL_PADDING_PX));

    const formatDayLabel = (day: number) => {
        const today = startOfDay(Date.now());
        if (day === today) return t('live:today');
        if (day === startOfDay(today + 36 * 60 * MINUTE_MS)) return t('live:tomorrow');
        return new Date(day).toLocaleDateString([], {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
        });
    };

    if (isError) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <TriangleAlert />
                    </EmptyMedia>
                    <EmptyTitle>{t('live:channels_error_title')}</EmptyTitle>
                    <EmptyDescription>{t('live:channels_error_description')}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    if (!isLoading && totalChannels === 0) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <Tv />
                    </EmptyMedia>
                    <EmptyTitle>{t('live:no_channels_title')}</EmptyTitle>
                    <EmptyDescription>{t('live:no_channels_description')}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    if (!isLoading && channels.length === 0) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <SearchIcon />
                    </EmptyMedia>
                    <EmptyTitle>{t('live:no_results_title')}</EmptyTitle>
                    <EmptyDescription>{t('live:no_results_description')}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    const nowPx = msToPx(now - guideStart);
    const showNowLine = now >= renderStart && now <= renderEnd;
    const totalHeight = rowVirtualizer.getTotalSize();

    return (
        <div className="flex flex-col gap-3 mt-2">
            <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => scrollToTime(Date.now())}>
                    <Clock />
                    {t('live:guide_now')}
                </Button>
                <ButtonGroup>
                    <Button
                        variant="outline"
                        size="icon-sm"
                        title={t('live:guide_earlier')}
                        onClick={() =>
                            scrollToTime(visibleStart + pxToMs(NOW_SCROLL_PADDING_PX) - JUMP_MS)
                        }
                    >
                        <ChevronLeft />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon-sm"
                        title={t('live:guide_later')}
                        onClick={() =>
                            scrollToTime(visibleStart + pxToMs(NOW_SCROLL_PADDING_PX) + JUMP_MS)
                        }
                    >
                        <ChevronRight />
                    </Button>
                </ButtonGroup>
                <Select
                    value={String(visibleDay)}
                    onValueChange={(value) => {
                        const day = Number(value);
                        scrollToTime(day === startOfDay(Date.now()) ? Date.now() : day);
                    }}
                >
                    <SelectTrigger size="sm" className="min-w-40">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {days.map((day) => (
                            <SelectItem key={day} value={String(day)}>
                                {formatDayLabel(day)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <div className="ml-auto hidden md:flex items-center gap-3 text-xs text-muted-foreground">
                    {(['movie', 'series', 'sports', 'news', 'kids'] as const).map((category) => (
                        <span key={category} className="flex items-center gap-1.5">
                            <span
                                className={cn('size-2 rounded-full', CATEGORY_STYLES[category].bar)}
                            />
                            {t(`live:filter_${category === 'movie' ? 'movies' : category}`)}
                        </span>
                    ))}
                </div>
            </div>

            {isLoading ? (
                <div className="flex flex-col gap-1.5">
                    {Array.from({ length: 8 }).map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full" />
                    ))}
                </div>
            ) : (
                <div
                    ref={scrollRef}
                    onScroll={updateViewport}
                    className="relative overflow-auto rounded-lg border h-[calc(100dvh-14rem)] min-h-96 overscroll-contain"
                >
                    <div
                        className="relative"
                        style={{ width: CHANNEL_COL_WIDTH + guideWidth, height: totalHeight }}
                    >
                        {/* Time header */}
                        <div
                            className="sticky top-0 z-40 flex border-b bg-background/95 backdrop-blur-sm"
                            style={{ height: HEADER_HEIGHT }}
                        >
                            <div
                                className="sticky left-0 z-50 shrink-0 bg-background border-r"
                                style={{ width: CHANNEL_COL_WIDTH }}
                            />
                            <div className="relative shrink-0" style={{ width: guideWidth }}>
                                {timeSlots.map((slot) => {
                                    const isMidnight =
                                        new Date(slot).getHours() === 0 &&
                                        new Date(slot).getMinutes() === 0;
                                    return (
                                        <div
                                            key={slot}
                                            className="absolute bottom-0 top-0 flex items-center gap-1.5 pl-2 border-l text-xs text-muted-foreground"
                                            style={{ left: msToPx(slot - guideStart) }}
                                        >
                                            {isMidnight && (
                                                <span className="font-semibold text-foreground">
                                                    {formatDayLabel(slot)}
                                                </span>
                                            )}
                                            <span className="tabular-nums">
                                                {formatTime(new Date(slot))}
                                            </span>
                                        </div>
                                    );
                                })}
                                {showNowLine && (
                                    <div
                                        className="absolute bottom-1 -translate-x-1/2 rounded-full bg-primary px-1.5 text-[10px] font-semibold leading-4 text-primary-foreground tabular-nums"
                                        style={{ left: nowPx }}
                                    >
                                        {formatTime(new Date(now))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* "Now" marker across all rows */}
                        {showNowLine && (
                            <div
                                className="absolute w-0.5 bg-primary z-20 pointer-events-none"
                                style={{
                                    left: CHANNEL_COL_WIDTH + nowPx - 1,
                                    top: HEADER_HEIGHT,
                                    height: totalHeight - HEADER_HEIGHT,
                                }}
                            />
                        )}

                        {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                            const channel = channels[virtualRow.index];
                            const number = getChannelNumber(channel);
                            const visiblePrograms = (
                                programsByChannel.get(channel.Id!) ?? []
                            ).filter(
                                (p) =>
                                    new Date(p.EndDate!).getTime() > renderStart &&
                                    new Date(p.StartDate!).getTime() < renderEnd
                            );
                            return (
                                <div
                                    key={channel.Id}
                                    className="absolute left-0 flex w-full"
                                    style={{
                                        top: virtualRow.start,
                                        height: ROW_HEIGHT,
                                    }}
                                >
                                    <button
                                        type="button"
                                        className="group sticky left-0 z-30 shrink-0 flex items-center gap-2 px-3 bg-background border-r text-left cursor-pointer hover:bg-muted transition-colors"
                                        style={{ width: CHANNEL_COL_WIDTH }}
                                        onClick={() =>
                                            navigate(buildPlayerUrl(channel.Id!, '/live'))
                                        }
                                        title={t('live:guide_watch_channel')}
                                    >
                                        <span className="w-8 shrink-0 text-right text-xs font-semibold tabular-nums text-muted-foreground">
                                            {number}
                                        </span>
                                        <div className="relative shrink-0">
                                            <ChannelLogo
                                                channelId={channel.Id!}
                                                imageTag={channel.ImageTags?.Primary}
                                            />
                                            <span className="absolute inset-0 flex items-center justify-center rounded bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Play className="size-3.5 text-white fill-white" />
                                            </span>
                                        </div>
                                        <span className="text-sm line-clamp-2">{channel.Name}</span>
                                    </button>
                                    <div
                                        className="relative shrink-0"
                                        style={{ width: guideWidth }}
                                    >
                                        {visiblePrograms.length === 0 && (
                                            <div
                                                className={cn(
                                                    'absolute top-0 bottom-0 flex items-center rounded-md px-3 text-xs text-muted-foreground/70',
                                                    isLoadingPrograms
                                                        ? 'bg-muted/30 animate-pulse'
                                                        : 'border border-dashed border-border/60'
                                                )}
                                                style={{
                                                    left: msToPx(renderStart - guideStart) + 2,
                                                    width: msToPx(renderEnd - renderStart) - 4,
                                                }}
                                            >
                                                {!isLoadingPrograms && (
                                                    <span
                                                        className="sticky"
                                                        style={{ left: CHANNEL_COL_WIDTH + 12 }}
                                                    >
                                                        {t('live:guide_no_data')}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                        {visiblePrograms.map((program) => {
                                            const start = Math.max(
                                                guideStart,
                                                new Date(program.StartDate!).getTime()
                                            );
                                            const end = Math.min(
                                                guideEnd,
                                                new Date(program.EndDate!).getTime()
                                            );
                                            return (
                                                <GuideCell
                                                    key={program.Id}
                                                    program={program}
                                                    left={msToPx(start - guideStart)}
                                                    width={msToPx(end - start)}
                                                    now={now}
                                                    onOpen={() => openProgram(program, channel)}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default LiveTvGuide;
