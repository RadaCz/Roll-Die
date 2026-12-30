import { describe, expect, it } from 'vitest';
import { visibleQuestTimeline } from '../questProgress';
import { questStakesMessage } from '../quests/questStory';

describe('Overview quest pulse', () => {
  it('shows spoiler-safe first objective aligned with Quest V2', () => {
    const { active } = visibleQuestTimeline({});
    expect(active?.label).toBe('Explore the Whispering Cellar');
    expect(questStakesMessage({})).toBeTruthy();
    expect(questStakesMessage({})).not.toMatch(/bell|vault/i);
  });

  it('keeps Tell Caldus active until the chapter coda is reported', () => {
    const { active } = visibleQuestTimeline({ chapter_one_complete: true });
    expect(active?.id).toBe('caldus_warden_victory_reported');
    expect(active?.label).toMatch(/Tell Caldus/i);
  });

  it('opens the Green Hand objective after the Caldus report', () => {
    const { active } = visibleQuestTimeline({
      chapter_one_complete: true,
      caldus_warden_victory_reported: true,
    });
    expect(active?.id).toBe('green_hand_quest_accepted');
    expect(active?.label).toMatch(/Green Hand/i);
  });
});
