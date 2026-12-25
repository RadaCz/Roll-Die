# Combat resolution beat contract (engine → CombatMoment)

**Authority:** `app/engine/turn_resolution.py` emits beats; `finalize_turn_resolution` merges `class_facts` / `save_facts`; API `resolution.beats`; UI `frontend/src/combat/combatResolution.ts` `beatToChips` + `chipsFromResolution` (pinned via `combat_beat_focus`).

**Terminology (CS player copy):**

| English | Czech in UI | Notes |
|---------|-------------|--------|
| AC (attack target) | **OČ** | Armor class only |
| DC (save / skill / flee) | **ST** | Stupeň obtížnosti — never label as OČ |
| Cunning Action (combat chips) | **Lstivá akce** | Rogue bonus dash / hide / disengage |
| Action Surge | **Příval akce** | Matches `i18n` Action Surge string |

Chips **must not** infer damage, success, HP, or DC — only fields on the beat payload.

## Focus rule

`combat_beat_focus.last_hero_beat_index` / `last_enemy_beat_index` index into `resolution.beats` for kinds in `_COMBAT_CHIP_BEAT_KINDS` (`turn_resolution.py`), except `reaction` + `name=opportunity_attack` (OA label only; pin follows attack beat).

`chipsFromResolution(..., { chipActor: 'hero'|'enemy' })` shows chips for the pinned beat only (plus hero acid-splash rider when engine tagged `splash_secondary` on a non-pinned beam).

## Beat kind map

| `kind` | Required fields (min) | Actor | CS chip (pattern) | EN chip (pattern) | Engine test | UI test |
|--------|------------------------|-------|-------------------|-------------------|-------------|---------|
| `attack` | `attack_roll.total`, `target_ac`, `outcome` | hero/enemy | hod … vs **OČ** | roll … vs **AC** | combat turn / spell attack pytest | `combatResolution.test.ts` |
| `spell_damage` | `spell_name`, `subtype`, damage or save | hero | záchrana … vs **ST** / auto hit | save … vs **DC** | `test_chapter_one_combat_spells.py` | same |
| `spell_effect` | maps via `presentSpellEffect` → utility / concentration / mage armor / sleep / healing / social; unmapped → `{spell}: sesláno` | hero | (per branch) | (per branch) | spell cast tests | `never returns empty chips` |
| `healing` | `healing` or `max_hp_bonus` or `already_active` / Second Wind | hero | +HP / Druhý dech | +HP / Second Wind | class features | `combatResolution.test.ts` |
| `saving_throw` | `roll.total`, `dc`, `ability`, `success` | hero/enemy | Záchranný hod … vs **ST** | save … vs **DC** | `test_saving_throws_v1.py` | chips-followup |
| `check` | `skill`, `roll.total`, `dc`, `success` | hero | skill proti **ST** | skill vs **DC** | skill challenges | `combatResolution.test.ts` |
| `damage` | `damage` or `damage_rolled` | hero | bonus damage | bonus damage | sneak / riders | same |
| `movement` | `distance_ft` | hero | vzdálenost ft | distance ft | reposition | same |
| `dash_action` | `movement_granted_ft` | hero | Sprint +ft | Sprint +ft | `test_sprint_emits_dash_action_resolution_beat` | dash_action test |
| `cunning_dash` | `movement_granted_ft` | hero | **Lstivá akce:** Sprint | Cunning Action: Dash | rogue dash | same |
| `hide` | `stealth_total`, `dc`, `success`, optional `cunning_action` | hero | Skrýt / Lstivá akce vs **ST** | Hide vs **DC** | `test_hide_emits_combat_hide_resolution_beat` | hide test |
| `action_surge` | `extra_action: true` | hero | Příval akce | Action Surge | `test_action_surge_emits_resolution_beat` | action_surge test |
| `preserve_life` | `healing`, `pool_hp` | hero | Zachovat život +HP | Preserve Life | `test_preserve_life_emits_resolution_beat` | preserve_life test |
| `turn_undead` | `dc`, `roll_total`, `save_succeeded`, `target` | hero | Vyhnání nemrtvých … vs **ST** | Turn Undead … vs **DC** | `test_turn_undead_emits_resolution_beat` | turn_undead test |
| `arcane_recovery` | `slots_restored`, `slot_levels_total` | hero | Obnova magie | Arcane Recovery | class identity pytest | arcane_recovery chip |
| `disengage` | optional `bonus_action` | hero | Odpoutání / Lstivá akce | Disengage | movement service | same |
| `defend` | — | hero | Obranný postoj | Defensive stance | dodge route | same |
| `flee` | `success`, optional `roll`+`dc` | hero | Útěk; hod vs **ST** | Fled; roll vs **DC** | flee pytest | same |
| `reaction` | `name` shield / uncanny_dodge / opportunity_attack | hero | štít / OA / úhyb | Shield / OA / dodge | reactive spells | same |
| `action_denied` | `message`, `reason_code` | hero | Akce nebyla provedena | Action not performed | reject tests | same |

## `class_facts` → beat (finalize)

| `class_facts.kind` | Beat emitted in finalize |
|--------------------|---------------------------|
| `dash_action` / `cunning_dash` | `beat_movement_granted` |
| `hide` | `beat_combat_hide` |
| `action_surge` | `beat_action_surge` |
| `reaction_shield` | `beat_reaction_shield` |
| `uncanny_dodge` (used/declined) | `beat_reaction_uncanny_dodge` |
| `turn_undead` | `beat_turn_undead` (dc, roll_total, save_succeeded, target, turned/destroyed) |
| `preserve_life` | `beat_preserve_life` (healing, pool_hp) |
| `arcane_recovery` | `beat_arcane_recovery` (slots_restored, slot_levels_total) |

## HP snapshot chips

`attach_participant_hp` sets `hero` / `enemy` `{ hp_current, hp_max }` on beats when resolver passes character/monster. `participantHpChips` appends unless a beat branch already returns early without them (by design for some denial beats).

## Changing this contract

1. Add or extend beat in `turn_resolution.py` + finalize hook if `class_facts`.
2. Map in `beatToChips` (and `presentSpellEffect` if `spell_effect`).
3. Add row here + pytest + vitest.
4. CS copy: **OČ** only for AC; **ST** for DC.