import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useScheduledTasks } from '@pelagica/core';
import { TaskActionButton } from './TaskActionButton';
import { TaskProgress } from './TaskProgress';

export const RunningTasks = () => {
    const { t } = useTranslation('admin');
    const { data: tasks } = useScheduledTasks();
    const running = (tasks ?? []).filter(
        (task) => task.State === 'Running' || task.State === 'Cancelling'
    );

    if (running.length === 0) return null;

    return (
        <section className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
                <h2 className="font-semibold">{t('running_tasks')}</h2>
                <Link
                    to="/admin/tasks"
                    className="text-sm text-muted-foreground hover:text-foreground"
                >
                    {t('view_all')}
                </Link>
            </div>
            <ul className="flex flex-col divide-y divide-border">
                {running.map((task) => (
                    <li
                        key={task.Id}
                        className="flex items-center gap-4 py-2.5 first:pt-0 last:pb-0"
                    >
                        <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                            <span className="text-sm font-medium truncate">{task.Name}</span>
                            {task.State === 'Cancelling' ? (
                                <span className="text-xs text-muted-foreground">
                                    {t('task_cancelling')}
                                </span>
                            ) : (
                                <TaskProgress task={task} />
                            )}
                        </div>
                        <TaskActionButton task={task} />
                    </li>
                ))}
            </ul>
        </section>
    );
};
