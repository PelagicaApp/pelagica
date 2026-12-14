import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ActivityChain } from '../activityChains';
import { ActivityEntryRow } from './ActivityEntryRow';

export const ActivityChainRow = ({ chain }: { chain: ActivityChain }) => {
    const { t } = useTranslation('admin');
    const [expanded, setExpanded] = useState(false);
    const count = chain.collapsed.length;

    if (count === 0) return <ActivityEntryRow entry={chain.head} />;

    return (
        <ActivityEntryRow entry={chain.head}>
            <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                className="self-start mt-1 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
                <ChevronDown
                    className={cn('h-3.5 w-3.5 transition-transform', expanded && 'rotate-180')}
                />
                {expanded ? t('activity_hide_similar') : t('activity_similar_count', { count })}
            </button>
            {expanded && (
                <ul className="mt-3 flex flex-col gap-3 border-l border-border pl-3">
                    {chain.collapsed.map((entry) => (
                        <ActivityEntryRow key={entry.Id} entry={entry} />
                    ))}
                </ul>
            )}
        </ActivityEntryRow>
    );
};
