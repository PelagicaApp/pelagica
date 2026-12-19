import { activateProfile, getProfiles } from '@pelagica/core';

/**
 * Where you should land when no profile is chosen yet:
 * - no saved profiles: the login flow
 * - one profile: hoem with that profile
 * - multiple profiles: the profile picker
 */
export function getProfileEntryRoute(): string {
    const profiles = getProfiles();
    if (profiles.length === 0) return '/login';
    if (profiles.length === 1) {
        activateProfile(profiles[0]);
        return '/';
    }
    return '/profiles';
}

export function getRouteAfterSignOut(serverUrl?: string): string {
    if (getProfiles().length > 0) return '/profiles';
    return serverUrl ? `/login?server=${encodeURIComponent(serverUrl)}` : '/login';
}
