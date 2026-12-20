import { useState } from 'react';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ImageOff, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buildPlayerUrl } from '@/utils/playerUrl';
import ChannelLogo from './ChannelLogo';
import ProgramBadges from './ProgramBadges';
import ProgressBar from './ProgressBar';
import { useProgramDetails } from './ProgramDetailsSheet';
import { formatRange, getProgramImage, getProgramProgress } from './liveTvUtils';

function formatStartsIn(program: BaseItemDto, now: number, t: TFunction) {
    if (!program.StartDate) return '';
    const minutes = Math.round((new Date(program.StartDate).getTime() - now) / 60000);
    if (minutes <= 0 || minutes >= 120) return formatRange(program.StartDate, program.EndDate);
    return t('live:starts_in', { count: minutes });
}

interface ProgramCardProps {
    program: BaseItemDto;
    now: number;
}

const ProgramCard = ({ program, now }: ProgramCardProps) => {
    const { t } = useTranslation('live');
    const navigate = useNavigate();
    const { openProgram } = useProgramDetails();
    const [imageFailed, setImageFailed] = useState(false);
    const progress = getProgramProgress(program, now);
    const image = getProgramImage(program, { maxWidth: 640, maxHeight: 360 });

    return (
        <div className="group w-64 lg:w-72 2xl:w-80 shrink-0">
            <button
                type="button"
                onClick={() => openProgram(program)}
                className="relative block w-full aspect-video overflow-hidden rounded-md bg-muted cursor-pointer text-left"
            >
                {image && !imageFailed ? (
                    <img
                        src={image.url}
                        alt=""
                        loading="lazy"
                        onError={() => setImageFailed(true)}
                        className={cn(
                            'w-full h-full transition-transform duration-300 group-hover:scale-105',
                            image.isChannelLogo ? 'object-contain p-8' : 'object-cover'
                        )}
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <ImageOff className="text-muted-foreground" size={32} />
                    </div>
                )}
                {program.ChannelId && !image?.isChannelLogo && (
                    <div className="absolute top-2 left-2 rounded bg-black/60 backdrop-blur-sm px-1.5 py-1">
                        <ChannelLogo
                            channelId={program.ChannelId}
                            imageTag={program.ChannelPrimaryImageTag}
                            className="w-10 h-5 bg-transparent"
                        />
                    </div>
                )}
                {progress !== null && (
                    <>
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                            <span
                                role="button"
                                tabIndex={-1}
                                title={t('watch_now')}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (program.ChannelId)
                                        navigate(buildPlayerUrl(program.ChannelId, '/live'));
                                }}
                                className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-110 transition-transform"
                            >
                                <Play className="size-5 fill-current" />
                            </span>
                        </div>
                        <ProgressBar
                            value={progress}
                            className="absolute bottom-0 left-0 rounded-none bg-black/40"
                        />
                    </>
                )}
            </button>
            <div className="mt-2 flex flex-col gap-0.5">
                <p className="text-sm font-medium line-clamp-1">{program.Name}</p>
                <p className="text-xs text-muted-foreground line-clamp-1">
                    {progress !== null
                        ? formatRange(program.StartDate, program.EndDate)
                        : formatStartsIn(program, now, t)}
                    {program.ChannelName && ` · ${program.ChannelName}`}
                </p>
                <ProgramBadges program={program} className="mt-0.5" />
            </div>
        </div>
    );
};

export default ProgramCard;
