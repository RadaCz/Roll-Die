import { formatWizardSpeedFt } from '../character/wizardDisplay';
import type { Locale } from '../i18n';
import { presentEngineEventLine } from '../i18n/gameDisplay';
import type { TurnResolution, TurnResolutionBeat } from '../types';

function abilityLabel(ability: string | undefined, locale: Locale): string {
  if (!ability) return locale === 'cs' ? 'Zkouška' : 'Check';
  const key = ability.toLowerCase();
  if (locale !== 'cs') {
    return key.charAt(0).toUpperCase() + key.slice(1);
  }
  const cs: Record<string, string> = {
    strength: 'Síla',
    dexterity: 'Obratnost',
    constitution: 'Odolnost',
    intelligence: 'Inteligence',
    wisdom: 'Moudrost',
    charisma: 'Charisma',
  };
  return cs[key] ?? ability;
}

function skillLabel(skill: string, locale: Locale): string {
  if (locale !== 'cs') return skill;
  const cs: Record<string, string> = {
    persuasion: 'Přesvědčování',
    deception: 'Klamání',
    intimidation: 'Zastrašování',
    perception: 'Vnímání',
    investigation: 'Pátrání',
    athletics: 'Atletika',
    acrobatics: 'Akrobacie',
    stealth: 'Plížení',
    insight: 'Vhled',
    survival: 'Přežití',
    medicine: 'Lékařství',
    history: 'Historie',
    nature: 'Příroda',
    religion: 'Náboženství',
    arcana: 'Mystika',
    'animal handling': 'Zacházení se zvířaty',
    'sleight of hand': 'Lehkost ruky',
  };
  return cs[skill.trim().toLowerCase()] ?? skill;
}

function toneWord(success: boolean | undefined, outcome: string | undefined, locale: Locale): string {
  const fail = success === false || /fail|miss/i.test(String(outcome || ''));
  if (fail) return locale === 'cs' ? 'neúspěch' : 'failure';
  if (success === true || /success|hit/i.test(String(outcome || ''))) {
    return locale === 'cs' ? 'úspěch' : 'success';
  }
  return '';
}

export function formatCheckBeat(beat: TurnResolutionBeat, locale: Locale): string | null {
  const roll = beat.roll ?? beat.attack_roll;
  const total = roll?.total;
  const dc = beat.dc ?? beat.target_ac;
  const skill = typeof beat.skill === 'string' ? beat.skill : undefined;
  const label = skill
    ? skillLabel(skill, locale)
    : abilityLabel(typeof beat.ability === 'string' ? beat.ability : undefined, locale);
  const verdict = toneWord(
    typeof beat.success === 'boolean' ? beat.success : undefined,
    typeof beat.outcome === 'string' ? beat.outcome : undefined,
    locale,
  );
  if (typeof beat.message === 'string' && beat.message.trim()) {
    const raw = beat.message.trim().replace(/\.$/, '');
    return locale === 'cs' ? presentEngineEventLine(raw, locale) : raw;
  }
  if (total == null || dc == null) return null;
  const vs = locale === 'cs' ? 'proti ST' : 'vs DC';
  const tail = verdict ? ` — ${verdict}` : '';
  return `${label} ${total} ${vs} ${dc}${tail}`;
}

function formatAttackBeat(beat: TurnResolutionBeat, locale: Locale): string | null {
  const roll = beat.attack_roll ?? beat.roll;
  const total = roll?.total;
  const ac = beat.target_ac;
  const outcome = typeof beat.outcome === 'string' ? beat.outcome : undefined;
  if (typeof beat.message === 'string' && beat.message.trim()) {
    return beat.message.trim().replace(/\.$/, '');
  }
  if (total == null) return null;
  const item = typeof beat.item_attack_bonus === 'number' ? beat.item_attack_bonus : 0;
  const spell = typeof beat.spell_name === 'string' && beat.spell_name.trim();
  let bonusNote = '';
  if (item > 0 && !spell && beat.actor !== 'enemy') {
    const modifier = roll?.modifier;
    const signed = typeof modifier === 'number'
      ? (modifier >= 0 ? `+${modifier}` : String(modifier))
      : '';
    bonusNote = locale === 'cs'
      ? (signed ? ` (k20 ${signed}, zbraň +${item})` : ` (zbraň +${item})`)
      : (signed ? ` (d20 ${signed}, weapon +${item})` : ` (weapon +${item})`);
  }
  const vs = ac != null ? (locale === 'cs' ? ` proti OZ ${ac}` : ` vs AC ${ac}`) : '';
  const hit = /hit|crit/i.test(String(outcome || ''))
    ? (locale === 'cs' ? 'zásah' : 'hit')
    : /miss/i.test(String(outcome || ''))
      ? (locale === 'cs' ? 'vedle' : 'miss')
      : '';
  const head = locale === 'cs' ? 'Útok' : 'Attack';
  return `${head} ${total}${bonusNote}${vs}${hit ? ` — ${hit}` : ''}`;
}

function formatMovementStakesBeat(beat: TurnResolutionBeat, locale: Locale): string | null {
  const distance = beat.distance_ft;
  if (!distance) return null;
  const { from, to } = distance;
  if (locale === 'cs') {
    return `Vzdálenost ${formatWizardSpeedFt(from, locale)} → ${formatWizardSpeedFt(to, locale)}`;
  }
  return `Distance ${from} → ${to} ft`;
}

function formatHeroTacticStakesBeat(beat: TurnResolutionBeat, locale: Locale): string | null {
  const kind = String(beat.kind || '');
  if (kind === 'movement') return formatMovementStakesBeat(beat, locale);
  if (kind === 'disengage') return locale === 'cs' ? 'Odpoutání' : 'Disengage';
  if (kind === 'defend') return locale === 'cs' ? 'Obranný postoj' : 'Defensive stance';
  if (kind === 'flee') {
    if (beat.success === true) return locale === 'cs' ? 'Útěk — povedlo se' : 'Fled — success';
    if (beat.success === false) return locale === 'cs' ? 'Útěk — neúspěch' : 'Fled — failed';
    return locale === 'cs' ? 'Útěk' : 'Flee';
  }
  return null;
}

function isPinnedHeroTacticBeat(beat: TurnResolutionBeat): boolean {
  if (beat.actor === 'enemy') return false;
  return ['movement', 'disengage', 'defend', 'flee'].includes(String(beat.kind || ''));
}

function stakesLineFromBeat(beat: TurnResolutionBeat, locale: Locale): string | null {
  const kind = String(beat.kind || '');
  if (kind === 'check' || kind === 'saving_throw') {
    return formatCheckBeat(beat, locale);
  }
  if (kind === 'attack') {
    return formatAttackBeat(beat, locale);
  }
  if (kind === 'movement' || kind === 'disengage' || kind === 'defend' || kind === 'flee') {
    return formatHeroTacticStakesBeat(beat, locale);
  }
  if (kindIsDamage(beat) && (beat.damage != null || beat.damage_rolled != null)) {
    const dmg = typeof beat.damage === 'number' ? beat.damage : beat.damage_rolled;
    if (dmg == null) return null;
    return locale === 'cs' ? `Zásah ${dmg} zranění` : `Damage ${dmg}`;
  }
  return null;
}

/**
 * Compact dice/stakes line for Play TurnDelta — table tension without prose-only resolution.
 */
export function formatResolutionStakes(
  resolution: TurnResolution | null | undefined,
  locale: Locale = 'en',
): string | null {
  const beats = resolution?.beats;
  if (!beats?.length) return null;

  const heroIndex = resolution?.combat_beat_focus?.last_hero_beat_index;
  if (heroIndex != null && beats[heroIndex]) {
    const heroBeat = beats[heroIndex];
    const pinned = stakesLineFromBeat(heroBeat, locale);
    if (pinned) return pinned;
    if (isPinnedHeroTacticBeat(heroBeat)) {
      return formatHeroTacticStakesBeat(heroBeat, locale);
    }
  }

  for (const beat of beats) {
    const kind = String(beat.kind || '');
    if (kind === 'check' || kind === 'saving_throw') {
      const line = formatCheckBeat(beat, locale);
      if (line) return line;
    }
  }
  let firstHeroAttack: string | null = null;
  let firstAttack: string | null = null;
  let enchanted: string | null = null;
  for (const beat of beats) {
    if (String(beat.kind || '') !== 'attack') continue;
    const line = formatAttackBeat(beat, locale);
    if (!line) continue;
    if (!firstAttack) firstAttack = line;
    if (beat.actor !== 'enemy' && !firstHeroAttack) firstHeroAttack = line;
    const item = typeof beat.item_attack_bonus === 'number' ? beat.item_attack_bonus : 0;
    if (item > 0 && beat.actor !== 'enemy') enchanted = line;
  }
  if (enchanted) return enchanted;
  if (firstHeroAttack) return firstHeroAttack;
  if (firstAttack) return firstAttack;
  for (const beat of beats) {
    const line = stakesLineFromBeat(beat, locale);
    if (line) return line;
  }
  return null;
}

/** Pinned foe swing on combined combat turns — pairs with CombatMoment foe counter. */
export function formatResolutionFoeStakes(
  resolution: TurnResolution | null | undefined,
  locale: Locale = 'en',
): string | null {
  const beats = resolution?.beats;
  const enemyIndex = resolution?.combat_beat_focus?.last_enemy_beat_index;
  if (!beats?.length || enemyIndex == null) return null;
  const beat = beats[enemyIndex];
  if (!beat || beat.actor !== 'enemy') return null;
  const line = stakesLineFromBeat(beat, locale);
  if (!line) return null;
  return locale === 'cs' ? `Protivník: ${line}` : `Foe: ${line}`;
}

/** Hero + foe stakes lines, then HP/gold delta — Play/combat TurnDelta strip. */
export function mergeTurnDeltaWithCombatStakes(
  delta: string | null,
  resolution: TurnResolution | null | undefined,
  locale: Locale = 'en',
): string | null {
  const hero = formatResolutionStakes(resolution, locale);
  const foe = formatResolutionFoeStakes(resolution, locale);
  let stakes: string | null = hero;
  if (hero && foe) stakes = `${hero} · ${foe}`;
  else if (!hero && foe) stakes = foe;
  return mergeTurnDeltaWithStakes(delta, stakes);
}

function kindIsDamage(beat: TurnResolutionBeat): boolean {
  const kind = String(beat.kind || '');
  return kind === 'damage' || kind === 'spell_damage';
}

/** Merge HP/gold delta with dice stakes so neither hides the other. */
export function mergeTurnDeltaWithStakes(
  delta: string | null,
  stakes: string | null,
): string | null {
  if (delta && stakes) {
    if (delta.toLowerCase().includes(stakes.toLowerCase().slice(0, 12))) return delta;
    return `${stakes} · ${delta}`;
  }
  return stakes || delta;
}
