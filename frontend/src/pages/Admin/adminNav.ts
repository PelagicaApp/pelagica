import {
    Activity,
    ClockArrowUp,
    Folders,
    LayoutDashboard,
    MonitorSmartphone,
    Network,
    PlayCircle,
    Plug,
    Settings,
    Users,
    type LucideIcon,
} from 'lucide-react';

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
        items: [
            { to: '/admin', labelKey: 'dashboard', icon: LayoutDashboard, end: true },
            { to: '/admin/activity', labelKey: 'activity', icon: Activity },
            { to: '/admin/devices', labelKey: 'devices', icon: MonitorSmartphone },
            { to: '/admin/tasks', labelKey: 'scheduled_tasks', icon: ClockArrowUp },
        ],
    },
    {
        labelKey: 'category_server',
        items: [
            { to: '/admin/general', labelKey: 'general', icon: Settings },
            { to: '/admin/users', labelKey: 'users', icon: Users },
            { to: '/admin/libraries', labelKey: 'libraries', icon: Folders },
            { to: '/admin/playback', labelKey: 'playback', icon: PlayCircle },
            { to: '/admin/networking', labelKey: 'networking', icon: Network },
            { to: '/admin/plugins', labelKey: 'plugins', icon: Plug },
        ],
    },
    {
        labelKey: 'category_pelagica',
        items: [{ to: '/settings', labelKey: 'pelagica_settings', icon: Settings }],
    },
];
