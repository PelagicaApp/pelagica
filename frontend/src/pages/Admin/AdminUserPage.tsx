import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { UserDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useCurrentUser, useDeleteUser, useUser } from '@pelagica/core';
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
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UserProfileTab } from './user/UserProfileTab';
import { UserAccessTab } from './user/UserAccessTab';
import { UserPasswordTab } from './user/UserPasswordTab';
import { UserParentalTab } from './user/UserParentalTab';
import { UserAvatarEditor } from './user/UserAvatarEditor';

const DeleteUserButton = ({ user }: { user: UserDto }) => {
    const { t } = useTranslation('admin');
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const { mutate, isPending } = useDeleteUser();

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="rounded-full">
                    <Trash2 />
                    {t('user_delete')}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('user_delete_confirm_title')}</DialogTitle>
                    <DialogDescription>
                        {t('user_delete_confirm_description', { name: user.Name })}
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
                            mutate(user.Id!, {
                                onSuccess: () => {
                                    toast.success(t('user_deleted'));
                                    navigate('/admin/users', { replace: true });
                                },
                                onError: () => toast.error(t('user_delete_failed')),
                            })
                        }
                    >
                        {isPending && <Spinner />}
                        {t('user_delete')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const AdminUserPage = () => {
    const { t } = useTranslation('admin');
    const { userId } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const tab = searchParams.get('tab') ?? 'profile';
    const { data: user, isLoading, isError } = useUser(userId);
    const { data: currentUser } = useCurrentUser();
    const isSelf = !!user?.Id && user.Id === currentUser?.Id;

    return (
        <div className="flex flex-col gap-6">
            <Link
                to="/admin/users"
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground self-start"
            >
                <ChevronLeft className="h-4 w-4" />
                {t('users')}
            </Link>

            {isLoading && (
                <div className="flex items-center gap-3">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <Skeleton className="h-6 w-40" />
                </div>
            )}

            {isError && <p className="text-sm text-muted-foreground">{t('user_error')}</p>}

            {user && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                            <UserAvatarEditor user={user} />
                            <h1 className="text-2xl font-semibold truncate">{user.Name}</h1>
                        </div>
                        {/* Deleting yourself would end your session mid-edit. */}
                        {!isSelf && <DeleteUserButton user={user} />}
                    </div>

                    <Tabs
                        value={tab}
                        onValueChange={(value) =>
                            setSearchParams(value === 'profile' ? {} : { tab: value }, {
                                replace: true,
                            })
                        }
                        className="flex flex-col gap-4"
                    >
                        <TabsList>
                            <TabsTrigger value="profile">{t('user_tab_profile')}</TabsTrigger>
                            <TabsTrigger value="access">{t('user_tab_access')}</TabsTrigger>
                            <TabsTrigger value="parental">{t('user_tab_parental')}</TabsTrigger>
                            <TabsTrigger value="password">{t('user_tab_password')}</TabsTrigger>
                        </TabsList>
                        <TabsContent value="profile">
                            <UserProfileTab user={user} isSelf={isSelf} />
                        </TabsContent>
                        <TabsContent value="access">
                            <UserAccessTab user={user} />
                        </TabsContent>
                        <TabsContent value="parental">
                            <UserParentalTab user={user} />
                        </TabsContent>
                        <TabsContent value="password">
                            <UserPasswordTab user={user} />
                        </TabsContent>
                    </Tabs>
                </>
            )}
        </div>
    );
};

export default AdminUserPage;
