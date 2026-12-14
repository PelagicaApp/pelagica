import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Trash2, Plus, Pencil, GripVertical } from 'lucide-react';
import { randomUUID, type AppConfig, type HomeScreenSection } from '@pelagica/core';
import { SectionEditor } from '../components/SectionEditor';
import { SettingsSection } from '../../Admin/library/settings/shared';
import { cn } from '@/lib/utils';
import {
    DndContext,
    type DragEndEvent,
    KeyboardSensor,
    PointerSensor,
    closestCenter,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    SortableContext,
    arrayMove,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const generateSectionId = () => randomUUID();

const SortableSectionRow = ({
    id,
    section,
    onToggleEnabled,
    onEdit,
    onDelete,
}: {
    id: string;
    section: HomeScreenSection;
    onToggleEnabled: (checked: boolean) => void;
    onEdit: () => void;
    onDelete: () => void;
}) => {
    const { t } = useTranslation('settings');
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    const typeLabel = t(`section_type_${section.type}`);

    return (
        <li
            ref={setNodeRef}
            style={style}
            className={cn(
                'flex items-center gap-2 py-1.5 pl-1 pr-1 min-h-14 bg-background/60',
                isDragging && 'relative z-10 opacity-60'
            )}
        >
            <button
                type="button"
                className="self-stretch flex items-center px-2 cursor-grab active:cursor-grabbing text-muted-foreground touch-none"
                aria-label={t('reorder_section')}
                {...attributes}
                {...listeners}
            >
                <GripVertical className="h-4 w-4" />
            </button>
            <div className="flex flex-col flex-1 min-w-0">
                <span className="text-sm font-medium truncate">
                    {section.title || typeLabel || section.type}
                </span>
                <span className="text-xs text-muted-foreground truncate">{typeLabel}</span>
            </div>
            <Switch
                checked={section.enabled !== false}
                onCheckedChange={onToggleEnabled}
                aria-label={t('section_enabled')}
                className="mx-2"
            />
            <Button
                onClick={onEdit}
                variant="ghost"
                size="icon-sm"
                className="rounded-full text-muted-foreground"
                aria-label={t('edit_section')}
            >
                <Pencil />
            </Button>
            <Button
                onClick={onDelete}
                variant="ghost"
                size="icon-sm"
                className="rounded-full text-muted-foreground hover:text-destructive"
                aria-label={t('delete_section')}
            >
                <Trash2 />
            </Button>
        </li>
    );
};

export const HomeSectionsTab = ({
    config,
    saveConfig,
}: {
    config: AppConfig;
    saveConfig: (updater: (prev: AppConfig) => AppConfig) => void;
}) => {
    const { t } = useTranslation('settings');
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const sections = config.homeScreenSections || [];

    // since sections don't have an id, generate one so dndkit can track them
    const [sectionIds, setSectionIds] = useState<string[]>(() => sections.map(generateSectionId));
    if (sectionIds.length !== sections.length) {
        setSectionIds(sections.map(generateSectionId));
    }

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const updateSections = (newSections: HomeScreenSection[]) => {
        saveConfig((prev) => ({ ...prev, homeScreenSections: newSections }));
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;
        const oldIndex = sectionIds.indexOf(active.id as string);
        const newIndex = sectionIds.indexOf(over.id as string);
        if (oldIndex === -1 || newIndex === -1) return;
        updateSections(arrayMove(sections, oldIndex, newIndex));
        setSectionIds(arrayMove(sectionIds, oldIndex, newIndex));
    };

    return (
        <div className="flex flex-col gap-4">
            <SettingsSection
                title={t('homesections_list')}
                description={t('homesections_description')}
            >
                {sections.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t('no_sections_configured')}</p>
                ) : (
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
                            <ul className="flex flex-col divide-y divide-border rounded-xl border border-border overflow-hidden">
                                {sections.map((section, index) => (
                                    <SortableSectionRow
                                        key={sectionIds[index]}
                                        id={sectionIds[index]}
                                        section={section}
                                        onToggleEnabled={(checked) => {
                                            const updated = [...sections];
                                            updated[index] = {
                                                ...updated[index],
                                                enabled: checked,
                                            };
                                            updateSections(updated);
                                        }}
                                        onEdit={() => setEditingIndex(index)}
                                        onDelete={() => {
                                            updateSections(sections.filter((_, i) => i !== index));
                                            setSectionIds(sectionIds.filter((_, i) => i !== index));
                                        }}
                                    />
                                ))}
                            </ul>
                        </SortableContext>
                    </DndContext>
                )}
                <Button
                    variant="outline"
                    size="sm"
                    className="self-start"
                    onClick={() => {
                        updateSections([
                            ...sections,
                            { type: 'items', title: 'New Section', enabled: true },
                        ]);
                        setSectionIds([...sectionIds, generateSectionId()]);
                    }}
                >
                    <Plus />
                    {t('add_section')}
                </Button>
            </SettingsSection>
            <SectionEditor
                section={editingIndex !== null ? sections[editingIndex] : null}
                onSave={(editedSection) => {
                    if (editingIndex !== null) {
                        const updated = [...sections];
                        updated[editingIndex] = editedSection;
                        updateSections(updated);
                        setEditingIndex(null);
                    }
                }}
                onClose={() => setEditingIndex(null)}
            />
        </div>
    );
};
