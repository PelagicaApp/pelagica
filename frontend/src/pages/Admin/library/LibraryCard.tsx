import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { FolderCog, MoreHorizontal, Pencil, RefreshCw, Settings, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { VirtualFolderInfo } from '@jellyfin/sdk/lib/generated-client/models';
import { getItemImageUrl, isLibraryScanning, useScanLibrary } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { getCollectionTypeInfo } from './collectionTypes';
import { LibraryFoldersDialog, RemoveLibraryDialog, RenameLibraryDialog } from './LibraryDialogs';

type OpenDialog = 'rename' | 'folders' | 'remove' | null;

const LibraryImage = ({ library }: { library: VirtualFolderInfo }) => {
    const [failed, setFailed] = useState(false);
    const imageId = library.PrimaryImageItemId || library.ItemId;
    const { icon: Icon } = getCollectionTypeInfo(library.CollectionType);

    return (
        <div className="relative aspect-video bg-accent/60 flex items-center justify-center overflow-hidden">
            <Icon className="h-10 w-10 text-muted-foreground/60" />
            {imageId && !failed && (
                <img
                    src={getItemImageUrl(imageId, 'Primary', 0, { fillWidth: 480 })}
                    alt=""
                    loading="lazy"
                    onError={() => setFailed(true)}
                    className="absolute inset-0 h-full w-full object-cover"
                />
            )}
        </div>
    );
};

const ScanProgress = ({ progress }: { progress: number }) => (
    <div className="flex items-center gap-2">
        <div className="h-1.5 flex-1 rounded-full bg-accent overflow-hidden">
            <div
                className="h-full rounded-full bg-primary transition-[width] duration-500"
                style={{ width: `${progress}%` }}
            />
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">{Math.round(progress)}%</span>
    </div>
);

export const LibraryCard = ({ library }: { library: VirtualFolderInfo }) => {
    const { t } = useTranslation('admin');
    const navigate = useNavigate();
    const [dialog, setDialog] = useState<OpenDialog>(null);
    const settingsUrl = `/admin/libraries/${library.ItemId}`;
    const scan = useScanLibrary();
    const type = getCollectionTypeInfo(library.CollectionType);
    const scanning = isLibraryScanning(library);
    const locations = library.Locations ?? [];
    const dialogProps = (name: Exclude<OpenDialog, null>) => ({
        library,
        open: dialog === name,
        onOpenChange: (open: boolean) => setDialog(open ? name : null),
    });

    const startScan = () => {
        if (!library.ItemId) return;
        scan.mutate(library.ItemId, {
            onSuccess: () => toast.success(t('library_scan_started', { name: library.Name })),
            onError: () => toast.error(t('scan_failed')),
        });
    };

    return (
        <li className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm overflow-hidden flex flex-col">
            <Link
                to={settingsUrl}
                tabIndex={-1}
                aria-hidden
                className="hover:opacity-90 transition-opacity"
            >
                <LibraryImage library={library} />
            </Link>
            <div className="p-3 flex flex-col gap-2 flex-1">
                <div className="flex items-start gap-2">
                    <div className="flex flex-col min-w-0 flex-1">
                        <Link
                            to={settingsUrl}
                            className="text-sm font-medium truncate hover:underline underline-offset-2"
                        >
                            {library.Name}
                        </Link>
                        <span className="text-xs text-muted-foreground truncate">
                            {t(type.labelKey)} ·{' '}
                            {t('library_folder_count', { count: locations.length })}
                        </span>
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                className="rounded-full text-muted-foreground shrink-0 -mr-1 -mt-0.5"
                                aria-label={t('library_actions')}
                            >
                                <MoreHorizontal />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => navigate(settingsUrl)}>
                                <Settings />
                                {t('library_settings')}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                disabled={scanning || scan.isPending || !library.ItemId}
                                onSelect={startScan}
                            >
                                <RefreshCw />
                                {t('library_scan')}
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setDialog('folders')}>
                                <FolderCog />
                                {t('library_manage_folders')}
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setDialog('rename')}>
                                <Pencil />
                                {t('library_rename')}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                variant="destructive"
                                onSelect={() => setDialog('remove')}
                            >
                                <Trash2 />
                                {t('library_remove')}
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                {scanning && <ScanProgress progress={library.RefreshProgress ?? 0} />}
            </div>

            <RenameLibraryDialog {...dialogProps('rename')} />
            <LibraryFoldersDialog {...dialogProps('folders')} />
            <RemoveLibraryDialog {...dialogProps('remove')} />
        </li>
    );
};

export const LibraryCardsSkeleton = ({ count = 4 }: { count?: number }) => (
    <>
        {Array.from({ length: count }).map((_, i) => (
            <li
                key={i}
                className="rounded-2xl border border-border bg-background/60 shadow-sm overflow-hidden"
            >
                <Skeleton className="aspect-video w-full rounded-none" />
                <div className="p-3 flex flex-col gap-1.5">
                    <Skeleton className="h-3.5 w-32 max-w-3/5" />
                    <Skeleton className="h-3 w-24 max-w-2/5" />
                </div>
            </li>
        ))}
    </>
);
