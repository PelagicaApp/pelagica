import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import type { AppConfig, ConfigLink } from '@pelagica/core';
import { LinkRow } from '../components/LinkRow';
import { SettingsSection } from '../../Admin/library/settings/shared';

export const LinksTab = ({
    config,
    saveConfig,
}: {
    config: AppConfig;
    saveConfig: (updater: (prev: AppConfig) => AppConfig) => void;
}) => {
    const { t } = useTranslation('settings');
    const links = config.links || [];

    const updateLinks = (newLinks: ConfigLink[]) => {
        saveConfig((prev) => ({ ...prev, links: newLinks }));
    };

    const moveLink = (index: number, direction: -1 | 1) => {
        const newIndex = index + direction;
        if (newIndex < 0 || newIndex >= links.length) return;
        const updated = [...links];
        const [moved] = updated.splice(index, 1);
        updated.splice(newIndex, 0, moved);
        updateLinks(updated);
    };

    return (
        <div className="flex flex-col gap-4">
            <SettingsSection title={t('links_list')} description={t('links_description')}>
                {links.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t('no_links_configured')}</p>
                ) : (
                    <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
                        {links.map((link, index) => (
                            <LinkRow
                                key={index}
                                link={link}
                                onChange={(updated) => {
                                    const next = [...links];
                                    next[index] = updated;
                                    saveConfig((prev) => ({ ...prev, links: next }));
                                }}
                                onDelete={() => updateLinks(links.filter((_, i) => i !== index))}
                                onMoveUp={() => moveLink(index, -1)}
                                onMoveDown={() => moveLink(index, 1)}
                                canMoveUp={index > 0}
                                canMoveDown={index < links.length - 1}
                            />
                        ))}
                    </ul>
                )}
                <Button
                    onClick={() => updateLinks([...links, { url: '', text: '', icon: '' }])}
                    variant="outline"
                    size="sm"
                    className="self-start"
                >
                    <Plus />
                    {t('add_link')}
                </Button>
            </SettingsSection>
        </div>
    );
};
