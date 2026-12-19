import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { syncActiveProfile, useCurrentUser } from '@pelagica/core';
import TopBar, { type TopBarItem } from './TopBar';

export default function ShellChrome({
    activeItem,
    children,
}: {
    activeItem?: TopBarItem;
    children: ReactNode;
}) {
    const { data: user } = useCurrentUser();
    useEffect(() => {
        if (user) syncActiveProfile(user);
    }, [user]);

    return (
        <div className="flex min-h-svh flex-col">
            <TopBar activeItem={activeItem} />
            <main className="min-w-0 flex-1 p-6 pt-3">{children}</main>
        </div>
    );
}
