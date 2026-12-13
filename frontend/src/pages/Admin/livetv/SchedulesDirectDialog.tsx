import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Search } from 'lucide-react';
import { toast } from 'sonner';
import type {
    ListingsProviderInfo,
    TunerHostInfo,
} from '@jellyfin/sdk/lib/generated-client/models';
import {
    type LineupQuery,
    useListingLineups,
    useSaveListingProvider,
    useSchedulesDirectCountries,
} from '@pelagica/core';
import { Button } from '@/components/ui/button';
import {
    DialogClose,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { SelectField } from '../library/settings/shared';
import { FormField, TunerPicker } from './shared';

export const SchedulesDirectForm = ({
    initial,
    tuners,
    onDone,
}: {
    initial: ListingsProviderInfo;
    tuners: TunerHostInfo[];
    onDone: () => void;
}) => {
    const { t } = useTranslation('admin');
    const [draft, setDraft] = useState<ListingsProviderInfo>(initial);
    const [password, setPassword] = useState('');
    const [lineupQuery, setLineupQuery] = useState<LineupQuery | null>(
        initial.Id && initial.Country && initial.ZipCode
            ? { providerId: initial.Id, country: initial.Country, location: initial.ZipCode }
            : null
    );
    const signedIn = !!draft.Id;
    const login = useSaveListingProvider();
    const save = useSaveListingProvider();
    const { data: countries } = useSchedulesDirectCountries(signedIn);
    const {
        data: lineups,
        isFetching: findingLineups,
        isError: lineupsError,
    } = useListingLineups(lineupQuery);
    const set = (patch: Partial<ListingsProviderInfo>) => setDraft((d) => ({ ...d, ...patch }));

    const countryOptions = useMemo(() => {
        const options = Object.values(countries ?? {})
            .flat()
            .map((c) => ({ value: c.shortName, label: c.fullName }))
            .sort((a, b) => a.label.localeCompare(b.label));
        if (draft.Country && !options.some((o) => o.value === draft.Country)) {
            options.unshift({ value: draft.Country, label: draft.Country });
        }
        return options;
    }, [countries, draft.Country]);
    const postalExample = Object.values(countries ?? {})
        .flat()
        .find((c) => c.shortName === draft.Country)?.postalCodeExample;

    const lineupOptions = (lineups ?? [])
        .filter((l) => l.Id)
        .map((l) => ({ value: l.Id!, label: l.Name ?? l.Id! }));
    if (draft.ListingsId && !lineupOptions.some((o) => o.value === draft.ListingsId)) {
        lineupOptions.unshift({ value: draft.ListingsId, label: draft.ListingsId });
    }

    const signIn = () => {
        if (!draft.Username?.trim() || !password) return;
        login.mutate(
            {
                info: { ...draft, Username: draft.Username.trim() },
                password,
                validateLogin: true,
            },
            {
                onSuccess: (saved) => {
                    setDraft((d) => ({ ...d, ...saved }));
                    setPassword('');
                    toast.success(t('livetv_sd_signed_in'));
                },
                onError: () => toast.error(t('livetv_sd_sign_in_failed')),
            }
        );
    };

    const findLineups = () => {
        if (!draft.Id || !draft.Country || !draft.ZipCode?.trim()) return;
        setLineupQuery({
            providerId: draft.Id,
            country: draft.Country,
            location: draft.ZipCode.trim(),
        });
    };

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!signedIn || !draft.ListingsId) return;
        save.mutate(
            { info: { ...draft, ZipCode: draft.ZipCode?.trim() }, validateListings: true },
            {
                onSuccess: () => {
                    toast.success(t('livetv_provider_saved'));
                    onDone();
                },
                onError: () => toast.error(t('livetv_provider_sd_save_failed')),
            }
        );
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <DialogHeader>
                <DialogTitle>
                    {t(initial.Id ? 'livetv_provider_edit_sd' : 'livetv_provider_add_sd')}
                </DialogTitle>
                <DialogDescription>{t('livetv_provider_sd_description')}</DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                    label={t('livetv_sd_username')}
                    value={draft.Username ?? ''}
                    onChange={(e) => set({ Username: e.target.value })}
                    autoFocus={!signedIn}
                />
                <FormField
                    label={t('livetv_sd_password')}
                    type="password"
                    autoComplete="new-password"
                    placeholder={signedIn ? '••••••••' : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            signIn();
                        }
                    }}
                />
            </div>
            <div className="flex items-center gap-3">
                <Button
                    type="button"
                    variant={signedIn ? 'outline' : 'default'}
                    size="sm"
                    disabled={login.isPending || !draft.Username?.trim() || !password}
                    onClick={signIn}
                >
                    {login.isPending && <Spinner />}
                    {t('livetv_sd_sign_in')}
                </Button>
                {signedIn && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <CheckCircle2 className="size-3.5 text-green-500" />
                        {t('livetv_sd_signed_in_as', { name: draft.Username })}
                    </span>
                )}
            </div>

            {signedIn && (
                <>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <SelectField
                            label={t('livetv_sd_country')}
                            value={draft.Country ?? ''}
                            options={countryOptions}
                            onValueChange={(Country) => set({ Country, ListingsId: null })}
                        />
                        <FormField
                            label={t('livetv_sd_postal_code')}
                            placeholder={postalExample}
                            value={draft.ZipCode ?? ''}
                            onChange={(e) => set({ ZipCode: e.target.value, ListingsId: null })}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    findLineups();
                                }
                            }}
                        />
                    </div>
                    <div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={findingLineups || !draft.Country || !draft.ZipCode?.trim()}
                            onClick={findLineups}
                        >
                            {findingLineups ? <Spinner /> : <Search />}
                            {t('livetv_sd_find_lineups')}
                        </Button>
                    </div>
                    {lineupsError && (
                        <p className="text-xs text-destructive">{t('livetv_sd_lineups_failed')}</p>
                    )}
                    {lineups && lineupOptions.length === 0 && (
                        <p className="text-xs text-muted-foreground">{t('livetv_sd_no_lineups')}</p>
                    )}
                    {lineupOptions.length > 0 && (
                        <SelectField
                            label={t('livetv_sd_lineup')}
                            description={t('livetv_sd_lineup_description')}
                            value={draft.ListingsId ?? ''}
                            options={lineupOptions}
                            onValueChange={(ListingsId) => set({ ListingsId })}
                        />
                    )}
                    <TunerPicker
                        tuners={tuners}
                        enableAll={!!draft.EnableAllTuners}
                        enabled={draft.EnabledTuners ?? []}
                        onChange={(EnableAllTuners, EnabledTuners) =>
                            set({ EnableAllTuners, EnabledTuners })
                        }
                    />
                </>
            )}

            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="outline" disabled={save.isPending}>
                        {t('cancel')}
                    </Button>
                </DialogClose>
                <Button type="submit" disabled={save.isPending || !signedIn || !draft.ListingsId}>
                    {save.isPending && <Spinner />}
                    {t('livetv_save')}
                </Button>
            </DialogFooter>
        </form>
    );
};
