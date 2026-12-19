import { useCallback, useEffect } from 'react';
import { useFocusable } from '@noriginmedia/norigin-spatial-navigation';
import type {
    UseFocusableConfig,
    UseFocusableResult,
} from '@noriginmedia/norigin-spatial-navigation';
import { useLayerActive } from './hooks';

export interface LayerFocusableConfig<P> extends UseFocusableConfig<P> {
    focusOnHover?: boolean;
}

/**
 * Wraps norigin's useFocusable so elements in an inactive layer (not the top one, or covered by
 * a blocking overlay) stop participating in spatial navigation and can't grab focus.
 */
export function useLayerFocusable<P, E extends HTMLElement = HTMLElement>(
    config?: LayerFocusableConfig<P>
): UseFocusableResult<E> {
    const isLayerActive = useLayerActive();
    const focusable = (config?.focusable ?? true) && isLayerActive;
    const focusOnHover = config?.focusOnHover ?? false;

    const forceFocus = config?.forceFocus ?? true;

    const result = useFocusable<P, E>({ ...config, focusable, forceFocus });
    const { ref, focusSelf: rawFocusSelf } = result;

    const focusSelf = useCallback(
        (focusDetails?: Parameters<UseFocusableResult<E>['focusSelf']>[0]) => {
            if (isLayerActive) rawFocusSelf(focusDetails);
        },
        [isLayerActive, rawFocusSelf]
    );

    useEffect(() => {
        const element = ref.current;
        if (!element || !focusable || !focusOnHover) return;

        const handleMouseEnter = () => focusSelf();

        element.addEventListener('mouseenter', handleMouseEnter);
        return () => element.removeEventListener('mouseenter', handleMouseEnter);
    }, [ref, focusable, focusOnHover, focusSelf]);

    return { ...result, focusSelf };
}
