import { useEffect } from 'react';
import { getApi } from '../../api/getApi';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getScheduledTaskApi } from '@jellyfin/sdk/lib/utils/api/scheduled-task-api';
import { OutboundWebSocketMessageType } from '@jellyfin/sdk/lib/websocket';
import type { TaskInfo } from '@jellyfin/sdk/lib/generated-client/models';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

const tasksKey = () => ['admin', 'scheduledTasks', getServerUrl()];

const visible = (tasks: TaskInfo[]) => tasks.filter((task) => !task.IsHidden);

export function useScheduledTasks() {
    const queryClient = useQueryClient();

    useEffect(() => {
        const unsubscribe = getApi().subscribe(
            [OutboundWebSocketMessageType.ScheduledTasksInfo],
            (message) => {
                if (message.Data) queryClient.setQueryData(tasksKey(), visible(message.Data));
            }
        );
        return unsubscribe;
    }, [queryClient]);

    return useQuery({
        queryKey: tasksKey(),
        queryFn: async () => {
            const response = await getScheduledTaskApi(getApi()).getTasks({ isHidden: false });
            return visible(response.data);
        },
        ...getRetryConfig(),
        staleTime: Infinity, // Websocket keeps this fresh while mounted
    });
}

export function useStartTask() {
    return useMutation({
        mutationFn: async (taskId: string) => {
            await getScheduledTaskApi(getApi()).startTask({ taskId });
        },
    });
}

export function useStopTask() {
    return useMutation({
        mutationFn: async (taskId: string) => {
            await getScheduledTaskApi(getApi()).stopTask({ taskId });
        },
    });
}
