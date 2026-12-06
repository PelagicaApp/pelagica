import { useTranslation } from 'react-i18next';
import { Folder, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

export const FolderList = ({
    paths,
    onRemove,
    pendingPath,
    disabled,
}: {
    paths: string[];
    onRemove: (path: string) => void;
    pendingPath?: string;
    disabled?: boolean;
}) => {
    const { t } = useTranslation('admin');

    if (paths.length === 0) {
        return <p className="text-sm text-muted-foreground">{t('library_folders_empty')}</p>;
    }

    return (
        <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
            {paths.map((path) => (
                <li key={path} className="flex items-center gap-2 pl-3 pr-1 py-1">
                    <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="flex-1 min-w-0 truncate font-mono text-xs" title={path}>
                        {path}
                    </span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-full text-muted-foreground hover:text-destructive"
                        aria-label={t('library_folder_remove')}
                        disabled={disabled}
                        onClick={() => onRemove(path)}
                    >
                        {pendingPath === path ? <Spinner /> : <X />}
                    </Button>
                </li>
            ))}
        </ul>
    );
};
