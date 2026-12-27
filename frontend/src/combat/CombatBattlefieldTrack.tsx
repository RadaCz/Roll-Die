import { useI18n } from '../i18n';
import { displayCreature } from '../i18n/gameDisplay';
import type { Character } from '../types';
import { CombatIcon } from './combatIcons';
import {
  formatBeyondTrackDistanceFt,
  formatWizardSpeedFt,
} from '../character/wizardDisplay';
import { isPlayerCombatTurn, isReactionWindow, playerParalyzed } from './combatActions';
import { isBellWardenCombatant } from './bellWardenCombatant';
import { BATTLEFIELD_TRACK_MAX_FT, battlefieldLayout, battlefieldRangeCaption } from './combatBattlefield';
import { playerRetreatOpportunityAttackRisk, readCombatTactics } from './combatRange';

export function CombatBattlefieldTrack({ character }: { character: Character }) {
  const { t, locale } = useI18n();
  const tactics = readCombatTactics(character);
  const layout = battlefieldLayout(tactics);
  const meleeReachFt = tactics?.weapon_range?.normal_ft ?? 5;
  const inMelee = layout.distanceFt <= meleeReachFt;
  const foe = character.combatant?.name;
  const foeLabel = foe ? displayCreature(foe, locale) : t('Foe');
  const distanceLabel = formatWizardSpeedFt(layout.distanceFt, locale);
  const trackEndLabel = locale === 'cs' ? formatWizardSpeedFt(BATTLEFIELD_TRACK_MAX_FT, locale) : String(BATTLEFIELD_TRACK_MAX_FT);
  const fmtDist = (ft: number) => (locale === 'cs' ? formatWizardSpeedFt(ft, locale) : `${ft} ${t('ft.')}`);
  const showMovementLeft =
    tactics?.movement_remaining_ft != null
    && isPlayerCombatTurn(character)
    && !playerParalyzed(character)
    && !isReactionWindow(character);
  const movementLabel = showMovementLeft ? fmtDist(tactics!.movement_remaining_ft!) : null;
  const battlefieldAria = locale === 'cs'
    ? `Vzdálenost na bojišti: ${distanceLabel}${movementLabel ? `, zbývá pohybu ${movementLabel}` : ''}`
    : [
      t('Battlefield distance {distance} ft').replace('{distance}', String(layout.distanceFt)),
      movementLabel ? t('Movement left') + `: ${movementLabel}` : '',
    ].filter(Boolean).join('; ');

  const showMoveBand = layout.movementBandEndPercent > layout.movementBandStartPercent;
  const showOaRailHint =
    inMelee
    && showMovementLeft
    && !character.combat_flags?.disengaged
    && playerRetreatOpportunityAttackRisk(character, tactics);
  const disengagedSafe =
    inMelee
    && showMovementLeft
    && Boolean(character.combat_flags?.disengaged);
  const foeShockingGraspNoRx =
    inMelee
    && showMovementLeft
    && !disengagedSafe
    && !showOaRailHint
    && Boolean(character.combat_flags?.enemy_shocking_grasp_no_reactions);
  const foeReactionSpent =
    inMelee
    && showMovementLeft
    && !disengagedSafe
    && !showOaRailHint
    && !foeShockingGraspNoRx
    && Boolean(character.combat_flags?.enemy_reaction_used);
  const rangeCaption = battlefieldRangeCaption(tactics, inMelee, t);
  const rangeCaptionWarn =
    Boolean(tactics?.weapon_range?.can_attack)
    && Boolean(tactics?.weapon_range?.disadvantage_reason);
  const bellWarden = isBellWardenCombatant(character.combatant);
  const bellChorusMelee =
    bellWarden
    && inMelee
    && (character.combatant?.boss_phase ?? 1) >= 2;
  const bellWeaknessMelee =
    bellWarden
    && inMelee
    && Boolean(character.combat_flags?.bell_warden_weakness_advantage);
  return (
    <div
      className={`combat-battlefield${inMelee ? ' combat-battlefield-in-melee' : ' combat-battlefield-out-of-melee'}`}
      role="img"
      aria-label={battlefieldAria}
      data-testid="combat-battlefield-track"
      data-distance-ft={layout.distanceFt}
      data-in-melee={inMelee ? 'true' : 'false'}
      data-oa-risk={showOaRailHint ? 'true' : 'false'}
    >
      <div className="combat-battlefield-rail" aria-hidden="true">
        <span className="combat-battlefield-tick combat-battlefield-tick-start">0</span>
        <span className="combat-battlefield-tick combat-battlefield-tick-end">{trackEndLabel}</span>
        <span
          className="combat-battlefield-weapon-reach"
          style={{ width: `${layout.weaponReachPercent}%` }}
          title={locale === 'cs' ? `Dosah zbraně ~${meleeReachFt} stop` : `Weapon reach ~${meleeReachFt} ft`}
        />
        <span
          className="combat-battlefield-melee-line"
          style={{ left: `${layout.weaponReachPercent}%` }}
          aria-hidden="true"
        />
        {showOaRailHint ? (
          <span
            className="combat-battlefield-oa-hint"
            data-testid="combat-battlefield-oa-hint"
            style={{ left: `${layout.weaponReachPercent}%` }}
            title={t('Combat hint: step back can provoke an opportunity attack — Disengage first to retreat safely.')}
          >
            {t('Opportunity attack')}
          </span>
        ) : null}
        {disengagedSafe ? (
          <span
            className="combat-battlefield-oa-safe"
            data-testid="combat-battlefield-oa-safe"
            style={{ left: `${layout.weaponReachPercent}%` }}
            title={t('Combat hint: disengage active — retreat without provoking opportunity attacks.')}
          >
            {t('Disengage')}
          </span>
        ) : null}
        {foeShockingGraspNoRx ? (
          <span
            className="combat-battlefield-oa-safe combat-battlefield-foe-no-oa"
            data-testid="combat-battlefield-foe-no-reactions"
            style={{ left: `${layout.weaponReachPercent}%` }}
            title={t(
              'Combat hint: foe cannot take reactions until your next turn — step back is safe.',
            )}
          >
            {t('No reactions')}
          </span>
        ) : null}
        {foeReactionSpent ? (
          <span
            className="combat-battlefield-oa-safe combat-battlefield-foe-no-oa"
            data-testid="combat-battlefield-foe-reaction-spent"
            style={{ left: `${layout.weaponReachPercent}%` }}
            title={t(
              'Combat hint: foe already used its reaction this round — retreat without an opportunity attack.',
            )}
          >
            {t('Foe reaction spent')}
          </span>
        ) : null}
        {showMoveBand && (
          <span
            className="combat-battlefield-move-band"
            data-testid="combat-battlefield-move-band"
            data-band-start-pct={Math.round(layout.movementBandStartPercent)}
            data-band-end-pct={Math.round(layout.movementBandEndPercent)}
            style={{
              left: `${layout.movementBandStartPercent}%`,
              width: `${layout.movementBandEndPercent - layout.movementBandStartPercent}%`,
            }}
          />
        )}
        <span className="combat-battlefield-hero-token" title={character.name}>
          <CombatIcon name="defend" />
        </span>
        <span
          className="combat-battlefield-foe-token"
          style={{ left: `${layout.enemyPercent}%` }}
          title={foeLabel}
        >
          <CombatIcon name="attack" />
        </span>
        {layout.enemyBeyondTrack && (
          <span className="combat-battlefield-far-label">
            {formatBeyondTrackDistanceFt(BATTLEFIELD_TRACK_MAX_FT, locale)}
          </span>
        )}
      </div>
      <p className="combat-battlefield-caption">
        <span className="combat-battlefield-caption-you" title={character.name}>
          {t('You')}
        </span>
        <span className="combat-battlefield-distance">
          {t('Distance')}: <strong>{distanceLabel}</strong>
          {movementLabel ? (
            <span className="combat-battlefield-movement" data-testid="combat-battlefield-movement">
              {t('Movement left')}: <strong>{movementLabel}</strong>
            </span>
          ) : null}
          <em
            className={
              rangeCaptionWarn
                ? 'combat-battlefield-range-tag combat-battlefield-range-tag-warn'
                : 'combat-battlefield-range-tag'
            }
            data-testid="combat-battlefield-range-tag"
          >
            {rangeCaption}
          </em>
          {bellWeaknessMelee ? (
            <em
              className="combat-battlefield-range-tag combat-battlefield-range-tag-warn"
              data-testid="combat-battlefield-bell-weakness"
            >
              {t('Combat hint: weakness exposed — attacks have advantage this turn.')}
            </em>
          ) : null}
          {bellChorusMelee ? (
            <em
              className="combat-battlefield-range-tag combat-battlefield-range-tag-warn"
              data-testid="combat-battlefield-bell-chorus-melee"
            >
              {t('The Bell Chorus')}
            </em>
          ) : null}
        </span>
        <span className="combat-battlefield-caption-foe" title={foeLabel}>
          {foeLabel}
        </span>
      </p>
    </div>
  );
}