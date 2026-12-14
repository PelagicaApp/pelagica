import { useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FolderOpen, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { FolderBrowserDialog } from './FolderBrowserDialog';

export const AddFolderInput = ({
    onAdd,
    isPending,
    id,
}: {
    onAdd: (path: string) => void;
    isPending?: boolean;
    id?: string;
}) => {
    const { t } = useTranslation('admin');
    const [path, setPath] = useState('');
    const [browsing, setBrowsing] = useState(false);

    const add = (value: string) => {
        const trimmed = value.trim();
        if (!trimmed) return;
        onAdd(trimmed);
        setPath('');
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            add(path);
        }
    };

    return (
        <div className="flex gap-2">
            <Input
                id={id}
                value={path}
                onChange={(e) => setPath(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={t('library_folder_path_placeholder')}
                className="font-mono text-xs"
                autoComplete="off"
            />
            <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t('library_folder_browse')}
                onClick={() => setBrowsing(true)}
            >
                <FolderOpen />
            </Button>
            <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t('library_folder_add')}
                disabled={!path.trim() || isPending}
                onClick={() => add(path)}
            >
                {isPending ? <Spinner /> : <Plus />}
            </Button>
            <FolderBrowserDialog open={browsing} onOpenChange={setBrowsing} onSelect={add} />
        </div>
    );
};
