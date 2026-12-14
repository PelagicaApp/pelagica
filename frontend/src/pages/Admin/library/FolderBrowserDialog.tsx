import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUp, ChevronRight, Folder, HardDrive } from 'lucide-react';
import { useServerDirectories, useServerParentPath } from '@pelagica/core';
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
import { Skeleton } from '@/components/ui/skeleton';

interface FolderBrowserDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelect: (path: string) => void;
}

export const FolderBrowserDialog = ({ open, onOpenChange, onSelect }: FolderBrowserDialogProps) => {
    const { t } = useTranslation('admin');
    // undefined = list drives / filesystem roots
    const [path, setPathState] = useState<string | undefined>(undefined);
    const [typed, setTyped] = useState('');
    const { data: entries, isLoading, isError } = useServerDirectories(path, open);
    const { data: parent } = useServerParentPath(path);

    const setPath = (next: string | undefined) => {
        setPathState(next);
        setTyped(next ?? '');
    };

    const goTo = (event: FormEvent) => {
        event.preventDefault();
        event.stopPropagation();
        setPath(typed.trim() || undefined);
    };

    const directories = (entries ?? [])
        .filter((e) => e.Path)
        .sort((a, b) => (a.Name ?? '').localeCompare(b.Name ?? ''));

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>{t('library_folder_browse')}</DialogTitle>
                    <DialogDescription>{t('library_folder_browse_description')}</DialogDescription>
                </DialogHeader>

                <form onSubmit={goTo} className="flex gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={!path}
                        aria-label={t('library_folder_up')}
                        onClick={() => setPath(parent ?? undefined)}
                    >
                        <ArrowUp />
                    </Button>
                    <Input
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                        placeholder={t('library_folder_path_placeholder')}
                        className="font-mono text-xs"
                        autoComplete="off"
                    />
                    <Button type="submit" variant="outline">
                        {t('library_folder_go')}
                    </Button>
                </form>

                <div className="h-72 overflow-y-auto rounded-xl border border-border p-1">
                    {isLoading && (
                        <div className="flex flex-col gap-1 p-1">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <Skeleton key={i} className="h-8 w-full rounded-lg" />
                            ))}
                        </div>
                    )}
                    {isError && (
                        <p className="p-3 text-sm text-muted-foreground">
                            {t('library_folder_error')}
                        </p>
                    )}
                    {entries && directories.length === 0 && (
                        <p className="p-3 text-sm text-muted-foreground">
                            {t('library_folder_empty')}
                        </p>
                    )}
                    {directories.length > 0 && (
                        <ul className="flex flex-col">
                            {directories.map((entry) => {
                                const Icon = path ? Folder : HardDrive;
                                return (
                                    <li key={entry.Path}>
                                        <button
                                            type="button"
                                            onClick={() => setPath(entry.Path!)}
                                            className="w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-left hover:bg-accent/60 transition-colors"
                                        >
                                            <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                                            <span className="truncate flex-1">
                                                {entry.Name || entry.Path}
                                            </span>
                                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="outline">
                            {t('cancel')}
                        </Button>
                    </DialogClose>
                    <Button
                        type="button"
                        disabled={!path}
                        onClick={() => {
                            onSelect(path!);
                            onOpenChange(false);
                        }}
                    >
                        {t('library_folder_select')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
