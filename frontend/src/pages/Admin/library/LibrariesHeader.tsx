import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const SECTIONS = [
    { to: '/admin/libraries', labelKey: 'libraries' },
    { to: '/admin/libraries/display', labelKey: 'libraries_tab_display' },
    { to: '/admin/libraries/metadata', labelKey: 'libraries_tab_metadata' },
    { to: '/admin/libraries/nfo', labelKey: 'libraries_tab_nfo' },
];

/** Title and section tabs shared by the libraries list and the server-wide library settings. */
export const LibrariesHeader = ({ actions }: { actions?: ReactNode }) => {
    const { t } = useTranslation('admin');
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const current = SECTIONS.find((s) => s.to === pathname.replace(/\/$/, ''))?.to;

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <h1 className="text-2xl font-semibold">{t('libraries')}</h1>
                {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>
            <Tabs value={current} onValueChange={(to) => navigate(to)}>
                <TabsList className="flex-wrap h-auto">
                    {SECTIONS.map(({ to, labelKey }) => (
                        <TabsTrigger key={to} value={to}>
                            {t(labelKey)}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </Tabs>
        </div>
    );
};
