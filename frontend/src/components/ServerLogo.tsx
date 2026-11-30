import { useConfig, withBasePath } from '@pelagica/core';
import { getEffectiveTheme } from '../utils/effectiveTheme';
import { useTheme } from './theme-provider';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { cn } from '../lib/utils';

const ServerLogo = ({ className }: { className?: string }) => {
    const { config } = useConfig();
    const { theme } = useTheme();
    const effectiveTheme = getEffectiveTheme(theme);
    const defaultLogo = withBasePath(effectiveTheme === 'dark' ? '/logo.svg' : '/logo-dark.svg');
    const configuredLogo =
        effectiveTheme === 'dark' ? config?.logoDarkUrl || '' : config?.logoLightUrl || '';
    const logoSrc = configuredLogo || defaultLogo;

    return (
        <Avatar className={cn(className)}>
            <AvatarImage src={logoSrc} alt="logo" />
            <AvatarFallback className="rounded-md text-xs">PE</AvatarFallback>
        </Avatar>
    );
};

export default ServerLogo;
