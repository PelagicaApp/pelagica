import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Trash2, Plus, Earth } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import type { AppConfig } from '@pelagica/core';
import { useThemes } from '@pelagica/core';
import { useDeleteTheme } from '@pelagica/core';
import { useCreateTheme } from '@pelagica/core';
import JsonFileUpload from '@/components/JsonFileUpload';
import { SelectInput } from '../components/SettingsInputs';
import { Skeleton } from '@/components/ui/skeleton';
import { SettingsSection } from '../../Admin/library/settings/shared';

export const ThemesTab = ({
    config,
    saveConfig,
}: {
    config: AppConfig;
    saveConfig: (updater: (prev: AppConfig) => AppConfig) => void;
}) => {
    const { t } = useTranslation('settings');
    const { data: themes, isLoading: themesLoading } = useThemes();
    const { mutate: deleteTheme, isPending: isDeletingTheme } = useDeleteTheme();
    const { mutate: createTheme, isPending: isCreatingTheme } = useCreateTheme();
    const [showThemeUploadDialog, setShowThemeUploadDialog] = useState(false);

    const themeSelectOptions = (themes || [])
        .map((theme) => ({
            value: theme.id,
            label: `${theme.name} v${theme.version} (by ${theme.author})`,
        }))
        .concat([{ value: '__DEFAULT__', label: t('default_theme') }])
        .sort((a, b) => {
            if (a.value === '__DEFAULT__') return -1;
            if (b.value === '__DEFAULT__') return 1;
            return a.label.localeCompare(b.label);
        });

    return (
        <div className="flex flex-col gap-4">
            <Dialog
                open={showThemeUploadDialog}
                onOpenChange={() => setShowThemeUploadDialog(false)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('upload_new_theme')}</DialogTitle>
                    </DialogHeader>
                    <JsonFileUpload
                        onChange={(json) => {
                            if (!json) return;
                            try {
                                const theme = JSON.parse(json);
                                createTheme(theme, {
                                    onSuccess: () => {
                                        setShowThemeUploadDialog(false);
                                        toast.success(t('theme_upload_success'));
                                    },
                                    onError: (e) => {
                                        console.error('Error creating theme:', e);
                                        toast.error(t('theme_upload_error'));
                                    },
                                });
                            } catch (e) {
                                console.error('Invalid JSON:', e);
                                toast.error(t('theme_invalid_json'));
                            }
                        }}
                        disabled={isCreatingTheme}
                    />
                </DialogContent>
            </Dialog>

            <SettingsSection title={t('active_theme')} description={t('themes_description')}>
                <SelectInput
                    label={t('theme_selection_label')}
                    options={themeSelectOptions}
                    value={config.serverThemeId || ''}
                    onChange={(value) =>
                        saveConfig((prev) => ({
                            ...prev,
                            serverThemeId: value === '__DEFAULT__' ? undefined : value,
                        }))
                    }
                    placeholder={t('select_theme_default')}
                />
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        onClick={() => setShowThemeUploadDialog(true)}
                        variant="outline"
                        size="sm"
                    >
                        <Plus />
                        {t('upload_new_theme')}
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                        <Link to="/browse-themes">
                            <Earth />
                            {t('browse_themes')}
                        </Link>
                    </Button>
                </div>
            </SettingsSection>

            <SettingsSection title={t('installed_themes')}>
                {themesLoading ? (
                    <div className="flex flex-col gap-2">
                        {Array.from({ length: 2 }).map((_, i) => (
                            <Skeleton key={i} className="h-12 w-full rounded-xl" />
                        ))}
                    </div>
                ) : themes && themes.length > 0 ? (
                    <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
                        {themes.map((theme) => (
                            <li key={theme.id} className="flex items-center gap-2 py-1.5 pl-3 pr-1">
                                <div className="flex flex-col flex-1 min-w-0">
                                    <span className="text-sm font-medium truncate">
                                        {theme.name}
                                    </span>
                                    <span className="text-xs text-muted-foreground truncate">
                                        v{theme.version} by {theme.author}
                                    </span>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    className="rounded-full text-muted-foreground hover:text-destructive"
                                    aria-label={t('delete_theme')}
                                    onClick={() => deleteTheme(theme.id)}
                                    disabled={isDeletingTheme}
                                >
                                    <Trash2 />
                                </Button>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-sm text-muted-foreground">{t('no_themes_installed')}</p>
                )}
            </SettingsSection>
        </div>
    );
};
