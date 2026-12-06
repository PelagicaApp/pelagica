import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { VirtualFolderInfo } from '@jellyfin/sdk/lib/generated-client/models';
import {
    useAddLibraryPath,
    useRemoveLibrary,
    useRemoveLibraryPath,
    useRenameLibrary,
} from '@pelagica/core';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { AddFolderInput } from './AddFolderInput';
import { FolderList } from './FolderList';

interface LibraryDialogProps {
    library: VirtualFolderInfo;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

interface RenameLibraryDialogProps extends LibraryDialogProps {
    onRenamed?: (newName: string) => void;
}

interface RemoveLibraryDialogProps extends LibraryDialogProps {
    onRemoved?: () => void;
}

const RenameLibraryForm = ({
    library,
    onDone,
}: {
    library: VirtualFolderInfo;
    onDone: (newName: string) => void;
}) => {
    const { t } = useTranslation('admin');
    const [name, setName] = useState(library.Name ?? '');
    const { mutate, isPending } = useRenameLibrary();

    const trimmed = name.trim();
    const unchanged = trimmed === library.Name;

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!trimmed || unchanged) return;
        mutate(
            { name: library.Name!, newName: trimmed },
            {
                onSuccess: () => {
                    onDone(trimmed);
                    toast.success(t('library_renamed'));
                },
                onError: () => toast.error(t('library_rename_failed')),
            }
        );
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <DialogHeader>
                <DialogTitle>{t('library_rename')}</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-2">
                <Label htmlFor="rename-library">{t('library_name')}</Label>
                <Input
                    id="rename-library"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="off"
                    autoFocus
                    required
                />
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="outline" disabled={isPending}>
                        {t('cancel')}
                    </Button>
                </DialogClose>
                <Button type="submit" disabled={isPending || !trimmed || unchanged}>
                    {isPending && <Spinner />}
                    {t('save')}
                </Button>
            </DialogFooter>
        </form>
    );
};

export const RenameLibraryDialog = ({
    library,
    open,
    onOpenChange,
    onRenamed,
}: RenameLibraryDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
            <RenameLibraryForm
                library={library}
                onDone={(newName) => {
                    onOpenChange(false);
                    onRenamed?.(newName);
                }}
            />
        </DialogContent>
    </Dialog>
);

export const LibraryFoldersDialog = ({ library, open, onOpenChange }: LibraryDialogProps) => {
    const { t } = useTranslation('admin');
    const addPath = useAddLibraryPath();
    const removePath = useRemoveLibraryPath();
    const name = library.Name!;
    const paths = library.Locations ?? [];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t('library_folders')}</DialogTitle>
                    <DialogDescription>
                        {t('library_folders_description', { name })}
                    </DialogDescription>
                </DialogHeader>
                <FolderList
                    paths={paths}
                    disabled={removePath.isPending}
                    pendingPath={removePath.isPending ? removePath.variables?.path : undefined}
                    onRemove={(path) =>
                        removePath.mutate(
                            { name, path },
                            {
                                onSuccess: () => toast.success(t('library_folder_removed')),
                                onError: () => toast.error(t('library_folder_remove_failed')),
                            }
                        )
                    }
                />
                <AddFolderInput
                    isPending={addPath.isPending}
                    onAdd={(path) => {
                        if (paths.includes(path)) return;
                        addPath.mutate(
                            { name, path },
                            {
                                onSuccess: () => toast.success(t('library_folder_added')),
                                onError: () => toast.error(t('library_folder_add_failed')),
                            }
                        );
                    }}
                />
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">{t('close')}</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export const RemoveLibraryDialog = ({
    library,
    open,
    onOpenChange,
    onRemoved,
}: RemoveLibraryDialogProps) => {
    const { t } = useTranslation('admin');
    const { mutate, isPending } = useRemoveLibrary();

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('library_remove_confirm_title')}</DialogTitle>
                    <DialogDescription>
                        {t('library_remove_confirm_description', { name: library.Name })}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline" disabled={isPending}>
                            {t('cancel')}
                        </Button>
                    </DialogClose>
                    <Button
                        variant="destructive"
                        disabled={isPending}
                        onClick={() =>
                            mutate(library.Name!, {
                                onSuccess: () => {
                                    onOpenChange(false);
                                    toast.success(t('library_removed'));
                                    onRemoved?.();
                                },
                                onError: () => toast.error(t('library_remove_failed')),
                            })
                        }
                    >
                        {isPending && <Spinner />}
                        {t('library_remove')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
