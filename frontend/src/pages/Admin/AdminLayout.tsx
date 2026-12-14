import { Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import Page from '../Page';
import { AdminMobileNav, AdminSidebar } from './AdminSidebar';

const AdminLayout = () => {
    const { t } = useTranslation('admin');
    return (
        <Page
            title={t('title')}
            requiresAuth
            requireAdmin
            showPlayerBar={false}
            className="md:pl-52"
        >
            <AdminSidebar />
            <AdminMobileNav />
            <Outlet />
        </Page>
    );
};

export default AdminLayout;
