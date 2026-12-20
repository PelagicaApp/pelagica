import { useEffect } from 'react';

interface PlayerKeyboardControlsConfig {
    togglePlay: () => void;
    toggleMute: () => void;
    toggleFullscreen: () => void;
    togglePiP: () => void;
    handleSeekBackward: () => void;
    handleSeekForward: () => void;
    onChannelUp?: () => void;
    onChannelDown?: () => void;
    onToggleGuide?: () => void;
}

export const usePlayerKeyboardControls = ({
    togglePlay,
    toggleMute,
    toggleFullscreen,
    togglePiP,
    handleSeekBackward,
    handleSeekForward,
    onChannelUp,
    onChannelDown,
    onToggleGuide,
}: PlayerKeyboardControlsConfig) => {
    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (target?.isContentEditable || target?.tagName === 'INPUT') return;

            switch (e.key) {
                case 'ArrowUp':
                case 'PageUp':
                case 'ChannelUp':
                    if (!onChannelUp) break;
                    e.preventDefault();
                    onChannelUp();
                    break;
                case 'ArrowDown':
                case 'PageDown':
                case 'ChannelDown':
                    if (!onChannelDown) break;
                    e.preventDefault();
                    onChannelDown();
                    break;
                case 'g':
                case 'G':
                    onToggleGuide?.();
                    break;
                case ' ':
                case 'k':
                case 'K':
                    e.preventDefault();
                    togglePlay();
                    break;
                case 'm':
                case 'M':
                    toggleMute();
                    break;
                case 'f':
                case 'F':
                    toggleFullscreen();
                    break;
                case 'p':
                case 'P':
                    togglePiP();
                    break;
                case 'ArrowLeft':
                    handleSeekBackward();
                    break;
                case 'ArrowRight':
                    handleSeekForward();
                    break;
                default:
                    break;
            }
        };

        document.addEventListener('keydown', down);
        return () => document.removeEventListener('keydown', down);
    }, [
        togglePlay,
        toggleMute,
        toggleFullscreen,
        togglePiP,
        handleSeekBackward,
        handleSeekForward,
        onChannelUp,
        onChannelDown,
        onToggleGuide,
    ]);
};
