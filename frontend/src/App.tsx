import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { SearchProvider } from './context/SearchProvider.tsx';
import { AdminItemDialogsProvider } from './context/AdminItemDialogsProvider.tsx';
import { SeerrItemDialogProvider } from './context/SeerrItemDialogProvider.tsx';
import { SearchCommand } from './components/SearchCommand.tsx';
import { KeyboardShortcuts } from './components/KeyboardShortcuts.tsx';
import { RemoteControlManager } from './features/remoteControl/RemoteControlManager.tsx';
import { MusicPlaybackProvider } from './context/MusicPlaybackProvider.tsx';
import PelagicaThemeLoader from './components/PelagicaThemeProvider.tsx';
import { Toaster } from './components/ui/sonner.tsx';
import StatsConsentModal from './components/StatsConsentModal.tsx';
import { ScrollToTop } from './components/ScrollToTop.tsx';
import { DesktopDragRegion } from './components/DesktopDragRegion.tsx';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './components/theme-provider.tsx';
import { BASE_PATH } from '@pelagica/core';

const HomePage = lazy(() => import('./pages/Home/HomePage.tsx'));
const LoginPage = lazy(() => import('./pages/Login/LoginPage.tsx'));
const LibraryPage = lazy(() => import('./pages/Library/LibraryPage.tsx'));
const ItemPage = lazy(() => import('./pages/Item/ItemPage.tsx'));
const PersonPage = lazy(() => import('./pages/Person/PersonPage.tsx'));
const PlayerPage = lazy(() => import('./pages/Player/PlayerPage.tsx'));
const SettingsPage = lazy(() => import('./pages/Settings/SettingsPage.tsx'));

const SearchPage = lazy(() => import('./pages/Search/SearchPage.tsx'));
const ThemeBrowserPage = lazy(() => import('./pages/ThemeBrowser/ThemeBrowserPage.tsx'));
const NotFoundPage = lazy(() => import('./pages/NotFound/NotFoundPage.tsx'));
const PhotoViewerPage = lazy(() => import('./pages/PhotoViewer/PhotoViewerPage.tsx'));
const MusicLayout = lazy(() => import('./pages/Music/MusicLayout.tsx'));
const MusicMainContent = lazy(() => import('./pages/Music/MusicMainContent.tsx'));
const MusicAlbumView = lazy(() => import('./pages/Music/MusicAlbumView.tsx'));
const MusicPlaylistView = lazy(() => import('./pages/Music/MusicPlaylistView.tsx'));
const MusicArtistView = lazy(() => import('./pages/Music/MusicArtistView.tsx'));
const GenrePage = lazy(() => import('./pages/Genre/GenrePage.tsx'));
const StudioPage = lazy(() => import('./pages/Studio/StudioPage.tsx'));
const StudiosPage = lazy(() => import('./pages/Studios/StudiosPage.tsx'));
const ItemsSectionPage = lazy(() => import('./pages/Items/ItemsSectionPage.tsx'));
const LivetvPage = lazy(() => import('./pages/Live/LiveTvPage.tsx'));
const AdminLayout = lazy(() => import('./pages/Admin/AdminLayout.tsx'));
const AdminDashboardPage = lazy(() => import('./pages/Admin/AdminDashboardPage.tsx'));
const AdminActivityPage = lazy(() => import('./pages/Admin/AdminActivityPage.tsx'));
const AdminDevicesPage = lazy(() => import('./pages/Admin/AdminDevicesPage.tsx'));
const AdminSessionsPage = lazy(() => import('./pages/Admin/AdminSessionsPage.tsx'));
const AdminTasksPage = lazy(() => import('./pages/Admin/AdminTasksPage.tsx'));
const AdminUsersPage = lazy(() => import('./pages/Admin/AdminUsersPage.tsx'));
const AdminUserPage = lazy(() => import('./pages/Admin/AdminUserPage.tsx'));
const AdminLibrariesPage = lazy(() => import('./pages/Admin/AdminLibrariesPage.tsx'));
const AdminLibraryPage = lazy(() => import('./pages/Admin/AdminLibraryPage.tsx'));
const AdminLibraryDisplayPage = lazy(() => import('./pages/Admin/AdminLibraryDisplayPage.tsx'));
const AdminLibraryMetadataPage = lazy(() => import('./pages/Admin/AdminLibraryMetadataPage.tsx'));
const AdminLibraryNfoPage = lazy(() => import('./pages/Admin/AdminLibraryNfoPage.tsx'));
const AdminPlaybackPage = lazy(() => import('./pages/Admin/AdminPlaybackPage.tsx'));
const AdminLiveTvPage = lazy(() => import('./pages/Admin/AdminLiveTvPage.tsx'));
const AdminGeneralPage = lazy(() => import('./pages/Admin/AdminGeneralPage.tsx'));
const AdminPlaceholderPage = lazy(() => import('./pages/Admin/AdminPlaceholderPage.tsx'));

const SettingsRedirect = () => {
    const { search } = useLocation();
    return <Navigate to={`/admin/pelagica${search}`} replace />;
};

const queryClient = new QueryClient();

export default function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <ThemeProvider>
                <MusicPlaybackProvider>
                    <SearchProvider>
                        <BrowserRouter basename={BASE_PATH || undefined}>
                            <AdminItemDialogsProvider>
                                <SeerrItemDialogProvider>
                                    <ScrollToTop />
                                    <DesktopDragRegion />
                                    <KeyboardShortcuts />
                                    <RemoteControlManager />
                                    <SearchCommand />
                                    <PelagicaThemeLoader />
                                    <Toaster />
                                    <StatsConsentModal />
                                    <Suspense fallback={null}>
                                        <Routes>
                                            <Route path="/" element={<HomePage />} />
                                            <Route path="/library" element={<LibraryPage />} />
                                            <Route path="/item/:itemId" element={<ItemPage />} />
                                            <Route
                                                path="/person/:itemId"
                                                element={<PersonPage />}
                                            />
                                            <Route path="/genre/:itemId" element={<GenrePage />} />
                                            <Route
                                                path="/studio/:itemId"
                                                element={<StudioPage />}
                                            />
                                            <Route path="/studios" element={<StudiosPage />} />
                                            <Route
                                                path="/items/section"
                                                element={<ItemsSectionPage />}
                                            />
                                            <Route path="/login" element={<LoginPage />} />
                                            <Route path="/play/:itemId" element={<PlayerPage />} />
                                            <Route
                                                path="/settings"
                                                element={<SettingsRedirect />}
                                            />
                                            <Route
                                                path="/browse-themes"
                                                element={<ThemeBrowserPage />}
                                            />
                                            <Route path="/search" element={<SearchPage />} />
                                            <Route path="/live" element={<LivetvPage />} />
                                            <Route
                                                path="/photo/:itemId"
                                                element={<PhotoViewerPage />}
                                            />
                                            <Route path="/music" element={<MusicLayout />}>
                                                <Route index element={<MusicMainContent />} />
                                                <Route
                                                    path="album/:itemId"
                                                    element={<MusicAlbumView />}
                                                />
                                                <Route
                                                    path="playlist/:itemId"
                                                    element={<MusicPlaylistView />}
                                                />
                                                <Route
                                                    path="artist/:itemId"
                                                    element={<MusicArtistView />}
                                                />
                                            </Route>
                                            <Route path="/admin" element={<AdminLayout />}>
                                                <Route index element={<AdminDashboardPage />} />
                                                <Route
                                                    path="activity"
                                                    element={<AdminActivityPage />}
                                                />
                                                <Route
                                                    path="sessions"
                                                    element={<AdminSessionsPage />}
                                                />
                                                <Route
                                                    path="devices"
                                                    element={<AdminDevicesPage />}
                                                />
                                                <Route path="tasks" element={<AdminTasksPage />} />
                                                <Route
                                                    path="general"
                                                    element={<AdminGeneralPage />}
                                                />
                                                <Route path="users" element={<AdminUsersPage />} />
                                                <Route
                                                    path="users/:userId"
                                                    element={<AdminUserPage />}
                                                />
                                                <Route
                                                    path="libraries"
                                                    element={<AdminLibrariesPage />}
                                                />
                                                <Route
                                                    path="libraries/display"
                                                    element={<AdminLibraryDisplayPage />}
                                                />
                                                <Route
                                                    path="libraries/metadata"
                                                    element={<AdminLibraryMetadataPage />}
                                                />
                                                <Route
                                                    path="libraries/nfo"
                                                    element={<AdminLibraryNfoPage />}
                                                />
                                                <Route
                                                    path="libraries/:libraryId"
                                                    element={<AdminLibraryPage />}
                                                />
                                                <Route path="pelagica" element={<SettingsPage />} />
                                                <Route
                                                    path="pelagica/:section"
                                                    element={<SettingsPage />}
                                                />
                                                <Route
                                                    path="playback"
                                                    element={<AdminPlaybackPage />}
                                                />
                                                <Route
                                                    path="livetv"
                                                    element={<AdminLiveTvPage />}
                                                />
                                                <Route
                                                    path="*"
                                                    element={<AdminPlaceholderPage />}
                                                />
                                            </Route>
                                            <Route path="*" element={<NotFoundPage />} />
                                        </Routes>
                                    </Suspense>
                                </SeerrItemDialogProvider>
                            </AdminItemDialogsProvider>
                        </BrowserRouter>
                    </SearchProvider>
                </MusicPlaybackProvider>
            </ThemeProvider>
        </QueryClientProvider>
    );
}
