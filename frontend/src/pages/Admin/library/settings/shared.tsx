import { useId, useState, type ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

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

/** Whole-number input that saves on blur or Enter. Invalid input reverts. */
export const NumberField = ({
    label,
    description,
    value,
    min = 0,
    onCommit,
}: {
    label: string;
    description?: string;
    value: number;
    min?: number;
    onCommit: (value: number) => void;
}) => (
    <TextField
        label={label}
        description={description}
        value={String(value)}
        onCommit={(raw) => {
            const parsed = Number(raw.trim());
            if (raw.trim() !== '' && Number.isInteger(parsed) && parsed >= min) onCommit(parsed);
        }}
    />
);
