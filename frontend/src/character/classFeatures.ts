import type { Character } from '../types';

export function sneakAttackDiceLabel(level: number): string {
  const count = 1 + Math.max(0, Math.floor((level - 1) / 2));
  return `${count}d6`;
}

export type ClassFeatureLine = { key: string; label: string; detail?: string; status?: string };

function readyOrSpent(
  available: boolean | undefined,
  t: (value: string) => string,
  spentKey: string,
): string {
  return available ? t('Ready') : t(spentKey);
}

export function classFeatureLines(character: Character, t: (value: string) => string): ClassFeatureLine[] {
  const lines: ClassFeatureLine[] = [];
  const klass = character.character_class;
  const level = character.level ?? 1;

  if (klass === 'fighter' && character.fighting_style) {
    const style =
      character.fighting_style === 'dueling' ? t('Dueling (+2 melee damage)') : t('Defense (+1 AC in armor)');
    lines.push({ key: 'fighting_style', label: t('Fighting Style'), detail: style });
    lines.push({
      key: 'second_wind',
      label: t('Second Wind'),
      detail: t('Bonus action: recover 1d10 + level HP (once per rest).'),
      status: readyOrSpent(character.second_wind_available, t, 'Spent until rest'),
    });
    if (level >= 2) {
      lines.push({
        key: 'action_surge',
        label: t('Action Surge'),
        detail: t('Take one additional action this turn (once per short rest).'),
        status: readyOrSpent(character.action_surge_available, t, 'Spent until short rest'),
      });
    }
    if (level >= 5) {
      lines.push({
        key: 'extra_attack',
        label: t('Extra Attack'),
        detail: t('When you take the Attack action, you can strike twice.'),
        status: t('Always available'),
      });
    }
    if (level >= 9) {
      lines.push({
        key: 'indomitable',
        label: t('Indomitable'),
        detail: t('A failed saving throw is rerolled automatically; the second result stands.'),
        status: readyOrSpent(character.indomitable_available, t, 'Spent until long rest'),
      });
    }
  }

  if (klass === 'rogue') {
    if (level >= 2) {
      lines.push({
        key: 'cunning_action',
        label: t('Cunning Action'),
        detail: t('Bonus action: Dash, Disengage, or Hide in combat.'),
      });
    }
    if (character.expertise_skills?.length) {
      lines.push({
        key: 'expertise',
        label: t('Expertise'),
        detail: character.expertise_skills.join(' · '),
      });
    }
    lines.push({
      key: 'sneak_attack',
      label: t('Sneak Attack'),
      detail: `${sneakAttackDiceLabel(level)} — ${t('advantage or hidden')}`,
    });
    if (level >= 5) {
      lines.push({
        key: 'uncanny_dodge',
        label: t('Uncanny Dodge'),
        detail: t('Reaction: halve the damage of one attack that hits you.'),
        status: t('Always available'),
      });
    }
    if (level >= 7) {
      lines.push({
        key: 'evasion',
        label: t('Evasion'),
        detail: t('Dexterity save for half: no damage on a success, half on a failure.'),
        status: t('Always available'),
      });
    }
    lines.push({
      key: 'thieves_cant',
      label: t("Thieves' Cant"),
      detail: t('Narrative flavor — no engine shortcut'),
    });
  }

  if (klass === 'cleric') {
    const domain = character.divine_domain === 'life' ? t('Life Domain (MVP)') : character.divine_domain;
    lines.push({ key: 'domain', label: t('Divine Domain'), detail: domain });
    lines.push({
      key: 'disciple',
      label: t('Disciple of Life'),
      detail: t('+2 + spell level whenever a modeled healing spell restores HP. Aid does not gain this bonus.'),
    });
    if (level >= 2) {
      const maxUses = level >= 6 ? 2 : 1;
      const spent = Math.max(
        0,
        character.channel_divinity_uses_spent
          ?? (character.channel_divinity_available ? 0 : 1),
      );
      const remaining = Math.max(0, maxUses - spent);
      lines.push({
        key: 'channel_divinity',
        label: t('Channel Divinity'),
        status: remaining > 0 ? t('Ready') : t('Spent until short rest'),
        detail: level >= 6
          ? t('Preserve Life or Turn Undead. Two uses, restored on a short rest.')
          : t('Preserve Life (heal) or Turn Undead (undead foes).'),
      });
    }
    if (level >= 5) {
      lines.push({
        key: 'destroy_undead',
        label: t('Destroy Undead'),
        detail: level >= 8
          ? t('Failed Turn Undead destroys undead of CR 1 or lower.')
          : t('Failed Turn Undead destroys undead of CR 1/2 or lower.'),
        status: t('Always available'),
      });
    }
    if (character.death_ward_active) {
      lines.push({
        key: 'death_ward',
        label: t('Death Ward'),
        detail: t('The first drop to 0 HP leaves you at 1 HP, then the ward ends.'),
        status: t('Ready'),
      });
    }
    if (level >= 10) {
      const locked = (character.divine_intervention_lock_long_rests ?? 0) > 0;
      lines.push({
        key: 'divine_intervention',
        label: t('Divine Intervention'),
        detail: t('Action: call for divine aid. Success restores you to full HP and turns a current undead foe.'),
        status: locked || character.divine_intervention_available === false
          ? t('Spent until long rest')
          : t('Ready'),
      });
    }
  }

  if (klass === 'wizard') {
    const book = character.known_spells?.length ?? 0;
    lines.push({
      key: 'spellbook',
      label: t('Spellbook'),
      detail: `${book} ${t('spells known')}`,
    });
    lines.push({
      key: 'prepared',
      label: t('Prepared spells'),
      detail: `${character.prepared_spells?.length ?? 0} ${t('ready')}`,
    });
    lines.push({
      key: 'arcane_recovery',
      label: t('Arcane Recovery'),
      status: !character.arcane_recovery_available
        ? t('Spent until long rest')
        : character.arcane_recovery_ready
          ? t('Ready after short rest')
          : t('Take a short rest first'),
    });
  }

  return lines;
}
