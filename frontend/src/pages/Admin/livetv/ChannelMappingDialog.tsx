import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronsUpDown, Search, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import type {
    ListingsProviderInfo,
    NameIdPair,
    TunerChannelMapping,
} from '@jellyfin/sdk/lib/generated-client/models';
import { useChannelMappingOptions, useSetChannelMapping } from '@pelagica/core';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Command,
    CommandEmpty,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

const providerChannelLabel = (channel: NameIdPair) =>
    channel.Name && channel.Name !== channel.Id
        ? `${channel.Name} (${channel.Id})`
        : (channel.Id ?? '');

const ProviderChannelPicker = ({
    channels,
    value,
    disabled,
    onSelect,
}: {
    channels: NameIdPair[];
    value?: string | null;
    disabled?: boolean;
    onSelect: (providerChannelId: string) => void;
}) => {
    const { t } = useTranslation('admin');
    const [open, setOpen] = useState(false);
    const selected = channels.find((c) => c.Id === value);
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    role="combobox"
                    aria-expanded={open}
                    disabled={disabled}
                    className="w-full sm:w-64 justify-between font-normal"
                >
                    <span className={cn('truncate', !selected && 'text-muted-foreground')}>
                        {selected ? providerChannelLabel(selected) : t('livetv_mapping_choose')}
                    </span>
                    <ChevronsUpDown className="opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-0" align="end">
                <Command>
                    <CommandInput placeholder={t('livetv_mapping_search_provider')} />
                    <CommandList>
                        <CommandEmpty>{t('livetv_mapping_no_results')}</CommandEmpty>
                        {channels
                            .filter((c) => c.Id)
                            .map((channel) => (
                                <CommandItem
                                    key={channel.Id}
                                    value={`${channel.Name ?? ''} ${channel.Id}`}
                                    onSelect={() => {
                                        setOpen(false);
                                        onSelect(channel.Id!);
                                    }}
                                >
                                    <span className="truncate flex-1">
                                        {providerChannelLabel(channel)}
                                    </span>
                                    {channel.Id === value && <Check />}
                                </CommandItem>
                            ))}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
};

const MappingRow = ({
    providerId,
    channel,
    providerChannels,
    isManual,
}: {
    providerId: string;
    channel: TunerChannelMapping;
    providerChannels: NameIdPair[];
    isManual: boolean;
}) => {
    const { t } = useTranslation('admin');
    const { mutate, isPending } = useSetChannelMapping();
    const tunerChannelId = channel.Id!;

    const setMapping = (providerChannelId: string) =>
        mutate(
            { providerId, tunerChannelId, providerChannelId },
            { onError: () => toast.error(t('livetv_mapping_failed')) }
        );

    return (
        <li className="flex flex-col sm:flex-row sm:items-center gap-2 py-2.5 first:pt-0 last:pb-0">
            <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="text-sm truncate">{channel.Name}</span>
                {isManual ? (
                    <Badge variant="secondary">{t('livetv_mapping_manual')}</Badge>
                ) : channel.ProviderChannelId ? (
                    <Badge variant="outline">{t('livetv_mapping_auto')}</Badge>
                ) : (
                    <Badge variant="outline" className="text-muted-foreground">
                        {t('livetv_mapping_none')}
                    </Badge>
                )}
            </div>
            <div className="flex items-center gap-1">
                <ProviderChannelPicker
                    channels={providerChannels}
                    value={channel.ProviderChannelId}
                    disabled={isPending}
                    onSelect={(providerChannelId) => {
                        // Re-sending an existing manual mapping would remove it.
                        if (isManual && providerChannelId === channel.ProviderChannelId) return;
                        setMapping(providerChannelId);
                    }}
                />
                {isPending ? (
                    <span className="size-8 flex items-center justify-center">
                        <Spinner />
                    </span>
                ) : (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className={cn(
                            'rounded-full text-muted-foreground',
                            !isManual && 'invisible'
                        )}
                        aria-label={t('livetv_mapping_reset')}
                        title={t('livetv_mapping_reset')}
                        onClick={() => setMapping(tunerChannelId)}
                    >
                        <Undo2 />
                    </Button>
                )}
            </div>
        </li>
    );
};

const MappingList = ({ providerId }: { providerId: string }) => {
    const { t } = useTranslation('admin');
    const [query, setQuery] = useState('');
    const { data, isLoading, isError } = useChannelMappingOptions(providerId);

    const manualIds = useMemo(
        () => new Set((data?.Mappings ?? []).map((m) => m.Name?.toLowerCase())),
        [data?.Mappings]
    );
    const channels = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return (data?.TunerChannels ?? []).filter(
            (c) => c.Id && (!needle || c.Name?.toLowerCase().includes(needle))
        );
    }, [data?.TunerChannels, query]);

    if (isError) {
        return <p className="text-sm text-muted-foreground">{t('livetv_mapping_error')}</p>;
    }
    if (isLoading || !data) {
        return (
            <div className="flex flex-col gap-3">
                {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-8 w-full rounded-lg" />
                ))}
            </div>
        );
    }
    if (data.TunerChannels.length === 0) {
        return <p className="text-sm text-muted-foreground">{t('livetv_mapping_no_channels')}</p>;
    }

    return (
        <div className="flex flex-col gap-3 min-h-0">
            <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('livetv_mapping_search_tuner')}
                    className="pl-8"
                    aria-label={t('livetv_mapping_search_tuner')}
                />
            </div>
            {channels.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('livetv_mapping_no_results')}</p>
            ) : (
                <ul className="flex flex-col divide-y divide-border overflow-y-auto pr-1">
                    {channels.map((channel) => (
                        <MappingRow
                            key={channel.Id}
                            providerId={providerId}
                            channel={channel}
                            providerChannels={data.ProviderChannels}
                            isManual={manualIds.has(channel.Id!.toLowerCase())}
                        />
                    ))}
                </ul>
            )}
        </div>
    );
};

export const ChannelMappingDialog = ({
    provider,
    providerName,
    onOpenChange,
}: {
    provider: ListingsProviderInfo | null;
    providerName: string;
    onOpenChange: (open: boolean) => void;
}) => {
    const { t } = useTranslation('admin');
    return (
        <Dialog open={!!provider} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>{t('livetv_mapping_title')}</DialogTitle>
                    <DialogDescription>
                        {t('livetv_mapping_description', { name: providerName })}
                    </DialogDescription>
                </DialogHeader>
                {provider?.Id && <MappingList providerId={provider.Id} />}
            </DialogContent>
        </Dialog>
    );
};
