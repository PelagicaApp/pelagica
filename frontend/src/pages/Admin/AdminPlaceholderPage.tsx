import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ADMIN_NAV } from './adminNav';

const AdminPlaceholderPage = () => {
    const { t } = useTranslation('admin');
    const { pathname } = useLocation();
    const item = ADMIN_NAV.flatMap((g) => g.items).find((i) => i.to === pathname);
    const labelKey = item?.labelKey ?? 'title';

    return (
        <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold">{t(labelKey)}</h1>
            <p className="text-muted-foreground">Comin Soon.</p>
        </div>
    );
};

export default AdminPlaceholderPage;
