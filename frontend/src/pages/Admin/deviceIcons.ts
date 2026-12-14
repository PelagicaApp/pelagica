import type { ComponentType } from 'react';
import {
    SiAndroid,
    SiApple,
    SiAppletv,
    SiBrave,
    SiFirefoxbrowser,
    SiGooglechrome,
    SiInfuse,
    SiJellyfin,
    SiKodi,
    SiLg,
    SiLinux,
    SiMacos,
    SiNvidia,
    SiOpera,
    SiPlaystation,
    SiRoku,
    SiSafari,
    SiSamsung,
    SiVivaldi,
} from '@icons-pack/react-simple-icons';
import { Globe, MonitorSmartphone, Smartphone, Telescope, Tv } from 'lucide-react';

type IconComponent = ComponentType<{ className?: string; size?: number | string }>;

const RULES: [RegExp, IconComponent][] = [
    [/seerr/, Telescope],
    // Browsers
    [/\bedge\b/, Globe],
    [/firefox/, SiFirefoxbrowser],
    [/vivaldi/, SiVivaldi],
    [/brave/, SiBrave],
    [/opera/, SiOpera],
    [/chrome(?!cast)/, SiGooglechrome],
    [/safari/, SiSafari],
    // TVs and boxes
    [/apple ?tv|tvos/, SiAppletv],
    [/webos|\blg\b/, SiLg],
    [/tizen|samsung/, SiSamsung],
    [/roku/, SiRoku],
    [/shield|nvidia/, SiNvidia],
    [/playstation|\bps[45]\b/, SiPlaystation],
    // Phones, tablets and desktops
    [/iphone|ipad|\bios\b|swiftfin/, SiApple],
    [/android/, SiAndroid],
    [/mac ?os|macbook|\bmac\b/, SiMacos],
    [/linux/, SiLinux],
    // Other apps with no device info
    [/infuse/, SiInfuse],
    [/kodi/, SiKodi],
    [/jellyfin/, SiJellyfin],
    // Fallbacks
    [/\btv\b/, Tv],
    [/phone|mobile/, Smartphone],
];

export interface DeviceLike {
    Name?: string | null;
    AppName?: string | null;
}

export const getDeviceIcon = (device: DeviceLike): IconComponent => {
    const haystack = `${device.Name ?? ''} ${device.AppName ?? ''}`.toLowerCase();
    return RULES.find(([pattern]) => pattern.test(haystack))?.[1] ?? MonitorSmartphone;
};
