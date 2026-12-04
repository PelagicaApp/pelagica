import { useId, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2, X } from 'lucide-react';
import type {
    AccessSchedule,
    DynamicDayOfWeek,
    ParentalRating,
    UnratedItem,
    UserDto,
} from '@jellyfin/sdk/lib/generated-client/models';
import { useParentalRatings } from '@pelagica/core';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useUpdatePolicyField } from './useUpdatePolicyField';

const sectionClass =
    'rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-3';

const NO_LIMIT = 'none';

interface RatingOption {
    key: string;
    score: number;
    subScore: number | null;
    label: string;
}

const ratingKey = (score: number, subScore: number | null | undefined) =>
    `${score}:${subScore ?? ''}`;

const groupRatings = (ratings: ParentalRating[]): RatingOption[] => {
    const groups = new Map<string, RatingOption & { names: string[] }>();
    for (const rating of ratings) {
        const score = rating.RatingScore?.score ?? rating.Value;
        if (score === null || score === undefined || !rating.Name) continue;
        const subScore = rating.RatingScore?.subScore ?? null;
        const key = ratingKey(score, subScore);
        const group = groups.get(key) ?? { key, score, subScore, label: '', names: [] };
        if (!group.names.includes(rating.Name)) group.names.push(rating.Name);
        groups.set(key, group);
    }
    return [...groups.values()]
        .sort((a, b) => a.score - b.score || (a.subScore ?? -1) - (b.subScore ?? -1))
        .map(({ names, ...option }) => ({
            ...option,
            label: names.length > 5 ? `${names.slice(0, 5).join(', ')}, …` : names.join(', '),
        }));
};

const MaxRatingSection = ({ user }: { user: UserDto }) => {
    const { t } = useTranslation('admin');
    const updatePolicy = useUpdatePolicyField(user);
    const { data: ratings } = useParentalRatings();
    const options = useMemo(() => groupRatings(ratings ?? []), [ratings]);

    const maxScore = user.Policy?.MaxParentalRating;
    const current =
        maxScore === null || maxScore === undefined
            ? NO_LIMIT
            : (options.find((o) => o.key === ratingKey(maxScore, user.Policy?.MaxParentalSubRating))
                  ?.key ??
              options.find((o) => o.score === maxScore)?.key ??
              NO_LIMIT);

    const onChange = (key: string) => {
        if (key === NO_LIMIT) {
            updatePolicy({ MaxParentalRating: null, MaxParentalSubRating: null });
            return;
        }
        const option = options.find((o) => o.key === key);
        if (option)
            updatePolicy({
                MaxParentalRating: option.score,
                MaxParentalSubRating: option.subScore,
            });
    };

    return (
        <section className={sectionClass}>
            <div className="flex flex-col gap-0.5">
                <h2 className="font-semibold">{t('parental_max_rating')}</h2>
                <p className="text-sm text-muted-foreground">
                    {t('parental_max_rating_description')}
                </p>
            </div>
            <Select value={current} onValueChange={onChange}>
                <SelectTrigger className="w-full max-w-md">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                    <SelectItem value={NO_LIMIT}>{t('parental_no_limit')}</SelectItem>
                    {options.map((option) => (
                        <SelectItem key={option.key} value={option.key}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </section>
    );
};

const UNRATED_ITEMS: [UnratedItem, string][] = [
    ['Movie', 'unrated_movies'],
    ['Series', 'unrated_series'],
    ['Trailer', 'unrated_trailers'],
    ['Music', 'unrated_music'],
    ['Book', 'unrated_books'],
    ['LiveTvChannel', 'unrated_live_tv_channels'],
    ['LiveTvProgram', 'unrated_live_tv_programs'],
    ['ChannelContent', 'unrated_channel_content'],
    ['Other', 'unrated_misc'],
];

const UnratedCheckbox = ({
    label,
    checked,
    onCheckedChange,
}: {
    label: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
}) => {
    const id = useId();
    return (
        <div className="flex items-center gap-3">
            <Checkbox
                id={id}
                checked={checked}
                onCheckedChange={(value) => onCheckedChange(value === true)}
            />
            <Label htmlFor={id} className="text-sm font-normal">
                {label}
            </Label>
        </div>
    );
};

const UnratedSection = ({ user }: { user: UserDto }) => {
    const { t } = useTranslation('admin');
    const updatePolicy = useUpdatePolicyField(user);
    const blocked = new Set(user.Policy?.BlockUnratedItems ?? []);

    const toggle = (item: UnratedItem, checked: boolean) => {
        const next = new Set(blocked);
        if (checked) next.add(item);
        else next.delete(item);
        updatePolicy({ BlockUnratedItems: [...next] });
    };

    return (
        <section className={sectionClass}>
            <div className="flex flex-col gap-0.5">
                <h2 className="font-semibold">{t('parental_block_unrated')}</h2>
                <p className="text-sm text-muted-foreground">
                    {t('parental_block_unrated_description')}
                </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {UNRATED_ITEMS.map(([item, labelKey]) => (
                    <UnratedCheckbox
                        key={item}
                        label={t(labelKey)}
                        checked={blocked.has(item)}
                        onCheckedChange={(checked) => toggle(item, checked)}
                    />
                ))}
            </div>
        </section>
    );
};

/* ---------- Tags ---------- */

const TagEditor = ({
    title,
    description,
    tags,
    onChange,
}: {
    title: string;
    description: string;
    tags: string[];
    onChange: (tags: string[]) => void;
}) => {
    const { t } = useTranslation('admin');
    const inputId = useId();
    const [value, setValue] = useState('');

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        const tag = value.trim();
        if (!tag) return;
        if (!tags.some((existing) => existing.toLowerCase() === tag.toLowerCase()))
            onChange([...tags, tag]);
        setValue('');
    };

    return (
        <section className={sectionClass}>
            <div className="flex flex-col gap-0.5">
                <h2 className="font-semibold">{title}</h2>
                <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="gap-1 pr-1">
                            {tag}
                            <button
                                type="button"
                                onClick={() => onChange(tags.filter((t) => t !== tag))}
                                className="rounded-full p-0.5 hover:bg-background/60"
                                aria-label={t('parental_remove_tag', { tag })}
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </Badge>
                    ))}
                </div>
            )}
            <form onSubmit={onSubmit} className="flex gap-2 max-w-md">
                <Label htmlFor={inputId} className="sr-only">
                    {title}
                </Label>
                <Input
                    id={inputId}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder={t('parental_tag_placeholder')}
                    autoComplete="off"
                />
                <Button type="submit" variant="outline" disabled={!value.trim()}>
                    <Plus />
                    {t('parental_add_tag')}
                </Button>
            </form>
        </section>
    );
};

const DAYS: [DynamicDayOfWeek, string][] = [
    ['Everyday', 'day_everyday'],
    ['Weekday', 'day_weekday'],
    ['Weekend', 'day_weekend'],
    ['Monday', 'day_monday'],
    ['Tuesday', 'day_tuesday'],
    ['Wednesday', 'day_wednesday'],
    ['Thursday', 'day_thursday'],
    ['Friday', 'day_friday'],
    ['Saturday', 'day_saturday'],
    ['Sunday', 'day_sunday'],
];

const HOURS = Array.from({ length: 49 }, (_, i) => i / 2);

const formatHour = (hour: number, locale: string) => {
    const date = new Date(2000, 0, 1, Math.floor(hour), (hour % 1) * 60);
    return date.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
};

const HourSelect = ({
    value,
    hours,
    onChange,
    label,
}: {
    value: number;
    hours: number[];
    onChange: (hour: number) => void;
    label: string;
}) => {
    const { i18n } = useTranslation('admin');
    return (
        <Select value={String(value)} onValueChange={(v) => onChange(Number(v))}>
            <SelectTrigger className="w-32" aria-label={label}>
                <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
                {hours.map((hour) => (
                    <SelectItem key={hour} value={String(hour)}>
                        {formatHour(hour, i18n.language)}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
};

const SchedulesSection = ({ user }: { user: UserDto }) => {
    const { t } = useTranslation('admin');
    const updatePolicy = useUpdatePolicyField(user);
    const schedules = user.Policy?.AccessSchedules ?? [];

    const save = (next: AccessSchedule[]) => updatePolicy({ AccessSchedules: next });

    const update = (index: number, changes: Partial<AccessSchedule>) =>
        save(
            schedules.map((schedule, i) => {
                if (i !== index) return schedule;
                const merged = { ...schedule, ...changes };
                if ((merged.EndHour ?? 24) <= (merged.StartHour ?? 0))
                    merged.EndHour = Math.min(24, (merged.StartHour ?? 0) + 0.5);
                return merged;
            })
        );

    const add = () =>
        save([...schedules, { DayOfWeek: 'Everyday', StartHour: 8, EndHour: 20, UserId: user.Id }]);

    return (
        <section className={sectionClass}>
            <div className="flex flex-col gap-0.5">
                <h2 className="font-semibold">{t('parental_schedules')}</h2>
                <p className="text-sm text-muted-foreground">
                    {schedules.length === 0
                        ? t('parental_schedules_none')
                        : t('parental_schedules_description')}
                </p>
            </div>

            {schedules.length > 0 && (
                <ul className="flex flex-col gap-2">
                    {schedules.map((schedule, index) => {
                        const start = schedule.StartHour ?? 0;
                        return (
                            <li
                                key={schedule.Id ?? `new-${index}`}
                                className="flex flex-wrap items-center gap-2"
                            >
                                <Select
                                    value={schedule.DayOfWeek ?? 'Everyday'}
                                    onValueChange={(day) =>
                                        update(index, { DayOfWeek: day as DynamicDayOfWeek })
                                    }
                                >
                                    <SelectTrigger
                                        className="w-40"
                                        aria-label={t('parental_schedule_day')}
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DAYS.map(([day, labelKey]) => (
                                            <SelectItem key={day} value={day}>
                                                {t(labelKey)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <HourSelect
                                    label={t('parental_schedule_from')}
                                    value={start}
                                    hours={HOURS.slice(0, -1)}
                                    onChange={(hour) => update(index, { StartHour: hour })}
                                />
                                <span className="text-sm text-muted-foreground">–</span>
                                <HourSelect
                                    label={t('parental_schedule_until')}
                                    value={schedule.EndHour ?? 24}
                                    hours={HOURS.filter((hour) => hour > start)}
                                    onChange={(hour) => update(index, { EndHour: hour })}
                                />
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    className="rounded-full text-muted-foreground hover:text-destructive"
                                    onClick={() => save(schedules.filter((_, i) => i !== index))}
                                    aria-label={t('parental_schedule_remove')}
                                >
                                    <Trash2 />
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            )}

            <Button variant="outline" size="sm" className="self-start rounded-full" onClick={add}>
                <Plus />
                {t('parental_schedule_add')}
            </Button>
        </section>
    );
};

export const UserParentalTab = ({ user }: { user: UserDto }) => {
    const { t } = useTranslation('admin');
    const updatePolicy = useUpdatePolicyField(user);

    return (
        <div className="flex flex-col gap-4">
            <MaxRatingSection user={user} />
            <UnratedSection user={user} />
            <TagEditor
                title={t('parental_allowed_tags')}
                description={t('parental_allowed_tags_description')}
                tags={user.Policy?.AllowedTags ?? []}
                onChange={(tags) => updatePolicy({ AllowedTags: tags })}
            />
            <TagEditor
                title={t('parental_blocked_tags')}
                description={t('parental_blocked_tags_description')}
                tags={user.Policy?.BlockedTags ?? []}
                onChange={(tags) => updatePolicy({ BlockedTags: tags })}
            />
            <SchedulesSection user={user} />
        </div>
    );
};
