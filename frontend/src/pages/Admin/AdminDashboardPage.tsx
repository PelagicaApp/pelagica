import { useTranslation } from 'react-i18next';

const AdminDashboardPage = () => {
    const { t } = useTranslation('admin');
    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-2xl font-semibold">{t('dashboard')}</h1>
        </div>
    );
};

export default AdminDashboardPage;
