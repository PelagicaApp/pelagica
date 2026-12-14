import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { UserDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useMediaFolders } from '@pelagica/core';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { PolicySwitch } from './PolicySwitch';
import { useUpdatePolicyField } from './useUpdatePolicyField';

const LibraryCheckbox = ({
    name,
    checked,
    onCheckedChange,
}: {
    name: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
}) => {
    const id = useId();
    return (
        <div className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <Checkbox
                id={id}
                checked={checked}
                onCheckedChange={(value) => onCheckedChange(value === true)}
            />
            <Label htmlFor={id} className="text-sm font-normal">
                {name}
            </Label>
        </div>
    );
};

export const UserAccessTab = ({ user }: { user: UserDto }) => {
    const { t } = useTranslation('admin');
    const updatePolicy = useUpdatePolicyField(user);
    const { data: folders, isLoading } = useMediaFolders();
    const allFolders = !!user.Policy?.EnableAllFolders;
    const enabled = new Set(user.Policy?.EnabledFolders ?? []);

    const toggleFolder = (folderId: string, checked: boolean) => {
        const next = new Set(enabled);
        if (checked) next.add(folderId);
        else next.delete(folderId);
        updatePolicy({ EnabledFolders: [...next] });
    };

    return (
        <section className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-3">
            <h2 className="font-semibold">{t('user_section_libraries')}</h2>
            <PolicySwitch
                label={t('policy_all_libraries')}
                description={t('policy_all_libraries_description')}
                checked={allFolders}
                onCheckedChange={(checked) => updatePolicy({ EnableAllFolders: checked })}
            />

            {!allFolders && (
                <div className="flex flex-col divide-y divide-border border-t border-border pt-3">
                    {isLoading &&
                        Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-4 w-40 my-2" />
                        ))}
                    {folders?.map((folder) => (
                        <LibraryCheckbox
                            key={folder.Id}
                            name={folder.Name ?? ''}
                            checked={enabled.has(folder.Id!)}
                            onCheckedChange={(checked) => toggleFolder(folder.Id!, checked)}
                        />
                    ))}
                </div>
            )}
        </section>
    );
};
