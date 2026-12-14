import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { UserDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useSetUserPassword } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

export const UserPasswordTab = ({ user }: { user: UserDto }) => {
    const { t } = useTranslation('admin');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const { mutate, isPending, variables } = useSetUserPassword();
    const mismatch = confirm !== '' && password !== confirm;

    const save = (newPassword: string) =>
        mutate(
            { userId: user.Id!, password: newPassword },
            {
                onSuccess: () => {
                    setPassword('');
                    setConfirm('');
                    toast.success(newPassword ? t('password_saved') : t('password_removed'));
                },
                onError: () => toast.error(t('password_save_failed')),
            }
        );

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!password || password !== confirm) return;
        save(password);
    };

    return (
        <section className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
                <h2 className="font-semibold">{t('user_section_password')}</h2>
                <p className="text-sm text-muted-foreground">
                    {user.HasConfiguredPassword ? t('password_is_set') : t('password_not_set')}
                </p>
            </div>

            <form onSubmit={onSubmit} className="flex flex-col gap-4 max-w-sm">
                {/* Lets password managers tie the new password to the right account. */}
                <input type="hidden" autoComplete="username" value={user.Name ?? ''} readOnly />
                <div className="flex flex-col gap-2">
                    <Label htmlFor="new-password">{t('password_new')}</Label>
                    <Input
                        id="new-password"
                        type="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="confirm-password">{t('password_confirm')}</Label>
                    <Input
                        id="confirm-password"
                        type="password"
                        autoComplete="new-password"
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        aria-invalid={mismatch}
                    />
                    {mismatch && (
                        <span className="text-xs text-destructive">{t('password_mismatch')}</span>
                    )}
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={isPending || !password || password !== confirm}>
                        {isPending && variables?.password && <Spinner />}
                        {t('password_save')}
                    </Button>
                    {user.HasConfiguredPassword && (
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => save('')}
                        >
                            {isPending && !variables?.password && <Spinner />}
                            {t('password_remove')}
                        </Button>
                    )}
                </div>
            </form>
        </section>
    );
};
