import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import type { ProviderState } from './providers';

const ProviderRow = ({
    provider,
    index,
    count,
    orderable,
    onToggle,
    onMove,
}: {
    provider: ProviderState;
    index: number;
    count: number;
    orderable: boolean;
    onToggle: (enabled: boolean) => void;
    onMove: (direction: -1 | 1) => void;
}) => {
    const { t } = useTranslation('admin');
    const id = useId();

    return (
        <li className="flex items-center gap-3 py-1.5 pl-3 pr-1 min-h-11">
            <Checkbox
                id={id}
                checked={provider.enabled}
                onCheckedChange={(value) => onToggle(value === true)}
            />
            <Label htmlFor={id} className="text-sm font-normal flex-1 min-w-0 truncate">
                {provider.name}
            </Label>
            {orderable && (
                <div className="flex shrink-0">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-full text-muted-foreground"
                        aria-label={t('library_provider_move_up', { name: provider.name })}
                        disabled={index === 0}
                        onClick={() => onMove(-1)}
                    >
                        <ChevronUp />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-full text-muted-foreground"
                        aria-label={t('library_provider_move_down', { name: provider.name })}
                        disabled={index === count - 1}
                        onClick={() => onMove(1)}
                    >
                        <ChevronDown />
                    </Button>
                </div>
            )}
        </li>
    );
};

/** Checklist of providers that can be enabled and, if `orderable`, ranked by priority. */
export const ProviderList = ({
    title,
    description,
    providers,
    onChange,
    orderable = true,
    action,
}: {
    title: string;
    description?: string;
    providers: ProviderState[];
    onChange: (providers: ProviderState[]) => void;
    orderable?: boolean;
    action?: React.ReactNode;
}) => {
    if (providers.length === 0) return null;

    const toggle = (index: number, enabled: boolean) =>
        onChange(providers.map((p, i) => (i === index ? { ...p, enabled } : p)));

    const move = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= providers.length) return;
        const next = [...providers];
        [next[index], next[target]] = [next[target], next[index]];
        onChange(next);
    };

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium">{title}</h3>
                {action}
            </div>
            <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
                {providers.map((provider, index) => (
                    <ProviderRow
                        key={provider.name}
                        provider={provider}
                        index={index}
                        count={providers.length}
                        orderable={orderable && providers.length > 1}
                        onToggle={(enabled) => toggle(index, enabled)}
                        onMove={(direction) => move(index, direction)}
                    />
                ))}
            </ul>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
    );
};
