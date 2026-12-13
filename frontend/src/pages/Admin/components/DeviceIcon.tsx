import { createElement } from 'react';
import { cn } from '@/lib/utils';
import { getDeviceIcon, type DeviceLike } from '../deviceIcons';

export const DeviceIcon = ({ device, className }: { device: DeviceLike; className?: string }) =>
    createElement(getDeviceIcon(device), { className: cn('h-4 w-4', className) });
