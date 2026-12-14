import { getApi } from '../../api/getApi';
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { getImageApi } from '@jellyfin/sdk/lib/utils/api';
import { fileToBase64 } from '../../utils/fileToBase64';

const invalidateUserImage = (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'user'] });
};

export interface UploadUserImageParams {
    userId: string;
    file: File;
}

export function useUploadUserImage() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ userId, file }: UploadUserImageParams) => {
            const api = getApi();
            const base64Data = await fileToBase64(file);

            await getImageApi(api).postUserImage(
                {
                    userId,
                    body: base64Data as unknown as File,
                },
                {
                    headers: {
                        'Content-Type': file.type || 'application/octet-stream',
                    },
                }
            );
        },
        onSuccess: () => invalidateUserImage(queryClient),
    });
}

/** Removes a user's profile image, so clients fall back to their initials. */
export function useDeleteUserImage() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (userId: string) => {
            await getImageApi(getApi()).deleteUserImage({ userId });
        },
        onSuccess: () => invalidateUserImage(queryClient),
    });
}
