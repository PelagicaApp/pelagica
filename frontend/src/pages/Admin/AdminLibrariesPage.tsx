import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useLibraries, useScanAllLibraries } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { AddLibraryDialog } from './library/AddLibraryDialog';
import { LibraryCard, LibraryCardsSkeleton } from './library/LibraryCard';
import { LibrariesHeader } from './library/LibrariesHeader';

const AdminLibrariesPage = () => {
    const { t } = useTranslation('admin');
    const { data: libraries, isLoading, isError } = useLibraries();
    const scanAll = useScanAllLibraries();

    const sorted = useMemo(
        () => [...(libraries ?? [])].sort((a, b) => (a.Name ?? '').localeCompare(b.Name ?? '')),
        [libraries]
    );

    return (
        <div className="flex flex-col gap-6">
            <LibrariesHeader
                actions={
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={scanAll.isPending || sorted.length === 0}
                            onClick={() =>
                                scanAll.mutate(undefined, {
                                    onSuccess: () => toast.success(t('scan_started')),
                                    onError: () => toast.error(t('scan_failed')),
                                })
                            }
                        >
                            {scanAll.isPending ? <Spinner /> : <RefreshCw />}
                            {t('scan_all_libraries')}
                        </Button>
                        <AddLibraryDialog />
                    </>
                }
            />

            {isError && <p className="text-sm text-muted-foreground">{t('libraries_error')}</p>}

            {libraries && sorted.length === 0 && (
                <p className="text-sm text-muted-foreground">{t('libraries_empty')}</p>
            )}

            {(isLoading || sorted.length > 0) && (
                <ul className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]">
                    {isLoading ? (
                        <LibraryCardsSkeleton />
                    ) : (
                        sorted.map((library) => (
                            <LibraryCard key={library.ItemId} library={library} />
                        ))
                    )}
                </ul>
            )}
        </div>
    );
};

export default AdminLibrariesPage;
