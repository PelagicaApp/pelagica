import { useSystemInfo } from '@pelagica/core';
import { useTranslation } from 'react-i18next';
import { VERSION } from '../../../utils/version';

export const ServerInfo = () => {
    const { t } = useTranslation('admin');
    const { data: systemInfo } = useSystemInfo();

    return (
        <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold">{t('dashboard')}</h1>
            <div className="flex align-middle gap-4 text-sm text-muted-foreground">
                <span>
                    {t('serverVersion')} {systemInfo?.Version}
                </span>
                <span>
                    {t('pelagicaVersion')} {VERSION}
                </span>
            </div>
        </div>
    );
};
