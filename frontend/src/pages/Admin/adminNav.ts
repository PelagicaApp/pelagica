import {
    Activity,
    ClockArrowUp,
    Folders,
    LayoutDashboard,
    MonitorPlay,
    MonitorSmartphone,
    PlayCircle,
    Plug,
    Settings,
    Tv,
    Users,
    type LucideIcon,
} from 'lucide-react';
import {
    PELAGICA_SETTINGS_SECTIONS,
    pelagicaSettingsLabelKey,
    pelagicaSettingsPath,
} from '../Settings/sections';

export interface AdminNavItem {
    to: string;
    labelKey: string;
    icon: LucideIcon;
    end?: boolean;
}

export interface AdminNavGroup {
    labelKey?: string;
    items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavGroup[] = [
    {
        items: [{ to: '/admin', labelKey: 'dashboard', icon: LayoutDashboard, end: true }],
    },
    {
        labelKey: 'category_monitoring',
        items: [
            { to: '/admin/sessions', labelKey: 'sessions', icon: MonitorPlay },
            { to: '/admin/activity', labelKey: 'activity', icon: Activity },
            { to: '/admin/devices', labelKey: 'devices', icon: MonitorSmartphone },
        ],
    },
    {
        labelKey: 'category_server',
        items: [
            { to: '/admin/general', labelKey: 'general', icon: Settings },
            { to: '/admin/users', labelKey: 'users', icon: Users },
            { to: '/admin/libraries', labelKey: 'libraries', icon: Folders },
            { to: '/admin/playback', labelKey: 'playback', icon: PlayCircle },
            { to: '/admin/livetv', labelKey: 'livetv', icon: Tv },
            { to: '/admin/plugins', labelKey: 'plugins', icon: Plug },
            { to: '/admin/tasks', labelKey: 'scheduled_tasks', icon: ClockArrowUp },
        ],
    },
    {
        labelKey: 'category_pelagica',
        items: PELAGICA_SETTINGS_SECTIONS.map(({ id, icon }) => ({
            to: pelagicaSettingsPath(id),
            labelKey: pelagicaSettingsLabelKey(id),
            icon,
            end: id === 'general',
        })),
    },
];
