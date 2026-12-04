import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import type { UserDto } from '@jellyfin/sdk/lib/generated-client/models';
import {
    formatRelativeTime,
    getUserProfileImageUrl,
    useCreateUser,
    useUsers,
} from '@pelagica/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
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
import { Spinner } from '@/components/ui/spinner';
import { ActivityRowsSkeleton } from './components/ActivityEntryRow';

const AddUserButton = () => {
    const { t } = useTranslation('admin');
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const { mutate, isPending } = useCreateUser();

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!name.trim()) return;
        mutate(
            { name: name.trim(), password },
            {
                onSuccess: (user) => {
                    setOpen(false);
                    toast.success(t('user_created'));
                    if (user.Id) navigate(`/admin/users/${user.Id}`);
                },
                onError: () => toast.error(t('user_create_failed')),
            }
        );
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (!next) {
                    setName('');
                    setPassword('');
                }
            }}
        >
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="rounded-full">
                    <UserPlus />
                    {t('user_add')}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <form onSubmit={onSubmit} className="flex flex-col gap-4">
                    <DialogHeader>
                        <DialogTitle>{t('user_add')}</DialogTitle>
                        <DialogDescription>{t('user_add_description')}</DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="new-user-name">{t('user_name')}</Label>
                        <Input
                            id="new-user-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoComplete="off"
                            autoFocus
                            required
                        />
                    </div>
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="new-user-password">{t('user_password_optional')}</Label>
                        <Input
                            id="new-user-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="new-password"
                        />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={isPending}>
                                {t('cancel')}
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={isPending || !name.trim()}>
                            {isPending && <Spinner />}
                            {t('user_create')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

const UserRow = ({ user }: { user: UserDto }) => {
    const { t, i18n } = useTranslation('admin');
    const policy = user.Policy;

    return (
        <li className="group py-1 first:pt-0 last:pb-0">
            <Link
                to={`/admin/users/${user.Id}`}
                className="flex items-center gap-3 p-2 -mx-2 group-first:-mt-2 group-last:-mb-2 rounded-xl hover:bg-accent/50 transition-colors"
            >
                <Avatar className="h-9 w-9">
                    <AvatarImage src={getUserProfileImageUrl(user.Id!, user.PrimaryImageTag)} />
                    <AvatarFallback className="text-xs">
                        {user.Name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                </Avatar>
                <div className="flex flex-col min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <span className="text-sm font-medium truncate">{user.Name}</span>
                        {policy?.IsAdministrator && (
                            <Badge variant="secondary">{t('user_badge_admin')}</Badge>
                        )}
                        {policy?.IsDisabled && (
                            <Badge variant="destructive">{t('user_badge_disabled')}</Badge>
                        )}
                        {policy?.IsHidden && (
                            <Badge variant="outline">{t('user_badge_hidden')}</Badge>
                        )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                        {user.LastActivityDate
                            ? t('user_last_active', {
                                  time: formatRelativeTime(user.LastActivityDate, i18n.language),
                              })
                            : t('user_never_active')}
                    </span>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
            </Link>
        </li>
    );
};

const AdminUsersPage = () => {
    const { t } = useTranslation('admin');
    const { data: users, isLoading, isError } = useUsers();

    const sorted = useMemo(
        () => [...(users ?? [])].sort((a, b) => (a.Name ?? '').localeCompare(b.Name ?? '')),
        [users]
    );

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <h1 className="text-2xl font-semibold">{t('users')}</h1>
                <AddUserButton />
            </div>

            <section className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-4">
                {isLoading && <ActivityRowsSkeleton rows={5} />}
                {isError && <p className="text-sm text-muted-foreground">{t('users_error')}</p>}
                {sorted.length > 0 && (
                    <ul className="flex flex-col divide-y divide-border">
                        {sorted.map((user) => (
                            <UserRow key={user.Id} user={user} />
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
};

export default AdminUsersPage;
