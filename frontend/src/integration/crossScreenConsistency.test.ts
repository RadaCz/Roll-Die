import { describe, expect, it } from 'vitest';
import { campaignSpineProgress, questStepsFromCatalog, visibleQuestTimelineForCharacter } from '../questProgress';
import { questStakesMessage } from '../quests/questStory';
import { buildTravelAction, isQuestDestination, travelEligibility } from '../map/worldMap';
import type { Character, LocationReference } from '../types';

const locations: LocationReference[] = [
  { name: 'The Whispering Cellar', connections: ['The Sunken Corridor'] },
  { name: 'The Sunken Corridor', connections: ['The Whispering Cellar'] },
];

const newHero = {
  id: 'h1',
  location: 'The Whispering Cellar',
  visited_locations: ['The Whispering Cellar'],
  quest_flags: {},
} as Character;

describe('cross-screen quest consistency', () => {
  it('Overview, Quest and Adventure share spoiler-safe first objective', () => {
    const timeline = visibleQuestTimelineForCharacter(newHero, questStepsFromCatalog());
    expect(timeline.active?.label).toBe('Explore the Whispering Cellar');
    expect(timeline.active?.label).not.toMatch(/Caldus|Nib|bell/i);
    expect(timeline.active?.hint).toMatch(/cellar|underground|stone panel/i);
    expect(timeline.active?.location).toBe('The Whispering Cellar');
    expect(isQuestDestination(newHero.location, timeline.active)).toBe(true);
    const spine = campaignSpineProgress(newHero.quest_flags, undefined, undefined, {
      location: newHero.location,
      visitedLocations: newHero.visited_locations,
    });
    expect(spine.phaseLabelKey).toBe('Campaign phase: Whispering Cellar');
    expect(questStakesMessage(newHero.quest_flags, {
      location: newHero.location,
      visitedLocations: newHero.visited_locations,
    })).not.toMatch(/bell|vault|echo/i);
  });

  it('replaces the cellar objective after the hero reaches the shrine', () => {
    const atShrine = {
      ...newHero,
      location: 'The Shrine of the Forgotten',
      visited_locations: ['The Whispering Cellar', 'The Sunken Corridor', 'The Shrine of the Forgotten'],
    };
    const timeline = visibleQuestTimelineForCharacter(atShrine, questStepsFromCatalog());
    expect(timeline.active?.hint).not.toMatch(/explore the cellar/i);
    expect(timeline.active?.label).toBe('Ask about the stolen shrine bell');
  });

  it('Map travel uses the same action pipeline wording as Play chips', () => {
    const destination = 'The Sunken Corridor';
    const openedHero = {
      ...newHero,
      quest_flags: { cellar_panel_opened: true },
    } as Character;
    expect(buildTravelAction(destination)).toBe(`travel to ${destination}`);
    expect(travelEligibility(destination, openedHero, locations).canTravel).toBe(true);
  });

  it('Overview matches engine crate-seal report hint on broken_moon step', () => {
    const atWharf = {
      ...newHero,
      location: 'The Broken Moon Wharf',
      quest_flags: {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_quest_accepted: true,
        green_hand_quest_complete: true,
        green_hand_adventure_complete: true,
        broken_moon_wharf_known: true,
        broken_moon_sera_exposed: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'test-wharf-report',
        location_id: 'The Broken Moon Wharf',
        ui_suggestions: [],
        quest_context: {
          main_quest_step_id: 'broken_moon_wharf_complete',
          objective_label: 'Bring crate seals to Caldus',
          objective_hint:
            'You copied the broken-moon crate seals — report to Caldus at the Shrine of the Forgotten.',
          objective_location: 'The Shrine of the Forgotten',
        },
      },
    } as Character;
    const timeline = visibleQuestTimelineForCharacter(atWharf, questStepsFromCatalog());
    expect(timeline.active?.label).toBe('Bring crate seals to Caldus');
    expect(timeline.active?.hint).toMatch(/report to Caldus/i);
    expect(timeline.active?.hint).not.toMatch(/negotiate with Sera/i);
  });
});
