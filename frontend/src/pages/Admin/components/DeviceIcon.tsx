import { createElement } from 'react';
import type { DeviceInfoDto } from '@jellyfin/sdk/lib/generated-client/models';
import { cn } from '@/lib/utils';
import { getDeviceIcon } from '../deviceIcons';

export const DeviceIcon = ({ device, className }: { device: DeviceInfoDto; className?: string }) =>
    createElement(getDeviceIcon(device), { className: cn('h-4 w-4', className) });
