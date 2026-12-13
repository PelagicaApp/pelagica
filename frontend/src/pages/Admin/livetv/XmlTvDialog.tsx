import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type {
    ListingsProviderInfo,
    TunerHostInfo,
} from '@jellyfin/sdk/lib/generated-client/models';
import { useSaveListingProvider } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import {
    DialogClose,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { FormField, TunerPicker } from './shared';

const CATEGORY_FIELDS = [
    ['NewsCategories', 'news'],
    ['SportsCategories', 'sports'],
    ['KidsCategories', 'kids'],
    ['MovieCategories', 'movie'],
] as const;

type CategoryField = (typeof CATEGORY_FIELDS)[number][0];

const joinCategories = (list?: string[] | null) => (list ?? []).join('|');
const splitCategories = (raw: string) =>
    raw
        .split('|')
        .map((x) => x.trim())
        .filter(Boolean);

export const XmlTvForm = ({
    initial,
    tuners,
    onDone,
}: {
    initial: ListingsProviderInfo;
    tuners: TunerHostInfo[];
    onDone: () => void;
}) => {
    const { t } = useTranslation('admin');
    const isNew = !initial.Id;
    const [draft, setDraft] = useState<ListingsProviderInfo>(initial);
    const [categories, setCategories] = useState<Record<CategoryField, string>>(
        () =>
            Object.fromEntries(
                CATEGORY_FIELDS.map(([field]) => [field, joinCategories(initial[field])])
            ) as Record<CategoryField, string>
    );
    const { mutate, isPending } = useSaveListingProvider();
    const set = (patch: Partial<ListingsProviderInfo>) => setDraft((d) => ({ ...d, ...patch }));

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!draft.Path?.trim()) return;
        const info: ListingsProviderInfo = {
            ...draft,
            Path: draft.Path.trim(),
            MoviePrefix: draft.MoviePrefix?.trim() || null,
            PreferredLanguage: draft.PreferredLanguage?.trim() || null,
            UserAgent: draft.UserAgent?.trim() || null,
        };
        for (const [field] of CATEGORY_FIELDS) info[field] = splitCategories(categories[field]);
        mutate(
            { info, validateListings: true },
            {
                onSuccess: () => {
                    toast.success(t('livetv_provider_saved'));
                    onDone();
                },
                onError: () => toast.error(t('livetv_provider_xmltv_save_failed')),
            }
        );
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <DialogHeader>
                <DialogTitle>
                    {t(isNew ? 'livetv_provider_add_xmltv' : 'livetv_provider_edit_xmltv')}
                </DialogTitle>
                <DialogDescription>{t('livetv_provider_xmltv_description')}</DialogDescription>
            </DialogHeader>
            <FormField
                label={t('livetv_xmltv_path')}
                description={t('livetv_xmltv_path_description')}
                value={draft.Path ?? ''}
                onChange={(e) => set({ Path: e.target.value })}
                className="font-mono text-xs"
                required
                autoFocus
            />
            <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                    label={t('livetv_xmltv_movie_prefix')}
                    description={t('livetv_xmltv_movie_prefix_description')}
                    value={draft.MoviePrefix ?? ''}
                    onChange={(e) => set({ MoviePrefix: e.target.value })}
                />
                <FormField
                    label={t('livetv_xmltv_language')}
                    description={t('livetv_xmltv_language_description')}
                    value={draft.PreferredLanguage ?? ''}
                    onChange={(e) => set({ PreferredLanguage: e.target.value })}
                />
            </div>
            <FormField
                label={t('livetv_tuner_user_agent')}
                description={t('livetv_xmltv_user_agent_description')}
                value={draft.UserAgent ?? ''}
                onChange={(e) => set({ UserAgent: e.target.value })}
            />
            <div className="flex flex-col gap-1">
                <span className="text-sm font-medium">{t('livetv_xmltv_categories')}</span>
                <p className="text-xs text-muted-foreground">
                    {t('livetv_xmltv_categories_description')}
                </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                {CATEGORY_FIELDS.map(([field, key]) => (
                    <FormField
                        key={field}
                        label={t(`livetv_xmltv_category_${key}`)}
                        value={categories[field]}
                        onChange={(e) => setCategories((c) => ({ ...c, [field]: e.target.value }))}
                    />
                ))}
            </div>
            <TunerPicker
                tuners={tuners}
                enableAll={!!draft.EnableAllTuners}
                enabled={draft.EnabledTuners ?? []}
                onChange={(EnableAllTuners, EnabledTuners) =>
                    set({ EnableAllTuners, EnabledTuners })
                }
            />
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="outline" disabled={isPending}>
                        {t('cancel')}
                    </Button>
                </DialogClose>
                <Button type="submit" disabled={isPending || !draft.Path?.trim()}>
                    {isPending && <Spinner />}
                    {t('livetv_save')}
                </Button>
            </DialogFooter>
        </form>
    );
};
