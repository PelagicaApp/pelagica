import { useTranslation } from 'react-i18next';
import { ArrowDown01, ArrowDownAZ, SearchIcon, XIcon } from 'lucide-react';
import { InputGroup, InputGroupAddon, InputGroupInput } from '../../components/ui/input-group';
import { ButtonGroup } from '../../components/ui/button-group';
import { Button } from '../../components/ui/button';
import type { ChannelSortMode } from './liveTvUtils';

interface LiveTvChannelSearchBarProps {
    searchTerm: string;
    onSearchTermChange: (value: string) => void;
    sortMode: ChannelSortMode;
    onSortModeChange: (value: ChannelSortMode) => void;
    className?: string;
}

const LiveTvChannelSearchBar = ({
    searchTerm,
    onSearchTermChange,
    sortMode,
    onSortModeChange,
    className,
}: LiveTvChannelSearchBarProps) => {
    const { t } = useTranslation('live');
    const nextSort: ChannelSortMode = sortMode === 'number' ? 'name' : 'number';

    return (
        <ButtonGroup className={className}>
            <InputGroup className="grow">
                <InputGroupAddon>
                    <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                    placeholder={t('search_placeholder')}
                    value={searchTerm}
                    onChange={(e) => onSearchTermChange(e.target.value)}
                />
                <InputGroupAddon hidden={!searchTerm} align="inline-end">
                    <Button variant="ghost" size="icon-sm" onClick={() => onSearchTermChange('')}>
                        <XIcon />
                    </Button>
                </InputGroupAddon>
            </InputGroup>
            <Button
                variant="outline"
                size="icon"
                onClick={() => onSortModeChange(nextSort)}
                title={sortMode === 'number' ? t('sort_by_number') : t('sort_by_name')}
            >
                {sortMode === 'number' ? <ArrowDown01 /> : <ArrowDownAZ />}
            </Button>
        </ButtonGroup>
    );
};

export default LiveTvChannelSearchBar;
