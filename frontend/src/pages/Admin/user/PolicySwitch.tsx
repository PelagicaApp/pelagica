import { useId } from 'react';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export const PolicySwitch = ({
    label,
    description,
    checked,
    disabled,
    onCheckedChange,
}: {
    label: string;
    description?: string;
    checked: boolean;
    disabled?: boolean;
    onCheckedChange: (checked: boolean) => void;
}) => {
    const id = useId();
    return (
        <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
            <div className="flex flex-col gap-0.5 min-w-0">
                <Label htmlFor={id} className="text-sm font-medium">
                    {label}
                </Label>
                {description && (
                    <span className="text-xs text-muted-foreground">{description}</span>
                )}
            </div>
            <Switch
                id={id}
                checked={checked}
                disabled={disabled}
                onCheckedChange={onCheckedChange}
            />
        </div>
    );
};
