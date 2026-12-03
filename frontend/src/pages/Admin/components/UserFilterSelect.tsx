import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { getUserProfileImageUrl, useUsers } from '@pelagica/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectSeparator,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

export interface UserFilterOption {
    value: string;
    label: string;
    icon: ComponentType<{ className?: string }>;
}

export const UserFilterSelect = ({
    value,
    onValueChange,
    options,
}: {
    value: string;
    onValueChange: (value: string) => void;
    options: UserFilterOption[];
}) => {
    const { t } = useTranslation('admin');
    const { data: users } = useUsers();

    return (
        <Select value={value} onValueChange={onValueChange}>
            <SelectTrigger className="w-56 rounded-full">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {options.map(({ value, label, icon: Icon }) => (
                    <SelectItem key={value} value={value}>
                        <Icon className="text-muted-foreground" />
                        {label}
                    </SelectItem>
                ))}
                {users && users.length > 0 && (
                    <>
                        <SelectSeparator />
                        <SelectGroup>
                            <SelectLabel>{t('users')}</SelectLabel>
                            {users.map((user) => (
                                <SelectItem key={user.Id} value={user.Id!}>
                                    <Avatar className="h-5 w-5">
                                        <AvatarImage
                                            src={getUserProfileImageUrl(
                                                user.Id!,
                                                user.PrimaryImageTag
                                            )}
                                        />
                                        <AvatarFallback className="text-[10px]">
                                            {user.Name?.charAt(0).toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                    {user.Name}
                                </SelectItem>
                            ))}
                        </SelectGroup>
                    </>
                )}
            </SelectContent>
        </Select>
    );
};
