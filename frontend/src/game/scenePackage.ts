import type { Character, ScenePackage, ScenePackageUiSuggestion } from '../types';

/** Chapter One locations with ScenePackage (must match ``app/engine/locations.py``). */
export const CHAPTER_ONE_SCENE_LOCATIONS = new Set([
  'The Whispering Cellar',
  'The Sunken Corridor',
  'The Shrine of the Forgotten',
  'The Goblin Market',
  'The Moonbroken Landing',
  'The Soft Ledger Cut',
  'The North Brass Yard',
  'The Broken Moon Wharf',
  'The Vault of Echoes',
  "The Bell Warden's Pit",
  'The Forgotten Crypt',
  'The Bandit Camp',
  'The Underground River',
]);

const ACTIVE_CONTENT_VERSIONS = new Set(['chapter_one_v1', 'chapter_one_slice_v1']);

export function scenePackageForCharacter(character: Character): ScenePackage | null {
  const pkg = character.scene_package;
  if (!pkg || pkg.schema_version !== 1) return null;
  if (!CHAPTER_ONE_SCENE_LOCATIONS.has(character.location)) return null;
  if (!ACTIVE_CONTENT_VERSIONS.has(pkg.content_version)) return null;
  if (pkg.location_id !== character.location) return null;
  if (!Array.isArray(pkg.ui_suggestions)) return null;
  return pkg;
}

export function orderedSceneSuggestions(pkg: ScenePackage): ScenePackageUiSuggestion[] {
  return [...pkg.ui_suggestions].sort((a, b) => b.priority - a.priority);
}

/** Play chips: ui_suggestions first, then catalog interactions not already suggested (class tools). */
export function playChipRowsFromScenePackage(
  pkg: ScenePackage,
): Array<{
  interaction_id: string;
  label_key: string;
  action: string;
  priority: number;
  category?: string;
}> {
  const categoryById = new Map(
    (pkg.interactions ?? []).map(ix => [ix.interaction_id, ix.category]),
  );
  const suggestions = orderedSceneSuggestions(pkg);
  const rows = suggestions.map(s => ({
    interaction_id: s.interaction_id,
    label_key: s.label_key,
    action: s.action,
    priority: s.priority,
    category: s.category || categoryById.get(s.interaction_id),
  }));
  const seen = new Set(rows.map(row => row.interaction_id));
  for (const ix of pkg.interactions ?? []) {
    if (seen.has(ix.interaction_id)) continue;
    const action = ix.suggested_action_text?.trim();
    if (!action) continue;
    rows.push({
      interaction_id: ix.interaction_id,
      label_key: ix.label,
      action,
      priority: 45,
      category: ix.category,
    });
    seen.add(ix.interaction_id);
  }
  if (rows.length > 0) return rows;
  return [];
}