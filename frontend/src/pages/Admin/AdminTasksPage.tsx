import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, Square } from 'lucide-react';
import { toast } from 'sonner';
import type { TaskInfo } from '@jellyfin/sdk/lib/generated-client/models';
import {
    formatDuration,
    formatRelativeTime,
    useScheduledTasks,
    useStartTask,
    useStopTask,
} from '@pelagica/core';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

const TaskStatus = ({ task }: { task: TaskInfo }) => {
    const { t, i18n } = useTranslation('admin');

    if (task.State === 'Running') {
        const progress = task.CurrentProgressPercentage ?? 0;
        return (
            <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 max-w-64 rounded-full bg-accent overflow-hidden">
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
    }

    if (task.State === 'Cancelling')
        return <span className="text-xs text-muted-foreground">{t('task_cancelling')}</span>;

    const result = task.LastExecutionResult;
    if (!result?.EndTimeUtc)
        return <span className="text-xs text-muted-foreground">{t('task_never_run')}</span>;

    const failed = result.Status === 'Failed' || result.Status === 'Aborted';
    const duration =
        result.StartTimeUtc &&
        formatDuration(
            new Date(result.EndTimeUtc).getTime() - new Date(result.StartTimeUtc).getTime(),
            i18n.language
        );

    return (
        <span
            className={cn('text-xs', failed ? 'text-destructive' : 'text-muted-foreground')}
            title={result.ErrorMessage ?? undefined}
        >
            {[
                t(`task_status_${result.Status?.toLowerCase() ?? 'completed'}`),
                formatRelativeTime(result.EndTimeUtc, i18n.language),
                duration && t('task_took', { duration }),
            ]
                .filter(Boolean)
                .join(' · ')}
        </span>
    );
};

const TaskRow = ({ task }: { task: TaskInfo }) => {
    const { t } = useTranslation('admin');
    const start = useStartTask();
    const stop = useStopTask();
    const isRunning = task.State === 'Running';
    const isCancelling = task.State === 'Cancelling';

    const onClick = () => {
        if (!task.Id) return;
        if (isRunning) stop.mutate(task.Id, { onError: () => toast.error(t('task_stop_failed')) });
        else start.mutate(task.Id, { onError: () => toast.error(t('task_start_failed')) });
    };

    return (
        <li className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
            <div className="flex flex-col gap-1 min-w-0 flex-1">
                <span className="text-sm font-medium">{task.Name}</span>
                {task.Description && (
                    <span className="text-xs text-muted-foreground line-clamp-2">
                        {task.Description}
                    </span>
                )}
                <TaskStatus task={task} />
            </div>
            <Button
                variant="outline"
                size="icon-sm"
                className="rounded-full shrink-0"
                disabled={isCancelling || start.isPending || stop.isPending}
                onClick={onClick}
                aria-label={isRunning ? t('task_stop') : t('task_start')}
                title={isRunning ? t('task_stop') : t('task_start')}
            >
                {start.isPending || stop.isPending ? (
                    <Spinner />
                ) : isRunning ? (
                    <Square className="fill-current" />
                ) : (
                    <Play className="fill-current" />
                )}
            </Button>
        </li>
    );
};

const AdminTasksPage = () => {
    const { t } = useTranslation('admin');
    const { data: tasks, isLoading, isError } = useScheduledTasks();

    const categories = useMemo(() => {
        const groups = new Map<string, TaskInfo[]>();
        for (const task of tasks ?? []) {
            const category = task.Category ?? '';
            groups.set(category, [...(groups.get(category) ?? []), task]);
        }
        return [...groups.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([category, list]) => ({
                category,
                tasks: list.sort((a, b) => (a.Name ?? '').localeCompare(b.Name ?? '')),
            }));
    }, [tasks]);

    return (
        <div className="flex flex-col gap-6">
            <h1 className="text-2xl font-semibold">{t('scheduled_tasks')}</h1>

            {isLoading && (
                <section className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="flex flex-col gap-1.5">
                            <Skeleton className="h-4 w-1/3" />
                            <Skeleton className="h-3 w-2/3" />
                        </div>
                    ))}
                </section>
            )}

            {isError && <p className="text-sm text-muted-foreground">{t('tasks_error')}</p>}

            {categories.map(({ category, tasks }) => (
                <section
                    key={category}
                    className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-3"
                >
                    {category && <h2 className="font-semibold">{category}</h2>}
                    <ul className="flex flex-col divide-y divide-border">
                        {tasks.map((task) => (
                            <TaskRow key={task.Id} task={task} />
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
};

export default AdminTasksPage;
