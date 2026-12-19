import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Loader2, Plus, UserRound, X } from 'lucide-react';
import {
    getProfileImageUrl,
    getProfiles,
    ProfileUnauthorizedError,
    removeProfile,
    selectProfile,
} from '@pelagica/core';
import type { Profile } from '@pelagica/core';
import { useBackKeyIntercept, useLayerActive, useNavigate } from '@/router';
import { useLayerFocusable } from '@/router/useLayerFocusable';
import FocusableButton from '@/components/FocusableButton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useScrollIntoViewOnFocus } from '@/lib/use-scroll-into-view-on-focus';
import { cn } from '@/lib/utils';

const ProfileTile = ({
    autoFocus,
    disabled,
    onSelect,
    avatar,
    title,
    subtitle,
}: {
    autoFocus?: boolean;
    disabled?: boolean;
    onSelect: () => void;
    avatar: (focused: boolean) => ReactNode;
    title: string;
    subtitle?: string;
}) => {
    const isLayerActive = useLayerActive();
    const { ref, focused, focusSelf } = useLayerFocusable<object, HTMLButtonElement>({
        focusOnHover: true,
        onEnterPress: () => ref.current?.click(),
    });

    useEffect(() => {
        if (isLayerActive && autoFocus) focusSelf();
    }, [isLayerActive, autoFocus, focusSelf]);

    useScrollIntoViewOnFocus(ref, focused);

    return (
        <button
            ref={ref}
            type="button"
            disabled={disabled}
            onClick={onSelect}
            className="flex w-36 shrink-0 scroll-mx-6 flex-col items-center gap-3 outline-none"
        >
            <div
                className={cn(
                    'rounded-full transition-transform duration-150',
                    focused && 'scale-105 ring-4 ring-ring ring-offset-4 ring-offset-background'
                )}
            >
                {avatar(focused)}
            </div>
            <div className="flex w-full flex-col items-center">
                <span
                    className={cn(
                        'w-full truncate text-base font-semibold',
                        !focused && 'text-foreground/80'
                    )}
                >
                    {title}
                </span>
                {/* Keeps every tile the same height so the row stays aligned. */}
                <span className="w-full truncate text-xs text-muted-foreground">
                    {subtitle || '\u00a0'}
                </span>
            </div>
        </button>
    );
};

const ProfileSelect = () => {
    const { t } = useTranslation(['profiles', 'common']);
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [profiles, setProfiles] = useState<Profile[]>(() => getProfiles());
    const [signingInId, setSigningInId] = useState<string | null>(null);
    const [removing, setRemoving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const interceptBackKey = useCallback(() => {
        if (!removing) return false;
        setRemoving(false);
        return true;
    }, [removing]);
    useBackKeyIntercept(interceptBackKey);

    const onSelect = useCallback(
        async (profile: Profile) => {
            if (removing) {
                await removeProfile(profile.id);
                const remaining = getProfiles();
                setProfiles(remaining);
                if (remaining.length === 0) {
                    setRemoving(false);
                    navigate('/login', { mode: 'reset' });
                }
                return;
            }

            setError(null);
            setSigningInId(profile.id);
            try {
                await selectProfile(profile);
                queryClient.clear();
                navigate('/', { mode: 'reset' });
            } catch (e) {
                if (e instanceof ProfileUnauthorizedError) {
                    // The saved session was revoked; signing in again refreshes this profile.
                    navigate(`/login?server=${encodeURIComponent(profile.serverUrl)}`);
                } else {
                    setError(t('profiles:couldnt_reach_server', { server: profile.serverName }));
                }
            } finally {
                setSigningInId(null);
            }
        },
        [removing, navigate, queryClient, t]
    );

    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-8 p-6">
            <div className="flex flex-col items-center gap-2">
                <img src="logo.svg" alt="Pelagica logo" className="h-8 w-8" />
                <h1 className="text-2xl font-semibold">{t('profiles:who_is_watching')}</h1>
            </div>

            <div className="scrollbar-hide flex max-w-full gap-8 overflow-x-auto px-6 py-4">
                {profiles.map((profile, index) => {
                    const initials = profile.userName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase();
                    const isSigningIn = signingInId === profile.id;

                    return (
                        <ProfileTile
                            key={profile.id}
                            autoFocus={index === 0}
                            disabled={signingInId !== null}
                            onSelect={() => onSelect(profile)}
                            title={profile.userName || profile.serverUrl}
                            subtitle={profile.userName ? profile.serverName : undefined}
                            avatar={() => (
                                <div className="relative">
                                    <Avatar className="size-28">
                                        <AvatarImage
                                            src={getProfileImageUrl(profile)}
                                            alt={profile.userName}
                                        />
                                        <AvatarFallback className="bg-muted text-2xl">
                                            {initials || <UserRound className="size-12" />}
                                        </AvatarFallback>
                                    </Avatar>
                                    {(isSigningIn || removing) && (
                                        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60">
                                            {isSigningIn ? (
                                                <Loader2 className="size-10 animate-spin" />
                                            ) : (
                                                <X className="size-12 text-destructive" />
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        />
                    );
                })}

                {!removing && (
                    <ProfileTile
                        disabled={signingInId !== null}
                        onSelect={() => navigate('/login?add=1')}
                        title={t('profiles:add_profile')}
                        avatar={() => (
                            <div className="flex size-28 items-center justify-center rounded-full border border-white/15 bg-white/8">
                                <Plus className="size-12 text-foreground/70" />
                            </div>
                        )}
                    />
                )}
            </div>

            {error && (
                <div className="flex items-center gap-1 text-sm text-destructive">
                    <AlertTriangle className="mr-1 inline-block h-4 w-4" />
                    <p>{error}</p>
                </div>
            )}

            <FocusableButton
                variant={removing ? 'secondary' : 'ghost'}
                disabled={signingInId !== null}
                onClick={() => {
                    setError(null);
                    setRemoving((r) => !r);
                }}
            >
                {removing ? t('common:cancel') : t('profiles:remove_profile')}
            </FocusableButton>
        </div>
    );
};

export default ProfileSelect;
