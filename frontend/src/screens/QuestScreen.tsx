import type { ComponentProps } from 'react';
import type { Character, JournalEvent, QuestCatalog } from '../types';
import { useI18n } from '../i18n';
import { QuestChronicle } from '../quests/QuestChronicle';

export function QuestPanel(props: ComponentProps<typeof QuestChronicle>) {
  return <QuestChronicle {...props} />;
}

export function QuestScreen({
  character,
  questCatalog,
  journalEvents,
  onOpenJournal,
  onOpenMap,
  onContinueAdventure,
}: {
  character: Character | null;
  questCatalog?: QuestCatalog;
  journalEvents?: JournalEvent[];
  onOpenJournal?: () => void;
  onOpenMap?: (location?: string) => void;
  onContinueAdventure?: () => void;
}) {
  const { t } = useI18n();
  if (!character) {
    return <section className="screen"><p>{t('Choose or create an adventurer to track quests.')}</p></section>;
  }
  return (
    <section className="screen quest-screen quest-screen-v2">
      <QuestChronicle
        character={character}
        questCatalog={questCatalog}
        journalEvents={journalEvents}
        onOpenJournal={onOpenJournal}
        onOpenMap={onOpenMap}
        onContinueAdventure={onContinueAdventure}
      />
    </section>
  );
}
