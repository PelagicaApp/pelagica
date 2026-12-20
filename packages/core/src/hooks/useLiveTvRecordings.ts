import { getApi } from '../api/getApi';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getLiveTvApi } from '@jellyfin/sdk/lib/utils/api/live-tv-api';
import { ItemFields } from '@jellyfin/sdk/lib/generated-client/models/item-fields';
import type {
    BaseItemDto,
    SeriesTimerInfoDto,
    TimerInfoDto,
} from '@jellyfin/sdk/lib/generated-client/models';
import { getRetryConfig } from '../utils/authErrorHandler';
import { getUserId } from '../utils/localstorageCredentials';

export function useLiveTvRecordings(enabled = true) {
    return useQuery<BaseItemDto[]>({
        queryKey: ['liveTvRecordings'],
        queryFn: async () => {
            const liveTvApi = getLiveTvApi(getApi());
            const response = await liveTvApi.getRecordings({
                userId: getUserId() || undefined,
                enableImages: true,
                imageTypeLimit: 1,
                enableUserData: true,
                fields: [ItemFields.Overview, ItemFields.Genres],
            });
            return response.data.Items || [];
        },
        enabled,
        ...getRetryConfig(),
    });
}

export function useLiveTvTimers(enabled = true) {
    return useQuery<TimerInfoDto[]>({
        queryKey: ['liveTvTimers'],
        queryFn: async () => {
            const liveTvApi = getLiveTvApi(getApi());
            const response = await liveTvApi.getTimers({});
            return (response.data.Items || []).sort(
                (a, b) =>
                    new Date(a.StartDate ?? 0).getTime() - new Date(b.StartDate ?? 0).getTime()
            );
        },
        enabled,
        ...getRetryConfig(),
    });
}

export function useLiveTvSeriesTimers(enabled = true) {
    return useQuery<SeriesTimerInfoDto[]>({
        queryKey: ['liveTvSeriesTimers'],
        queryFn: async () => {
            const liveTvApi = getLiveTvApi(getApi());
            const response = await liveTvApi.getSeriesTimers({});
            return response.data.Items || [];
        },
        enabled,
        ...getRetryConfig(),
    });
}

function useInvalidateRecordingQueries() {
    const queryClient = useQueryClient();
    return () => {
        // Programs carry TimerId / SeriesTimerId, so they need a refresh too
        queryClient.invalidateQueries({ queryKey: ['liveTvTimers'] });
        queryClient.invalidateQueries({ queryKey: ['liveTvSeriesTimers'] });
        queryClient.invalidateQueries({ queryKey: ['liveTvRecordings'] });
        queryClient.invalidateQueries({ queryKey: ['liveTvPrograms'] });
        queryClient.invalidateQueries({ queryKey: ['liveTvRecommendedPrograms'] });
    };
}

export function useRecordProgram() {
    const invalidate = useInvalidateRecordingQueries();
    return useMutation({
        mutationFn: async (programId: string) => {
            const liveTvApi = getLiveTvApi(getApi());
            const { data: defaults } = await liveTvApi.getDefaultTimer({ programId });
            await liveTvApi.createTimer({ timerInfoDto: { ...defaults, ProgramId: programId } });
        },
        onSuccess: invalidate,
    });
}

export function useRecordSeries() {
    const invalidate = useInvalidateRecordingQueries();
    return useMutation({
        mutationFn: async (programId: string) => {
            const liveTvApi = getLiveTvApi(getApi());
            const { data: defaults } = await liveTvApi.getDefaultTimer({ programId });
            await liveTvApi.createSeriesTimer({
                seriesTimerInfoDto: { ...defaults, ProgramId: programId },
            });
        },
        onSuccess: invalidate,
    });
}

export function useCancelTimer() {
    const invalidate = useInvalidateRecordingQueries();
    return useMutation({
        mutationFn: async (timerId: string) => {
            await getLiveTvApi(getApi()).cancelTimer({ timerId });
        },
        onSuccess: invalidate,
    });
}

export function useCancelSeriesTimer() {
    const invalidate = useInvalidateRecordingQueries();
    return useMutation({
        mutationFn: async (timerId: string) => {
            await getLiveTvApi(getApi()).cancelSeriesTimer({ timerId });
        },
        onSuccess: invalidate,
    });
}

export function useDeleteRecording() {
    const invalidate = useInvalidateRecordingQueries();
    return useMutation({
        mutationFn: async (recordingId: string) => {
            await getLiveTvApi(getApi()).deleteRecording({ recordingId });
        },
        onSuccess: invalidate,
    });
}
