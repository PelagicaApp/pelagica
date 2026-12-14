import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaskInfo } from '@jellyfin/sdk/lib/generated-client/models';
import { formatDuration, formatRelativeTime, useScheduledTasks } from '@pelagica/core';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { TaskActionButton } from './components/TaskActionButton';
import { TaskProgress } from './components/TaskProgress';

const TaskStatus = ({ task }: { task: TaskInfo }) => {
    const { t, i18n } = useTranslation('admin');

    if (task.State === 'Running') return <TaskProgress task={task} className="max-w-72" />;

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

const TaskRow = ({ task }: { task: TaskInfo }) => (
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
        <TaskActionButton task={task} />
    </li>
);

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
