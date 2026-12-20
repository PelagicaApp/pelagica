import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { FocusContext } from '@noriginmedia/norigin-spatial-navigation';
import { useSpecialFeatures } from '@pelagica/core';
import { useLayerFocusable as useFocusable } from '@/router/useLayerFocusable';
import { buildPlayerUrl } from '@/lib/playerUrl';
import ItemCard from './ItemCard';

const ExtrasRow = memo(function ExtrasRow({ itemId }: { itemId: string | undefined }) {
    const { t } = useTranslation('item');
    const { data: extras } = useSpecialFeatures(itemId);
    const playable = (extras ?? []).filter((extra) => extra.Id);

    const { ref, focusKey } = useFocusable<object, HTMLDivElement>({
        focusable: playable.length > 0,
        saveLastFocusedChild: true,
    });

    if (playable.length === 0) return null;

    return (
        <div className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">{t('extras')}</h2>

            <FocusContext.Provider value={focusKey}>
                <div className="scrollbar-hide flex gap-4 overflow-x-auto p-3" ref={ref}>
                    {playable.map((extra) => (
                        <ItemCard
                            key={extra.Id}
                            item={extra}
                            landscape
                            to={buildPlayerUrl(extra.Id!)}
                            detail={
                                extra.ExtraType ? (
                                    <p className="text-xs text-muted-foreground">
                                        {t(`extra_type_${extra.ExtraType}`)}
                                    </p>
                                ) : undefined
                            }
                        />
                    ))}
                </div>
            </FocusContext.Provider>
        </div>
    );
});

export default ExtrasRow;
