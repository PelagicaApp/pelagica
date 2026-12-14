import { useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, ImageUp, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { UserDto } from '@jellyfin/sdk/lib/generated-client/models';
import { getUserProfileImageUrl, useDeleteUserImage, useUploadUserImage } from '@pelagica/core';
import { AvatarCropDialog } from '@/components/AvatarCropDialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';

export const UserAvatarEditor = ({ user }: { user: UserDto }) => {
    const { t } = useTranslation('admin');
    const inputRef = useRef<HTMLInputElement>(null);
    const [cropFile, setCropFile] = useState<File | null>(null);
    const upload = useUploadUserImage();
    const remove = useDeleteUserImage();
    const isBusy = upload.isPending || remove.isPending;
    const name = user.Name ?? '';

    const onFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            toast.error(t('avatar_invalid_file', { ns: 'sidebar' }));
            return;
        }
        setCropFile(file);
    };

    const onCropped = (cropped: File) =>
        upload.mutate(
            { userId: user.Id!, file: cropped },
            {
                onSuccess: () => {
                    setCropFile(null);
                    toast.success(t('avatar_updated', { ns: 'sidebar' }));
                },
                onError: () => toast.error(t('avatar_update_failed', { ns: 'sidebar' })),
            }
        );

    const onRemove = () =>
        remove.mutate(user.Id!, {
            onSuccess: () => toast.success(t('avatar_removed')),
            onError: () => toast.error(t('avatar_remove_failed')),
        });

    return (
        <>
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFileSelected}
            />
            <AvatarCropDialog
                file={cropFile}
                userName={name}
                isUploading={upload.isPending}
                onCancel={() => setCropFile(null)}
                onConfirm={onCropped}
            />
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button
                        type="button"
                        className="group relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={t('avatar_change')}
                        disabled={isBusy}
                    >
                        <Avatar className="h-12 w-12">
                            <AvatarImage
                                src={getUserProfileImageUrl(user.Id!, user.PrimaryImageTag)}
                            />
                            <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-data-[state=open]:opacity-100">
                            {isBusy ? <Spinner /> : <Camera className="h-4 w-4" />}
                        </span>
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                    <DropdownMenuItem onSelect={() => inputRef.current?.click()}>
                        <ImageUp className="text-muted-foreground" />
                        {t('avatar_upload')}
                    </DropdownMenuItem>
                    {user.PrimaryImageTag && (
                        <DropdownMenuItem variant="destructive" onSelect={onRemove}>
                            <Trash2 />
                            {t('avatar_remove')}
                        </DropdownMenuItem>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        </>
    );
};
