import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useReducer,
    useRef,
    useState,
} from 'react';
import type { Dispatch, ReactNode } from 'react';
import {
    getActiveProfileId,
    getProfiles,
    removeProfile,
    setAuthRedirectHandler,
} from '@pelagica/core';
import { queryClient } from '@/lib/query-client';
import { getProfileEntryRoute, getRouteAfterSignOut } from '@/lib/profileRouting';
import { getNavigationAdapter, onBackKey } from '@pelagica/tv-platform';
import { routes } from './routes';
import { matchRoute, parsePath } from './match';
import type { Layer, StackAction, StackState } from './types';

let layerIdCounter = 0;
const nextLayerId = () => `layer-${++layerIdCounter}`;

export function buildLayer(to: string): Layer {
    const { pathname, search } = parsePath(to);
    const matched = matchRoute(routes, pathname) ?? matchRoute(routes, '/')!;
    return { id: nextLayerId(), pathname, search, route: matched.route, params: matched.params };
}

function reducer(state: StackState, action: StackAction): StackState {
    switch (action.type) {
        case 'PUSH':
            return { layers: [...state.layers, action.layer] };
        case 'REPLACE':
            return { layers: [...state.layers.slice(0, -1), action.layer] };
        case 'POP':
            return state.layers.length > 1 ? { layers: state.layers.slice(0, -1) } : state;
        case 'RESET': {
            const root = state.layers[0];
            const { pathname, search } = parsePath(action.to);
            if (root && root.pathname === pathname && root.search === search) {
                return { layers: [root] };
            }
            return { layers: [buildLayer(action.to)] };
        }
    }
}

const StackStateContext = createContext<StackState | null>(null);
const StackDispatchContext = createContext<Dispatch<StackAction> | null>(null);

/** Lets the active layer intercept the hardware back key e.g. for dismisisng the player UI */
export const BackKeyInterceptContext = createContext<(handler: (() => boolean) | null) => void>(
    () => {}
);

const BlockingOverlayCountContext = createContext(0);
const SetBlockingOverlayCountContext = createContext<Dispatch<(count: number) => number>>(() => {});

export function LayerStackProvider({ children }: { children: ReactNode }) {
    const [state, dispatch] = useReducer(reducer, undefined, () => ({
        layers: [buildLayer(getProfileEntryRoute())],
    }));

    useEffect(() => {
        setAuthRedirectHandler(() => {
            const staleProfileId = getActiveProfileId();
            const staleServer = getProfiles().find((p) => p.id === staleProfileId)?.serverUrl;
            if (staleProfileId) void removeProfile(staleProfileId);
            queryClient.clear();
            dispatch({ type: 'RESET', to: getRouteAfterSignOut(staleServer) });
        });
    }, []);

    console.debug('Layers:', state.layers.map((layer) => layer.pathname).join(' -> '));

    const [blockingOverlayCount, setBlockingOverlayCount] = useState(0);

    const interceptRef = useRef<(() => boolean) | null>(null);
    const setIntercept = useCallback((handler: (() => boolean) | null) => {
        interceptRef.current = handler;
    }, []);

    useEffect(() => {
        return onBackKey(() => {
            if (interceptRef.current?.()) return;

            if (state.layers.length === 1) {
                getNavigationAdapter().exitApp();
            } else {
                dispatch({ type: 'POP' });
            }
        });
    }, [state.layers.length]);

    return (
        <StackStateContext.Provider value={state}>
            <StackDispatchContext.Provider value={dispatch}>
                <BackKeyInterceptContext.Provider value={setIntercept}>
                    <BlockingOverlayCountContext.Provider value={blockingOverlayCount}>
                        <SetBlockingOverlayCountContext.Provider value={setBlockingOverlayCount}>
                            {children}
                        </SetBlockingOverlayCountContext.Provider>
                    </BlockingOverlayCountContext.Provider>
                </BackKeyInterceptContext.Provider>
            </StackDispatchContext.Provider>
        </StackStateContext.Provider>
    );
}

export function useStackState() {
    const ctx = useContext(StackStateContext);
    if (!ctx) throw new Error('useStackState must be used within a LayerStackProvider');
    return ctx;
}

export function useStackDispatch() {
    const ctx = useContext(StackDispatchContext);
    if (!ctx) throw new Error('useStackDispatch must be used within a LayerStackProvider');
    return ctx;
}

export function useIsBlockedByOverlay() {
    return useContext(BlockingOverlayCountContext) > 0;
}

export function useBlockingOverlay(open: boolean) {
    const setCount = useContext(SetBlockingOverlayCountContext);

    useEffect(() => {
        if (!open) return;
        setCount((count) => count + 1);
        return () => setCount((count) => count - 1);
    }, [open, setCount]);
}
