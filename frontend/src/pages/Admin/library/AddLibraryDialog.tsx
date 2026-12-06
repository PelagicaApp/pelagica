import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FolderPlus } from 'lucide-react';
import { toast } from 'sonner';
import type { CollectionTypeOptions } from '@jellyfin/sdk/lib/generated-client/models';
import { useAddLibrary } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { COLLECTION_TYPES } from './collectionTypes';
import { AddFolderInput } from './AddFolderInput';
import { FolderList } from './FolderList';

export const AddLibraryDialog = () => {
    const { t } = useTranslation('admin');
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');
    const [type, setType] = useState<CollectionTypeOptions>('movies');
    const [paths, setPaths] = useState<string[]>([]);
    const [scan, setScan] = useState(true);
    const { mutate, isPending } = useAddLibrary();

    const reset = () => {
        setName('');
        setType('movies');
        setPaths([]);
        setScan(true);
    };

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!name.trim()) return;
        mutate(
            { name: name.trim(), collectionType: type, paths, refreshLibrary: scan },
            {
                onSuccess: () => {
                    setOpen(false);
                    reset();
                    toast.success(t('library_created'));
                },
                onError: () => toast.error(t('library_create_failed')),
            }
        );
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (!next) reset();
            }}
        >
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <FolderPlus />
                    {t('library_add')}
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <form onSubmit={onSubmit} className="flex flex-col gap-4">
                    <DialogHeader>
                        <DialogTitle>{t('library_add')}</DialogTitle>
                        <DialogDescription>{t('library_add_description')}</DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="new-library-type">{t('library_type')}</Label>
                        <Select
                            value={type}
                            onValueChange={(v) => setType(v as CollectionTypeOptions)}
                        >
                            <SelectTrigger id="new-library-type" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {COLLECTION_TYPES.map(({ value, labelKey, icon: Icon }) => (
                                    <SelectItem key={value} value={value}>
                                        <Icon className="text-muted-foreground" />
                                        {t(labelKey)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="new-library-name">{t('library_name')}</Label>
                        <Input
                            id="new-library-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoComplete="off"
                            autoFocus
                            required
                        />
                    </div>

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="new-library-folder">{t('library_folders')}</Label>
                        <FolderList
                            paths={paths}
                            onRemove={(path) => setPaths((p) => p.filter((x) => x !== path))}
                            disabled={isPending}
                        />
                        <AddFolderInput
                            id="new-library-folder"
                            onAdd={(path) => setPaths((p) => (p.includes(path) ? p : [...p, path]))}
                        />
                    </div>

                    <label className="flex items-center justify-between gap-4 text-sm">
                        {t('library_scan_after_create')}
                        <Switch checked={scan} onCheckedChange={setScan} />
                    </label>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={isPending}>
                                {t('cancel')}
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={isPending || !name.trim()}>
                            {isPending && <Spinner />}
                            {t('library_create')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
