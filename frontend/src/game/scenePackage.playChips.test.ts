import { describe, expect, it } from 'vitest';
import type { ScenePackage } from '../types';
import { playChipRowsFromScenePackage } from './scenePackage';

describe('playChipRowsFromScenePackage', () => {
  it('falls back to interactions when ui_suggestions is empty', () => {
    const pkg: ScenePackage = {
      schema_version: 1,
      content_version: 'chapter_one_slice_v1',
      scene_id: 'crypt',
      location_id: 'The Forgotten Crypt',
      ui_suggestions: [],
      interactions: [
        {
          interaction_id: 'crypt.revisit_claw_marks_after_echo',
          label: 'Study the claw marks on the lid',
          category: 'inspect',
          suggested_action_text: 'inspect the claw marks on the sarcophagus lid',
        },
      ],
    };
    const rows = playChipRowsFromScenePackage(pkg);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.interaction_id).toBe('crypt.revisit_claw_marks_after_echo');
  });

  it('appends catalog interactions missing from ui_suggestions', () => {
    const pkg: ScenePackage = {
      schema_version: 1,
      content_version: 'chapter_one_slice_v1',
      scene_id: 'crypt',
      location_id: 'The Forgotten Crypt',
      ui_suggestions: [
        {
          interaction_id: 'crypt.study_echo_ward',
          label_key: 'Study the Echo Ward',
          action: 'study the echo ward',
          priority: 50,
        },
      ],
      interactions: [
        {
          interaction_id: 'crypt.detect_magic_echo_ward',
          label: 'Reveal the Echo Ward with Detect Magic',
          category: 'cast',
          suggested_action_text: 'reveal the Echo Ward with Detect Magic',
        },
      ],
    };
    const rows = playChipRowsFromScenePackage(pkg);
    expect(rows.map(r => r.interaction_id)).toEqual([
      'crypt.study_echo_ward',
      'crypt.detect_magic_echo_ward',
    ]);
  });

  it('keeps catalog talk category on suggestion chips', () => {
    const pkg: ScenePackage = {
      schema_version: 1,
      content_version: 'chapter_one_v1',
      scene_id: 'brass_yard',
      location_id: 'The North Brass Yard',
      ui_suggestions: [
        {
          interaction_id: 'brass_yard.persuade_vex',
          label_key: 'Negotiate with Vex',
          action: 'persuade Vex to stop the brass wagons',
          priority: 75,
        },
      ],
      interactions: [
        {
          interaction_id: 'brass_yard.persuade_vex',
          label: 'Negotiate with Vex',
          category: 'talk',
          suggested_action_text: 'persuade Vex to stop the brass wagons',
        },
      ],
    };
    const rows = playChipRowsFromScenePackage(pkg);
    expect(rows[0]?.category).toBe('talk');
  });
});