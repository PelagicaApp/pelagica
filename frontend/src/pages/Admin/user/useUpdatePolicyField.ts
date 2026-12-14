import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { UserDto, UserPolicy } from '@jellyfin/sdk/lib/generated-client/models';
import { useUpdateUserPolicy } from '@pelagica/core';

export const useUpdatePolicyField = (user: UserDto) => {
    const { t } = useTranslation('admin');
    const { mutate } = useUpdateUserPolicy();

    return (changes: Partial<UserPolicy>) => {
        if (!user.Id || !user.Policy) return;
        mutate(
            { userId: user.Id, policy: { ...user.Policy, ...changes } },
            { onError: () => toast.error(t('user_save_failed')) }
        );
    };
};
