import { getApi } from '../../api/getApi';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { getUserApi } from '@jellyfin/sdk/lib/utils/api/user-api';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import type { UserDto, UserPolicy } from '@jellyfin/sdk/lib/generated-client/models';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

const usersKey = () => ['admin', 'users', getServerUrl()];
const userKey = (userId: string) => ['admin', 'user', getServerUrl(), userId];

const invalidateUser = (queryClient: QueryClient, userId?: string) => {
    queryClient.invalidateQueries({ queryKey: usersKey() });
    if (userId) queryClient.invalidateQueries({ queryKey: userKey(userId) });
    queryClient.invalidateQueries({ queryKey: ['currentUser'] });
};

export function useUsers() {
    return useQuery({
        queryKey: usersKey(),
        queryFn: async () => {
            const response = await getUserApi(getApi()).getUsers();
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: 5 * 60 * 1000,
    });
}

export function useUser(userId: string | undefined) {
    return useQuery({
        queryKey: userKey(userId ?? ''),
        queryFn: async () => {
            const response = await getUserApi(getApi()).getUserById({ userId: userId! });
            return response.data;
        },
        enabled: !!userId,
        ...getRetryConfig(),
    });
}

export function useMediaFolders() {
    return useQuery({
        queryKey: ['admin', 'mediaFolders', getServerUrl()],
        queryFn: async () => {
            const response = await getLibraryApi(getApi()).getMediaFolders({ isHidden: false });
            return response.data.Items ?? [];
        },
        ...getRetryConfig(),
        staleTime: 5 * 60 * 1000,
    });
}

export function useCreateUser() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ name, password }: { name: string; password?: string }) => {
            const response = await getUserApi(getApi()).createUserByName({
                createUserByName: { Name: name, Password: password || null },
            });
            return response.data;
        },
        onSuccess: () => invalidateUser(queryClient),
    });
}

export function useDeleteUser() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (userId: string) => {
            await getUserApi(getApi()).deleteUser({ userId });
        },
        onSuccess: (_data, userId) => {
            queryClient.removeQueries({ queryKey: userKey(userId) });
            invalidateUser(queryClient);
        },
    });
}

export function useUpdateUser() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (user: UserDto) => {
            await getUserApi(getApi()).updateUser({ userId: user.Id!, userDto: user });
        },
        onSuccess: (_data, user) => invalidateUser(queryClient, user.Id),
    });
}

export function useUpdateUserPolicy() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ userId, policy }: { userId: string; policy: UserPolicy }) => {
            await getUserApi(getApi()).updateUserPolicy({ userId, userPolicy: policy });
        },
        onMutate: async ({ userId, policy }) => {
            await queryClient.cancelQueries({ queryKey: userKey(userId) });
            const previous = queryClient.getQueryData<UserDto>(userKey(userId));
            if (previous) {
                queryClient.setQueryData<UserDto>(userKey(userId), {
                    ...previous,
                    Policy: policy,
                });
            }
            return { previous };
        },
        onError: (_error, { userId }, context) => {
            if (context?.previous) queryClient.setQueryData(userKey(userId), context.previous);
        },
        onSettled: (_data, _error, { userId }) => invalidateUser(queryClient, userId),
    });
}

export function useSetUserPassword() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ userId, password }: { userId: string; password: string }) => {
            const userApi = getUserApi(getApi());
            if (password) {
                await userApi.updateUserPassword({
                    userId,
                    updateUserPassword: { NewPw: password, ResetPassword: false },
                });
            } else {
                await userApi.updateUserPassword({
                    userId,
                    updateUserPassword: { ResetPassword: true },
                });
            }
        },
        onSuccess: (_data, { userId }) => invalidateUser(queryClient, userId),
    });
}
