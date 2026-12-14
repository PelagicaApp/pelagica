import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
    isLibraryScanning,
    type LibraryOptionsPatch,
    useLibraries,
    useLibraryOptionsInfo,
    useScanLibrary,
    useUpdateLibraryOptions,
} from '@pelagica/core';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getCollectionTypeInfo } from './library/collectionTypes';
import { RemoveLibraryDialog, RenameLibraryDialog } from './library/LibraryDialogs';
import { LibraryGeneralTab } from './library/settings/LibraryGeneralTab';
import { LibraryMetadataTab } from './library/settings/LibraryMetadataTab';
import { LibraryImagesTab } from './library/settings/LibraryImagesTab';
import { LibrarySubtitlesTab } from './library/settings/LibrarySubtitlesTab';
import { LibraryMusicTab } from './library/settings/LibraryMusicTab';
import { LibraryMediaTab } from './library/settings/LibraryMediaTab';
import { getLibraryFeatures, type LibrarySettingsProps } from './library/settings/features';

const AdminLibraryPage = () => {
    const { t } = useTranslation('admin');
    const navigate = useNavigate();
    const { libraryId } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const { data: libraries, isLoading, isError } = useLibraries();
    const library = libraries?.find((l) => l.ItemId === libraryId);
    const { data: info, isLoading: infoLoading } = useLibraryOptionsInfo(library?.CollectionType);
    const updateOptions = useUpdateLibraryOptions();
    const scan = useScanLibrary();
    const [dialog, setDialog] = useState<'rename' | 'remove' | null>(null);
    const [renamedTo, setRenamedTo] = useState<string | null>(null);

    const options = library?.LibraryOptions ?? {};
    const update = (patch: LibraryOptionsPatch) => {
        if (!library?.ItemId) return;
        updateOptions.mutate(
            { id: library.ItemId, patch },
            { onError: () => toast.error(t('library_settings_save_failed')) }
        );
    };

    if (!library && renamedTo) {
        const renamed = libraries?.find((l) => l.Name === renamedTo);
        if (renamed?.ItemId) {
            return <Navigate to={`/admin/libraries/${renamed.ItemId}`} replace />;
        }
    }

    const features = getLibraryFeatures(library?.CollectionType);
    const tabs = [
        { value: 'general', label: t('library_tab_general'), show: true },
        { value: 'metadata', label: t('library_tab_metadata'), show: true },
        { value: 'images', label: t('library_tab_images'), show: true },
        { value: 'subtitles', label: t('library_tab_subtitles'), show: features.subtitles },
        { value: 'music', label: t('library_tab_music'), show: features.music },
        { value: 'media', label: t('library_tab_media'), show: features.video },
    ].filter((tab) => tab.show);
    const requested = searchParams.get('tab');
    const tab = tabs.some((x) => x.value === requested) ? requested! : 'general';

    const type = getCollectionTypeInfo(library?.CollectionType);
    const scanning = library ? isLibraryScanning(library) : false;
    const props: LibrarySettingsProps | null = library ? { library, options, info, update } : null;

    return (
        <div className="flex flex-col gap-6">
            <Link
                to="/admin/libraries"
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground self-start"
            >
                <ChevronLeft className="h-4 w-4" />
                {t('libraries')}
            </Link>

            {isLoading && (
                <div className="flex items-center gap-3">
                    <Skeleton className="h-12 w-12 rounded-xl" />
                    <Skeleton className="h-6 w-40" />
                </div>
            )}

            {isError && <p className="text-sm text-muted-foreground">{t('libraries_error')}</p>}

            {libraries && !library && (
                <p className="text-sm text-muted-foreground">{t('library_not_found')}</p>
            )}

            {library && props && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="h-12 w-12 shrink-0 flex items-center justify-center rounded-xl bg-accent/60 text-muted-foreground">
                                <type.icon className="h-6 w-6" />
                            </div>
                            <div className="flex flex-col min-w-0">
                                <h1 className="text-2xl font-semibold truncate">{library.Name}</h1>
                                <span className="text-sm text-muted-foreground">
                                    {t(type.labelKey)}
                                </span>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={scanning || scan.isPending}
                                onClick={() =>
                                    scan.mutate(library.ItemId!, {
                                        onSuccess: () =>
                                            toast.success(
                                                t('library_scan_started', { name: library.Name })
                                            ),
                                        onError: () => toast.error(t('scan_failed')),
                                    })
                                }
                            >
                                {scanning || scan.isPending ? <Spinner /> : <RefreshCw />}
                                {scanning
                                    ? t('library_scanning', {
                                          progress: Math.round(library.RefreshProgress ?? 0),
                                      })
                                    : t('library_scan')}
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => setDialog('rename')}>
                                <Pencil />
                                {t('library_rename')}
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => setDialog('remove')}>
                                <Trash2 />
                                {t('library_remove')}
                            </Button>
                        </div>
                    </div>

                    <Tabs
                        value={tab}
                        onValueChange={(value) =>
                            setSearchParams(value === 'general' ? {} : { tab: value }, {
                                replace: true,
                            })
                        }
                        className="flex flex-col gap-4"
                    >
                        <TabsList className="flex-wrap h-auto">
                            {tabs.map(({ value, label }) => (
                                <TabsTrigger key={value} value={value}>
                                    {label}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                        <TabsContent value="general">
                            <LibraryGeneralTab {...props} />
                        </TabsContent>
                        <TabsContent value="metadata">
                            {infoLoading ? <TabSkeleton /> : <LibraryMetadataTab {...props} />}
                        </TabsContent>
                        <TabsContent value="images">
                            {infoLoading ? <TabSkeleton /> : <LibraryImagesTab {...props} />}
                        </TabsContent>
                        <TabsContent value="subtitles">
                            {infoLoading ? <TabSkeleton /> : <LibrarySubtitlesTab {...props} />}
                        </TabsContent>
                        <TabsContent value="music">
                            {infoLoading ? <TabSkeleton /> : <LibraryMusicTab {...props} />}
                        </TabsContent>
                        <TabsContent value="media">
                            {infoLoading ? <TabSkeleton /> : <LibraryMediaTab {...props} />}
                        </TabsContent>
                    </Tabs>

                    <RenameLibraryDialog
                        library={library}
                        open={dialog === 'rename'}
                        onOpenChange={(open) => setDialog(open ? 'rename' : null)}
                        onRenamed={setRenamedTo}
                    />
                    <RemoveLibraryDialog
                        library={library}
                        open={dialog === 'remove'}
                        onOpenChange={(open) => setDialog(open ? 'remove' : null)}
                        onRemoved={() => navigate('/admin/libraries', { replace: true })}
                    />
                </>
            )}
        </div>
    );
};

const TabSkeleton = () => (
    <div className="rounded-2xl border border-border bg-background/60 p-4 flex flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full rounded-xl" />
        ))}
    </div>
);

export default AdminLibraryPage;
