import { useState } from 'react';
import { Tv } from 'lucide-react';
import { getPrimaryImageUrl } from '@pelagica/core';
import { cn } from '@/lib/utils';

interface ChannelLogoProps {
    channelId: string;
    imageTag?: string | null;
    className?: string;
}

const ChannelLogo = ({ channelId, imageTag, className }: ChannelLogoProps) => {
    const [failedFor, setFailedFor] = useState<string | null>(null);
    const failed = !imageTag || failedFor === channelId;

    if (failed) {
        return (
            <div
                className={cn(
                    'w-12 h-7 shrink-0 flex items-center justify-center rounded bg-muted',
                    className
                )}
            >
                <Tv className="w-4 h-4 text-muted-foreground" />
            </div>
        );
    }

    return (
        <img
            src={getPrimaryImageUrl(channelId, { maxWidth: 160, maxHeight: 90 }, imageTag)}
            alt=""
            className={cn('w-12 h-7 object-contain shrink-0', className)}
            loading="lazy"
            onError={() => setFailedFor(channelId)}
        />
    );
};

export default ChannelLogo;
