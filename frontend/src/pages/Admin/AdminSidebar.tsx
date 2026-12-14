import { NavLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useServerInfo } from '@pelagica/core';
import { cn } from '@/lib/utils';
import { ADMIN_NAV, type AdminNavItem } from './adminNav';
import ServerLogo from '../../components/ServerLogo';

const glassSurface = 'border border-border bg-background/60 backdrop-blur shadow-sm';

const navItemClass = ({ isActive }: { isActive: boolean }) =>
    cn(
        'flex items-center gap-2.5 rounded-full px-3 h-9 text-sm whitespace-nowrap transition-colors',
        'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
        isActive && 'bg-accent text-foreground font-medium'
    );

const SidebarLink = ({ item }: { item: AdminNavItem }) => {
    const { t } = useTranslation('admin');
    const Icon = item.icon;
    return (
        <NavLink to={item.to} end={item.end} className={navItemClass}>
            <Icon className="h-4 w-4 shrink-0" />
            {t(item.labelKey)}
        </NavLink>
    );
};

export const AdminSidebar = () => {
    const { t } = useTranslation('admin');
    const { data: serverInfo } = useServerInfo();

    return (
        <aside
            className={cn(
                'hidden md:flex fixed left-2 top-17 bottom-2 z-40 w-56 flex-col rounded-3xl p-2',
                glassSurface
            )}
        >
            <div className="px-3 pt-2 pb-3 flex items-center gap-2.5">
                <ServerLogo className="h-8 w-8 rounded-full" />
                <div className="flex flex-col overflow-hidden">
                    <span className="truncate font-medium">
                        {serverInfo?.ServerName ?? t('server')}
                    </span>
                    {serverInfo?.Version && (
                        <span className="text-xs text-muted-foreground -mt-0.5">
                            {serverInfo.Version}
                        </span>
                    )}
                </div>
            </div>

            <nav className="custom-scrollbar flex flex-col gap-0.5 overflow-y-auto">
                {ADMIN_NAV.map((group, i) => (
                    <div key={i} className="flex flex-col gap-0.5">
                        {group.labelKey && (
                            <div className="px-3 pt-4 pb-1 text-xs text-muted-foreground">
                                {t(group.labelKey)}
                            </div>
                        )}
                        {group.items.map((item) => (
                            <SidebarLink key={item.to} item={item} />
                        ))}
                    </div>
                ))}
            </nav>
        </aside>
    );
};

export const AdminMobileNav = () => (
    <nav
        className={cn(
            'md:hidden flex gap-0.5 overflow-x-auto rounded-full p-1 mb-4 [&::-webkit-scrollbar]:hidden',
            glassSurface
        )}
    >
        {ADMIN_NAV.flatMap((group) => group.items).map((item) => (
            <SidebarLink key={item.to} item={item} />
        ))}
    </nav>
);
