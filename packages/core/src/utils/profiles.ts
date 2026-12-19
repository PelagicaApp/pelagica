import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import { getUserApi } from '@jellyfin/sdk/lib/utils/api/user-api';
import { getSessionApi } from '@jellyfin/sdk/lib/utils/api/session-api';
import type { UserDto } from '@jellyfin/sdk/lib/generated-client/models';
import { createApi } from '../api/jellyfinClient';
import {
    clearCredentials,
    getAccessToken,
    getServerUrl,
    getUserId,
    saveCredentials,
} from './localstorageCredentials';
import { randomUUID } from './randomUUID';

export interface Profile {
    id: string;
    serverUrl: string;
    serverName: string;
    userId: string;
    userName: string;
    imageTag?: string | null;
    accessToken: string;
}

const STORAGE_PROFILES_KEY = 'pelagica_profiles';
const STORAGE_ACTIVE_PROFILE_KEY = 'pelagica_active_profile';

function readProfiles(): Profile[] | null {
    try {
        const raw = localStorage.getItem(STORAGE_PROFILES_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : null;
    } catch {
        return null;
    }
}

function writeProfiles(profiles: Profile[]): void {
    localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profiles));
}

/**
 * Turns the single session from before profiles existed into a profile.
 */
function migrateLegacySession(): Profile[] {
    const serverUrl = getServerUrl();
    const userId = getUserId();
    const accessToken = getAccessToken();
    if (!serverUrl || !userId || !accessToken) return [];

    const profile: Profile = {
        id: randomUUID(),
        serverUrl,
        serverName: serverUrl,
        userId,
        userName: '',
        accessToken,
    };
    localStorage.setItem(STORAGE_ACTIVE_PROFILE_KEY, profile.id);
    return [profile];
}

export function getProfiles(): Profile[] {
    const stored = readProfiles();
    if (stored) return stored;

    const migrated = migrateLegacySession();
    writeProfiles(migrated);
    return migrated;
}

export function getActiveProfileId(): string | null {
    return localStorage.getItem(STORAGE_ACTIVE_PROFILE_KEY);
}

export function getActiveProfile(): Profile | null {
    const id = getActiveProfileId();
    if (!id || !getAccessToken()) return null;
    return getProfiles().find((p) => p.id === id) ?? null;
}

export function activateProfile(profile: Profile): void {
    saveCredentials(profile.serverUrl, profile.userId, profile.accessToken);
    localStorage.setItem(STORAGE_ACTIVE_PROFILE_KEY, profile.id);
}

export function deactivateProfile(): void {
    clearCredentials();
    localStorage.removeItem(STORAGE_ACTIVE_PROFILE_KEY);
}

function sameServer(a: string, b: string): boolean {
    return a.replace(/\/+$/, '') === b.replace(/\/+$/, '');
}

async function fetchServerName(serverUrl: string): Promise<string | undefined> {
    try {
        const res = await getSystemApi(createApi(serverUrl)).getPublicSystemInfo();
        return res.data.ServerName ?? undefined;
    } catch {
        return undefined;
    }
}

export async function saveProfileFromSignIn(
    serverUrl: string,
    user: UserDto | undefined,
    accessToken: string
): Promise<Profile> {
    const userId = user?.Id ?? '';
    const profiles = getProfiles();
    const existing = profiles.find(
        (p) => p.userId === userId && sameServer(p.serverUrl, serverUrl)
    );
    const serverName = (await fetchServerName(serverUrl)) ?? existing?.serverName ?? serverUrl;

    const profile: Profile = {
        id: existing?.id ?? randomUUID(),
        serverUrl,
        serverName,
        userId,
        userName: user?.Name ?? existing?.userName ?? '',
        imageTag: user?.PrimaryImageTag ?? null,
        accessToken,
    };

    writeProfiles([profile, ...profiles.filter((p) => p.id !== profile.id)]);
    activateProfile(profile);
    return profile;
}

export class ProfileUnauthorizedError extends Error {
    constructor() {
        super('Profile token was rejected');
    }
}

export async function selectProfile(profile: Profile): Promise<Profile> {
    let user: UserDto;
    try {
        const res = await getUserApi(
            createApi(profile.serverUrl, profile.accessToken)
        ).getCurrentUser();
        user = res.data;
    } catch (error) {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 401 || status === 403) throw new ProfileUnauthorizedError();
        throw error;
    }

    const serverName = (await fetchServerName(profile.serverUrl)) ?? profile.serverName;
    const updated: Profile = {
        ...profile,
        serverName,
        userName: user.Name ?? profile.userName,
        imageTag: user.PrimaryImageTag ?? null,
    };
    const profiles = getProfiles();
    writeProfiles([updated, ...profiles.filter((p) => p.id !== profile.id)]);
    activateProfile(updated);
    return updated;
}

/**
 * Refreshes the active profile's cached name and image from the signed-in user
 */
export function syncActiveProfile(user: UserDto): void {
    const id = getActiveProfileId();
    if (!id || user.Id === undefined) return;
    const profiles = getProfiles();
    const profile = profiles.find((p) => p.id === id);
    if (!profile || profile.userId !== user.Id) return;

    const userName = user.Name ?? profile.userName;
    const imageTag = user.PrimaryImageTag ?? null;
    if (profile.userName === userName && (profile.imageTag ?? null) === imageTag) return;

    writeProfiles(profiles.map((p) => (p.id === id ? { ...p, userName, imageTag } : p)));
}

/**
 * Forgets a profile and ends its server session and forgets its credentials if it was the active profile.
 */
export async function removeProfile(profileId: string): Promise<void> {
    const profiles = getProfiles();
    const profile = profiles.find((p) => p.id === profileId);
    writeProfiles(profiles.filter((p) => p.id !== profileId));
    if (getActiveProfileId() === profileId) deactivateProfile();
    if (!profile) return;

    try {
        await getSessionApi(createApi(profile.serverUrl, profile.accessToken)).reportSessionEnded();
    } catch {
        // the token may already be revoked or the server unreachable
    }
}

export function getProfileImageUrl(profile: Profile): string {
    if (!profile.imageTag) return '';
    try {
        const url = new URL(profile.serverUrl);
        url.pathname = [
            url.pathname.replace(/\/+$/, ''),
            'Users',
            profile.userId,
            'Images',
            'Primary',
        ].join('/');
        url.searchParams.append('quality', '90');
        url.searchParams.append('tag', profile.imageTag);
        return url.toString();
    } catch {
        return '';
    }
}
