import { useTranslation } from 'react-i18next';
import { Play, Square } from 'lucide-react';
import { toast } from 'sonner';
import type { TaskInfo } from '@jellyfin/sdk/lib/generated-client/models';
import { useStartTask, useStopTask } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

export const TaskActionButton = ({ task }: { task: TaskInfo }) => {
    const { t } = useTranslation('admin');
    const start = useStartTask();
    const stop = useStopTask();
    const isRunning = task.State === 'Running';
    const isPending = start.isPending || stop.isPending;
    const label = isRunning ? t('task_stop') : t('task_start');

    const onClick = () => {
        if (!task.Id) return;
        if (isRunning) stop.mutate(task.Id, { onError: () => toast.error(t('task_stop_failed')) });
        else start.mutate(task.Id, { onError: () => toast.error(t('task_start_failed')) });
    };

    return (
        <Button
            variant="outline"
            size="icon-sm"
            className="rounded-full shrink-0"
            disabled={task.State === 'Cancelling' || isPending}
            onClick={onClick}
            aria-label={label}
            title={label}
        >
            {isPending ? (
                <Spinner />
            ) : isRunning ? (
                <Square className="fill-current" />
            ) : (
                <Play className="fill-current" />
            )}
        </Button>
    );
};
