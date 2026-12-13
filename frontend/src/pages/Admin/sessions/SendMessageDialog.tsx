import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { SessionInfoDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useSendSessionMessage } from '@pelagica/core';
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
import { Textarea } from '@/components/ui/textarea';

export const SendMessageDialog = ({
    sessions,
    children,
}: {
    sessions: SessionInfoDto[];
    children: ReactNode;
}) => {
    const { t } = useTranslation('admin');
    const [open, setOpen] = useState(false);
    const [header, setHeader] = useState('');
    const [text, setText] = useState('');
    const { mutate, isPending } = useSendSessionMessage();

    const single = sessions.length === 1 ? sessions[0] : null;

    const onOpenChange = (next: boolean) => {
        setOpen(next);
        if (!next) {
            setHeader('');
            setText('');
        }
    };

    const send = () =>
        mutate(
            {
                sessionIds: sessions.map((session) => session.Id!),
                message: { Header: header.trim() || undefined, Text: text.trim() },
            },
            {
                onSuccess: ({ sent, failed }) => {
                    onOpenChange(false);
                    if (failed > 0) toast.warning(t('session_message_partial', { sent, failed }));
                    else toast.success(t('session_message_sent', { count: sent }));
                },
                onError: () => toast.error(t('session_message_failed')),
            }
        );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <form
                    className="flex flex-col gap-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (text.trim()) send();
                    }}
                >
                    <DialogHeader>
                        <DialogTitle>{t('session_message_title')}</DialogTitle>
                        <DialogDescription>
                            {single
                                ? t('session_message_description', {
                                      user: single.UserName,
                                      device: single.DeviceName,
                                  })
                                : t('session_message_description_all', {
                                      count: sessions.length,
                                  })}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="session-message-header">
                            {t('session_message_header')}
                        </Label>
                        <Input
                            id="session-message-header"
                            value={header}
                            onChange={(event) => setHeader(event.target.value)}
                            placeholder={t('session_message_header_placeholder')}
                        />
                    </div>
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="session-message-text">{t('session_message_text')}</Label>
                        <Textarea
                            id="session-message-text"
                            value={text}
                            onChange={(event) => setText(event.target.value)}
                            required
                            autoFocus
                        />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={isPending}>
                                {t('cancel')}
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={isPending || !text.trim()}>
                            {isPending && <Spinner />}
                            {t('session_message_send')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
