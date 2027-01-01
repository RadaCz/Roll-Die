import { useState } from 'react';
import type { Character, JournalEvent } from '../types';
import { useI18n } from '../i18n';
import { displayCreature, displayLocation } from '../i18n/gameDisplay';
import { firstCampaignRecallSummary } from '../i18n/campaignRecallDisplay';
import { visibleQuestTimelineForCharacter } from '../questProgress';
import { latestStoryBeatForOverview } from '../journal/journalPresentation';
import { isPlayerVisibleJournalEvent } from '../journal/chronicle';
import { combatInterruptView } from '../combat/combatInterruptCopy';
import { type JournalFilter } from '../journalCategories';
import { JournalChronicle } from '../journal/JournalChronicle';

export function JournalScreen({
  events,
  character,
  onContinueAdventure,
}: {
  events: JournalEvent[];
  character: Character | null;
  /** Return to Play after an interrupt — journal alone is not enough orientation. */
  onContinueAdventure?: () => void;
}) {
  const { t, locale } = useI18n();
  const [filter, setFilter] = useState<JournalFilter>('all');
  const filters: Array<{ id: JournalFilter; label: string }> = [
    { id: 'all', label: t('All beats') },
    { id: 'story', label: t('Story') },
    { id: 'talk', label: t('Talk & NPCs') },
    { id: 'discover', label: t('Discoveries') },
    { id: 'combat', label: t('Combat') },
    { id: 'quest', label: t('Quest beats') },
    { id: 'rewards', label: t('Rewards & consequences') },
  ];
  const questTimeline = character
    ? visibleQuestTimelineForCharacter(character)
    : null;
  const lastBeat = character ? latestStoryBeatForOverview(events, locale) : '';
  const resumePlace = character ? displayLocation(character.location, locale) : '';
  const hasVisibleJournalEvents = events.some(isPlayerVisibleJournalEvent);
  const memoryEcho = firstCampaignRecallSummary(character?.scene_package?.campaign_recall, locale);
  const fight = character ? combatInterruptView(character) : null;
  return (
    <section className="screen journal-screen journal-screen-v2 journal-fantasy-screen" data-testid="journal-fantasy-screen">
      <div className="page-title">
        <p className="eyebrow">{t('HISTORY')}</p>
        <h1>{t('Journal')}</h1>
        <p>{t('Chronicle of your adventure — newest entries at the bottom.')}</p>
        {hasVisibleJournalEvents && (
          <a className="journal-latest-link" href="#journal-latest-entry">
            {t('Jump to latest entry')} <span aria-hidden="true">↓</span>
          </a>
        )}
      </div>
      {character ? (
        <article
          className="journal-resume-card"
          aria-labelledby="journal-resume-title"
          data-testid="journal-resume-card"
        >
          <p className="eyebrow">{t('Resume where you left off')}</p>
          <h2 id="journal-resume-title" data-testid="journal-resume-location">{resumePlace}</h2>
          {fight ? (
            <div
              className="journal-resume-combat"
              data-testid="journal-combat-interrupt"
              data-in-combat="true"
              role="status"
            >
              <p className="eyebrow">{t('Combat in progress')}</p>
              <p>
                {fight.enemyName
                  ? (
                    <>
                        <strong>{displayCreature(fight.enemyName, locale)}</strong>
                      {fight.enemyHpLine ? ` · HP ${fight.enemyHpLine}` : ''}
                    </>
                  )
                  : t('A fight is still open — return to Play to finish it.')}
              </p>
              <p className="journal-resume-combat-turn">
                {fight.playerTurn
                  ? t('Your turn — return to Play to choose an action.')
                  : t('Enemy turn — return to Play to see the next beat.')}
              </p>
            </div>
          ) : null}
          {questTimeline?.active ? (
            <div
              className="journal-resume-goal"
              data-testid="journal-still-open-objective"
              data-still-open="true"
              data-what-next="true"
            >
              <p className="eyebrow">{t('Still open')} · {t('CURRENT OBJECTIVE')}</p>
              <p>
                <strong>{t(questTimeline.active.label)}</strong>
                <span> — {t(questTimeline.active.hint)}</span>
              </p>
            </div>
          ) : null}
          {memoryEcho ? (
            <p className="journal-resume-echo" data-testid="journal-resume-echo">
              <span className="eyebrow">{t('They remember')}</span>{' '}
              {memoryEcho}
            </p>
          ) : null}
          {lastBeat ? (
            <blockquote className="journal-resume-beat" data-testid="journal-resume-last-beat">
              <p className="eyebrow">{t('LAST STORY BEAT')}</p>
              <p>{lastBeat}</p>
            </blockquote>
          ) : null}
          {onContinueAdventure ? (
            <button
              type="button"
              className="primary journal-resume-continue"
              data-testid="journal-continue-adventure"
              data-action={fight ? 'return-to-fight' : 'continue-adventure'}
              onClick={onContinueAdventure}
            >
              {fight ? t('Return to the fight') : t('Continue adventure')}{' '}
              <span aria-hidden="true">→</span>
            </button>
          ) : null}
        </article>
      ) : null}
      <div className="journal-filter-row" role="tablist" aria-label={t('Filter journal')}>
        {filters.map(item => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={filter === item.id ? 'journal-filter active' : 'journal-filter'}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <JournalChronicle events={events} character={character} filter={filter} mode="page" />
    </section>
  );
}
