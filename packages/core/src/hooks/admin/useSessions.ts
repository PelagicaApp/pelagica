import { useEffect } from 'react';
import { getApi } from '../../api/getApi';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSessionApi } from '@jellyfin/sdk/lib/utils/api/session-api';
import { OutboundWebSocketMessageType } from '@jellyfin/sdk/lib/websocket';
import type {
    MessageCommand,
    PlaystateCommand,
    SessionInfoDto,
} from '@jellyfin/sdk/lib/generated-client/models';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

const ACTIVE_WITHIN_SECONDS = 960;

const sessionsKey = () => ['admin', 'sessions', getServerUrl()];

const isRecent = (session: SessionInfoDto) =>
    !!session.NowPlayingItem ||
    (!!session.LastActivityDate &&
        Date.now() - new Date(session.LastActivityDate).getTime() < ACTIVE_WITHIN_SECONDS * 1000);

export function useSessions() {
    const queryClient = useQueryClient();

    useEffect(() => {
        const unsubscribe = getApi().subscribe(
            [OutboundWebSocketMessageType.Sessions],
            (message) => {
                if (message.Data)
                    queryClient.setQueryData(sessionsKey(), message.Data.filter(isRecent));
            }
        );
        return unsubscribe;
    }, [queryClient]);

    return useQuery({
        queryKey: sessionsKey(),
        queryFn: async () => {
            const response = await getSessionApi(getApi()).getSessions({
                activeWithinSeconds: ACTIVE_WITHIN_SECONDS,
            });
            return response.data.filter(isRecent);
        },
        ...getRetryConfig(),
        // The websocket keeps this fresh; polling is the fallback if it's down
        refetchInterval: 10 * 1000,
    });
}

export function useSendPlaystateCommand() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({
            sessionId,
            command,
            seekPositionTicks,
        }: {
            sessionId: string;
            command: PlaystateCommand;
            seekPositionTicks?: number;
        }) => {
            await getSessionApi(getApi()).sendPlaystateCommand({
                sessionId,
                command,
                seekPositionTicks,
            });
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin', 'sessions'] }),
    });
}

export function useSendSessionMessage() {
    return useMutation({
        mutationFn: async ({
            sessionIds,
            message,
        }: {
            sessionIds: string[];
            message: MessageCommand;
        }) => {
            const sessionApi = getSessionApi(getApi());
            const results = await Promise.allSettled(
                sessionIds.map((sessionId) =>
                    sessionApi.sendMessageCommand({ sessionId, messageCommand: message })
                )
            );
            const failed = results.filter((result) => result.status === 'rejected').length;
            if (failed === sessionIds.length) throw new Error('Sending the message failed');
            return { sent: sessionIds.length - failed, failed };
        },
    });
}
