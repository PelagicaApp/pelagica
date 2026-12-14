import {
    House,
    Link,
    Palette,
    PanelsTopLeft,
    SlidersHorizontal,
    Stamp,
    type LucideIcon,
} from 'lucide-react';

export type PelagicaSettingsSection =
    'general' | 'homesections' | 'itempage' | 'branding' | 'themes' | 'links';

export const PELAGICA_SETTINGS_SECTIONS: {
    id: PelagicaSettingsSection;
    icon: LucideIcon;
}[] = [
    { id: 'general', icon: SlidersHorizontal },
    { id: 'homesections', icon: House },
    { id: 'itempage', icon: PanelsTopLeft },
    { id: 'links', icon: Link },
    { id: 'branding', icon: Stamp },
    { id: 'themes', icon: Palette },
];

export const PELAGICA_SETTINGS_PATH = '/admin/pelagica';

export const pelagicaSettingsPath = (section: PelagicaSettingsSection) =>
    section === 'general' ? PELAGICA_SETTINGS_PATH : `${PELAGICA_SETTINGS_PATH}/${section}`;

export const pelagicaSettingsLabelKey = (section: PelagicaSettingsSection) =>
    `settings:category_${section}`;

export const isPelagicaSettingsSection = (
    value: string | null | undefined
): value is PelagicaSettingsSection => PELAGICA_SETTINGS_SECTIONS.some((s) => s.id === value);
