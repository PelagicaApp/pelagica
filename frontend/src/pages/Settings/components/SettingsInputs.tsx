import { useState, useEffect, useRef, useCallback, useId, type ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { PolicySwitch } from '../../Admin/user/PolicySwitch';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { MultiSelect, type Option } from '@/components/ui/multi-select';
import { cn } from '../../../lib/utils';

const DEBOUNCE_MS = 600;

const Field = ({
    id,
    label,
    description,
    children,
}: {
    id?: string;
    label: string;
    description?: string;
    children: ReactNode;
}) => (
    <div className="flex flex-col gap-2">
        <Label htmlFor={id}>{label}</Label>
        {children}
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </div>
);

export const StringInput = ({
    label,
    value,
    onChange,
    placeholder,
    description,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    description?: string;
}) => {
    const [localValue, setLocalValue] = useState(value);
    const [prevValue, setPrevValue] = useState(value);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const onChangeRef = useRef(onChange);

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    if (value !== prevValue) {
        setPrevValue(value);
        setLocalValue(value);
    }

    const handleChange = useCallback((newValue: string) => {
        setLocalValue(newValue);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            onChangeRef.current(newValue);
        }, DEBOUNCE_MS);
    }, []);

    const id = useId();
    return (
        <Field id={id} label={label} description={description}>
            <Input
                id={id}
                value={localValue}
                onChange={(e) => handleChange(e.target.value)}
                placeholder={placeholder}
                className="sm:max-w-sm"
            />
        </Field>
    );
};

export const DebouncedInput = ({
    value,
    onChange,
    placeholder,
}: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}) => {
    const [localValue, setLocalValue] = useState(value);
    const [prevValue, setPrevValue] = useState(value);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const onChangeRef = useRef(onChange);

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    if (value !== prevValue) {
        setPrevValue(value);
        setLocalValue(value);
    }

    const handleChange = useCallback((newValue: string) => {
        setLocalValue(newValue);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            onChangeRef.current(newValue);
        }, DEBOUNCE_MS);
    }, []);

    return (
        <Input
            value={localValue}
            onChange={(e) => handleChange(e.target.value)}
            placeholder={placeholder}
        />
    );
};

export const ImmediateStringInput = ({
    label,
    value,
    onChange,
    placeholder,
    description,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    description?: string;
}) => {
    const id = useId();
    return (
        <Field id={id} label={label} description={description}>
            <Input
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="sm:max-w-sm"
            />
        </Field>
    );
};

/** A switch row; group several in a `SwitchGroup` to get dividers between them. */
export const BooleanInput = ({
    label,
    description,
    checked,
    onChange,
}: {
    label: string;
    description?: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) => (
    <PolicySwitch
        label={label}
        description={description}
        checked={checked}
        onCheckedChange={onChange}
    />
);

export const SelectInput = ({
    label,
    options,
    value,
    onChange,
    placeholder,
    description,
}: {
    label: string;
    options: { value: string; label: string }[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    description?: string;
}) => {
    const id = useId();
    return (
        <Field id={id} label={label} description={description}>
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger id={id} className="w-full sm:max-w-sm">
                    <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    );
};

export const MultiSelectInput = ({
    label,
    options,
    selected,
    onChange,
    description,
    allowCustom,
}: {
    label: string;
    options: Option[];
    selected: string[];
    onChange: (selected: string[]) => void;
    description?: string;
    allowCustom?: boolean;
}) => (
    <Field label={label} description={description}>
        <MultiSelect
            options={options}
            selected={selected}
            onChange={onChange}
            allowCustom={allowCustom}
        />
    </Field>
);

export const RadioInput = ({
    label,
    options,
    value,
    onChange,
    description,
}: {
    label: string;
    options: { value: string; label: string; description?: string }[];
    value: string;
    onChange: (value: string) => void;
    description?: string;
}) => {
    const groupId = useId();

    return (
        <div className="flex flex-col gap-2">
            <Label id={`${groupId}-label`}>{label}</Label>
            <div
                role="radiogroup"
                aria-labelledby={`${groupId}-label`}
                className="flex flex-row flex-wrap gap-3"
            >
                {options.map((option) => {
                    const id = `${groupId}-${option.value}`;
                    const selected = option.value === value;

                    return (
                        <label
                            key={option.value}
                            htmlFor={id}
                            className={cn(
                                'flex min-w-35 flex-1 cursor-pointer flex-col gap-1 rounded-xl border p-3 text-sm transition-colors',
                                'hover:bg-accent/60 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
                                selected
                                    ? 'border-primary bg-accent text-foreground'
                                    : 'border-border bg-background/40'
                            )}
                        >
                            <input
                                id={id}
                                type="radio"
                                name={groupId}
                                value={option.value}
                                checked={selected}
                                onChange={() => onChange(option.value)}
                                className="sr-only"
                            />
                            <span className="font-medium">{option.label}</span>
                            {option.description && (
                                <span className="text-xs text-muted-foreground">
                                    {option.description}
                                </span>
                            )}
                        </label>
                    );
                })}
            </div>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
    );
};
