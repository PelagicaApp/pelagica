import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { UserDto, UserPolicy } from '@jellyfin/sdk/lib/generated-client/models';
import { useUpdateUser } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { PolicySwitch } from './PolicySwitch';
import { useUpdatePolicyField } from './useUpdatePolicyField';

type BooleanPolicyKey = {
    [K in keyof UserPolicy]-?: NonNullable<UserPolicy[K]> extends boolean ? K : never;
}[keyof UserPolicy];

const POLICY_GROUPS: { titleKey: string; fields: [BooleanPolicyKey, string][] }[] = [
    {
        titleKey: 'user_section_account',
        fields: [
            ['IsAdministrator', 'policy_administrator'],
            ['IsDisabled', 'policy_disabled'],
            ['IsHidden', 'policy_hidden'],
            ['EnableRemoteAccess', 'policy_remote_access'],
        ],
    },
    {
        titleKey: 'user_section_playback',
        fields: [
            ['EnableMediaPlayback', 'policy_media_playback'],
            ['EnableAudioPlaybackTranscoding', 'policy_audio_transcoding'],
            ['EnableVideoPlaybackTranscoding', 'policy_video_transcoding'],
            ['EnablePlaybackRemuxing', 'policy_remuxing'],
            ['ForceRemoteSourceTranscoding', 'policy_force_remote_transcoding'],
        ],
    },
    {
        titleKey: 'user_section_features',
        fields: [
            ['EnableContentDownloading', 'policy_downloading'],
            ['EnableContentDeletion', 'policy_deletion'],
            ['EnableCollectionManagement', 'policy_collection_management'],
            ['EnableSubtitleManagement', 'policy_subtitle_management'],
            ['EnableLyricManagement', 'policy_lyric_management'],
            ['EnableLiveTvAccess', 'policy_live_tv_access'],
            ['EnableLiveTvManagement', 'policy_live_tv_management'],
            ['EnableRemoteControlOfOtherUsers', 'policy_remote_control_others'],
            ['EnableSharedDeviceControl', 'policy_shared_device_control'],
        ],
    },
];

const SELF_LOCKED: BooleanPolicyKey[] = ['IsAdministrator', 'IsDisabled'];

const NameForm = ({ user }: { user: UserDto }) => {
    const { t } = useTranslation('admin');
    const [name, setName] = useState(user.Name ?? '');
    const { mutate, isPending } = useUpdateUser();
    const changed = name.trim() !== (user.Name ?? '') && name.trim() !== '';

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!changed) return;
        mutate(
            { ...user, Name: name.trim() },
            {
                onSuccess: () => toast.success(t('user_saved')),
                onError: () => toast.error(t('user_save_failed')),
            }
        );
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-2">
            <Label htmlFor="user-name">{t('user_name')}</Label>
            <div className="flex gap-2">
                <Input
                    id="user-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="off"
                    className="max-w-sm"
                />
                <Button type="submit" variant="outline" disabled={!changed || isPending}>
                    {isPending && <Spinner />}
                    {t('save')}
                </Button>
            </div>
        </form>
    );
};

export const UserProfileTab = ({ user, isSelf }: { user: UserDto; isSelf: boolean }) => {
    const { t } = useTranslation('admin');
    const updatePolicy = useUpdatePolicyField(user);
    const policy = user.Policy ?? ({} as UserPolicy);

    return (
        <div className="flex flex-col gap-4">
            <section className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4">
                <NameForm key={user.Name} user={user} />
            </section>

            {POLICY_GROUPS.map(({ titleKey, fields }) => (
                <section
                    key={titleKey}
                    className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-3"
                >
                    <h2 className="font-semibold">{t(titleKey)}</h2>
                    <div className="flex flex-col divide-y divide-border">
                        {fields.map(([key, labelKey]) => (
                            <PolicySwitch
                                key={key}
                                label={t(labelKey)}
                                description={
                                    isSelf && SELF_LOCKED.includes(key)
                                        ? t('policy_self_locked')
                                        : undefined
                                }
                                checked={!!policy[key]}
                                disabled={isSelf && SELF_LOCKED.includes(key)}
                                onCheckedChange={(checked) => updatePolicy({ [key]: checked })}
                            />
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
};
