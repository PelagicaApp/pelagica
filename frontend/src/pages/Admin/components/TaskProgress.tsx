import type { TaskInfo } from '@jellyfin/sdk/lib/generated-client/models';
import { cn } from '@/lib/utils';

export const TaskProgress = ({ task, className }: { task: TaskInfo; className?: string }) => {
    const progress = task.CurrentProgressPercentage ?? 0;
    return (
        <div className={cn('flex items-center gap-2', className)}>
            <div className="h-1.5 flex-1 rounded-full bg-accent overflow-hidden">
                <div
                    className="h-full rounded-full bg-primary transition-[width] duration-500"
                    style={{ width: `${progress}%` }}
                />
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
                {Math.round(progress)}%
            </span>
        </div>
    );
};
