import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { FolderBrowserDialog } from '../FolderBrowserDialog';

export const SettingsSection = ({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) => (
    <section className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-4">
        <div className="flex flex-col gap-0.5">
            <h2 className="font-semibold">{title}</h2>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {children}
    </section>
);

/** A group of switches separated by dividers. */
export const SwitchGroup = ({ children }: { children: ReactNode }) => (
    <div className="flex flex-col divide-y divide-border">{children}</div>
);

export const SelectField = ({
    label,
    description,
    value,
    onValueChange,
    options,
}: {
    label: string;
    description?: string;
    value: string;
    onValueChange: (value: string) => void;
    options: { value: string; label: string }[];
}) => {
    const id = useId();
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{label}</Label>
            <Select value={value} onValueChange={onValueChange}>
                <SelectTrigger id={id} className="w-full sm:max-w-sm">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                    {options.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                            {o.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
    );
};

/** Text input that saves when it loses focus or Enter is pressed. */
export const TextField = ({
    label,
    description,
    value,
    onCommit,
}: {
    label: string;
    description?: string;
    value: string;
    onCommit: (value: string) => void;
}) => {
    const id = useId();
    const [draft, setDraft] = useState<string | null>(null);
    const commit = () => {
        if (draft !== null && draft !== value) onCommit(draft);
        setDraft(null);
    };
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{label}</Label>
            <Input
                id={id}
                value={draft ?? value}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className="sm:max-w-sm"
            />
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
    );
};

/**
 * Number input that saves on blur or Enter. Input that isn't a number, isn't
 * whole (unless `decimal`), or falls outside `min`/`max` reverts.
 */
export const NumberField = ({
    label,
    description,
    value,
    min = 0,
    max,
    decimal = false,
    onCommit,
}: {
    label: string;
    description?: string;
    value: number;
    min?: number;
    max?: number;
    decimal?: boolean;
    onCommit: (value: number) => void;
}) => (
    <TextField
        label={label}
        description={description}
        value={String(value)}
        onCommit={(raw) => {
            const trimmed = raw.trim().replace(',', '.');
            const parsed = Number(trimmed);
            if (
                trimmed !== '' &&
                Number.isFinite(parsed) &&
                (decimal || Number.isInteger(parsed)) &&
                parsed >= min &&
                (max === undefined || parsed <= max)
            ) {
                onCommit(parsed);
            }
        }}
    />
);

/** Server path input with a folder browser. Saves on blur, Enter, or picking a folder. */
export const PathField = ({
    label,
    description,
    value,
    onCommit,
}: {
    label: string;
    description?: string;
    value: string;
    onCommit: (value: string) => void;
}) => {
    const { t } = useTranslation('admin');
    const id = useId();
    const [draft, setDraft] = useState<string | null>(null);
    const [browsing, setBrowsing] = useState(false);
    const commit = (next: string) => {
        if (next.trim() !== value) onCommit(next.trim());
        setDraft(null);
    };
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{label}</Label>
            <div className="flex gap-2 sm:max-w-xl">
                <Input
                    id={id}
                    value={draft ?? value}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={() => draft !== null && commit(draft)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    className="font-mono text-xs"
                    autoComplete="off"
                />
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={t('library_folder_browse')}
                    onClick={() => setBrowsing(true)}
                >
                    <FolderOpen />
                </Button>
            </div>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
            <FolderBrowserDialog open={browsing} onOpenChange={setBrowsing} onSelect={commit} />
        </div>
    );
};

/** Multi-line text input that saves when it loses focus. */
export const TextAreaField = ({
    label,
    description,
    value,
    monospace = false,
    onCommit,
}: {
    label: string;
    description?: string;
    value: string;
    monospace?: boolean;
    onCommit: (value: string) => void;
}) => {
    const id = useId();
    const [draft, setDraft] = useState<string | null>(null);
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{label}</Label>
            <Textarea
                id={id}
                value={draft ?? value}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => {
                    if (draft !== null && draft !== value) onCommit(draft);
                    setDraft(null);
                }}
                className={monospace ? 'font-mono text-xs max-h-96' : 'max-h-64'}
                spellCheck={!monospace}
            />
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
    );
};
