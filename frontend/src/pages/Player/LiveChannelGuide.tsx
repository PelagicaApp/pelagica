import { useEffect, useRef } from 'react';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { buildPlayerUrl } from '@/utils/playerUrl';
import ChannelLogo from '@/pages/Live/ChannelLogo';
import ProgressBar from '@/pages/Live/ProgressBar';
import {
    formatRange,
    getChannelNumber,
    getProgramProgress,
    useNow,
} from '@/pages/Live/liveTvUtils';

interface LiveChannelGuideProps {
    channels: BaseItemDto[];
    currentChannelId?: string;
    backUrl?: string;
    onClose: () => void;
}

const LiveChannelGuide = ({
    channels,
    currentChannelId,
    backUrl,
    onClose,
}: LiveChannelGuideProps) => {
    const { t } = useTranslation('live');
    const now = useNow();
    const activeRef = useRef<HTMLAnchorElement>(null);

    useEffect(() => {
        activeRef.current?.scrollIntoView({ block: 'center' });
    }, []);

    return (
        <div
            className="absolute right-0 top-0 bottom-0 z-60 w-full sm:w-96 flex flex-col bg-black/85 backdrop-blur-md text-white border-l border-white/10 animate-in slide-in-from-right duration-200"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                <h2 className="font-semibold">{t('tab_channels')}</h2>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={onClose}
                    className="text-white hover:bg-white/10 hover:text-white"
                >
                    <X />
                </Button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain p-2">
                {channels.map((channel) => {
                    const isActive = channel.Id === currentChannelId;
                    const program = channel.CurrentProgram;
                    const progress = getProgramProgress(program, now);
                    return (
                        <Link
                            key={channel.Id}
                            ref={isActive ? activeRef : undefined}
                            to={buildPlayerUrl(channel.Id!, backUrl)}
                            replace
                            className={cn(
                                'flex items-center gap-3 rounded-md px-2 py-2 transition-colors',
                                isActive ? 'bg-white/15' : 'hover:bg-white/10'
                            )}
                        >
                            <span className="w-8 shrink-0 text-right text-xs font-semibold tabular-nums text-white/60">
                                {getChannelNumber(channel)}
                            </span>
                            <ChannelLogo
                                channelId={channel.Id!}
                                imageTag={channel.ImageTags?.Primary}
                                className="bg-white/10"
                            />
                            <div className="flex-1 min-w-0 flex flex-col gap-1">
                                <span className="text-sm font-medium line-clamp-1">
                                    {channel.Name}
                                </span>
                                {program?.Name && (
                                    <span className="text-xs text-white/60 line-clamp-1">
                                        {program.Name} ·{' '}
                                        {formatRange(program.StartDate, program.EndDate)}
                                    </span>
                                )}
                                {progress !== null && (
                                    <ProgressBar value={progress} className="bg-white/15" />
                                )}
                            </div>
                        </Link>
                    );
                })}
            </div>
            <p className="px-4 py-2 text-[11px] text-white/50 border-t border-white/10">
                {t('player_guide_hint')}
            </p>
        </div>
    );
};

export default LiveChannelGuide;
