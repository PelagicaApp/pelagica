import { StatsGrid } from './components/StatsGrid';
import { ActivityList } from './components/ActivityList';
import { PathsList } from './components/PathsList';
import { ServerActions } from './components/ServerActions';
import { ServerInfo } from './components/ServerInfo';
import { RunningTasks } from './components/RunningTasks';

const AdminDashboardPage = () => {
    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <ServerInfo />
                <ServerActions />
            </div>
            <RunningTasks />
            <StatsGrid />
            <div className="grid gap-4 lg:grid-cols-2 items-start">
                <PathsList />
                <ActivityList />
            </div>
        </div>
    );
};

export default AdminDashboardPage;
