# E2E test suite audit (Playwright)

**Last updated:** 2026-12-24 19:03 UTC  
**Scope:** all `155` files under `frontend/e2e/*.spec.ts` + CI matrix suites in `.github/workflows/ci.yml` / `frontend/e2e/e2e-harness-config.mjs`.

## Verdict summary

| Verdict | Count | Action taken |
|---------|------:|--------------|
| good | 107 | No change (name/assertions match product path) |
| rename only | 44 | Plain-language filenames + harness/playwright/pytest/json refs |
| rewrite assertions | 4 | Title/width loops aligned with real asserts (#5a hub audit bar) |
| delete | 0 | None — no zero-signal duplicates removed this pass |

## Assertion rewrites (detail)

| File | Issue | Fix |
|------|-------|-----|
| `narrow-combat-character-visuals.spec.ts` | Titles claimed 320/375/430 but only set 375px | Loop all three widths on preview combat/character hierarchy |
| `fantasy-play-visuals.spec.ts` | Same width mismatch on cellar hierarchy | Loop `WIDTHS` for functional asserts; screenshots still opt-in |
| `home-hub-navigation.spec.ts` | Title promised all hub screens; body tests stream dedupe | Renamed test to match stream budget asserts |
| `inventory-gameplay.spec.ts` | Title said page reload; uses API shop/potion + UI refresh | Renamed test to match engine+fixture refresh path |

## CI shards (unchanged slugs)

`critical`, `journey-spine`, `journey-rogue`, `journey-fighter`, `journey-cleric`, `journey-wizard`, `journey-alt`, `regression-combat`, `regression-open-intent`, `regression-class-slices`, `regression-coupling-smoke`, `responsive`, `visual`, `extended` — paths updated inside harness; matrix labels in `ci.yml` unchanged.

## Full inventory

| test name | claims | actually tests | verdict |
|-----------|--------|----------------|---------|
| `action-retry-clarify.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots | **rename only** |
| `adventure-chronicle-visuals.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; engine/API state; opt-in screenshots | **rename only** |
| `altar-moral-aftermath-ui.spec.ts` | Respect branch: shrine → Market pilgrim charity via UI | Mini App UI + persistence; engine/API state; opt-in screenshots | **rename only** |
| `background-features.spec.ts` | Acolyte shelter and Criminal contact set engine flags | engine/API state | **good** |
| `bandit-camp-open-intent.spec.ts` | Phase 3A: Bandit free-text → engine evidence → Caldus reaction → reload | Mini App UI + persistence | **rename only** |
| `bandit-camp-skill.spec.ts` | Bandit Camp: legal travel and stealth earns ledger evidence | engine/API state | **good** |
| `bandit-fighter-deception-agency-ui.spec.ts` | Bandit Camp: fighter with Deception gets bluff coaching, not Intimidation default | Mini App UI + persistence; engine/API state | **good** |
| `bandit-ledger-payoff.spec.ts` | ledger chip at shrine sets vault briefing flag | Mini App UI + persistence; engine/API state | **good** |
| `bandit-mercy-nib-continuity.spec.ts` | Bandit mercy shapes Market and Shrine ScenePackage after travel + reload | engine/API state | **good** |
| `bandit-moral-aftermath-ui.spec.ts` | Help branch: camp decision → Market fence tip → green-hand lore via UI | Mini App UI + persistence; engine/API state; opt-in screenshots | **rename only** |
| `bandit-soldier-rank-free-text-ui.spec.ts` | Bandit Camp: soldier rank free text then sneak earns evidence at layout DC | Mini App UI + persistence; engine/API state | **good** |
| `bard-vicious-mockery.spec.ts` | Bard Vicious Mockery shows disadvantage chip on a failed save | Mini App UI + persistence | **good** |
| `bell-quest-natural-language.spec.ts` | natural language: Caldus bell quest through Nib acquisition | Mini App UI + persistence | **rename only** |
| `bell-warden-ui.spec.ts` | Bell Warden UI — fighter kit (Second Wind / Action Surge + Attack) | Mini App UI + persistence | **good** |
| `cellar-open-intent-ui.spec.ts` | Open Intent M1.3: Czech listen/force/observe + narration playpass | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `cellar-panel-discovery.spec.ts` | cellar survey discovers panel then exposes panel actions | Mini App UI + persistence | **rename only** |
| `cellar-panel-puzzle.spec.ts` | cellar panel: discover → force open → persist → travel to corridor | Mini App UI + persistence | **good** |
| `chapter-one-alternate-path.spec.ts` | UI alternate: mercy green-hand social success through chapter_one_complete | Mini App UI + persistence; engine/API state | **good** |
| `chapter-one-cleric-bind-ui.spec.ts` | Chapter One closure: cleric Green Hand spine → Echo Ward bind → shrine charm payoff | Mini App UI + persistence | **rename only** |
| `chapter-one-cleric-fight-ui.spec.ts` | Chapter One closure: cleric Green Hand spine → Echo Ward fight → Caldus steel + brass dust economy | Mini App UI + persistence | **rename only** |
| `chapter-one-cleric-silence-ui.spec.ts` | Chapter One closure: cleric Green Hand spine → Echo Ward silence → Caldus dark + brass dust economy | Mini App UI + persistence | **rename only** |
| `chapter-one-complete-ui.spec.ts` | UI journey: fresh character to chapter_one_complete | gameplay/UI per spec body | **good** |
| `chapter-one-quest.spec.ts` | UI bell quest: map travel, Caldus/Nib, vault unlock (no engine boss) | Mini App UI + persistence | **good** |
| `chapter-one-rogue-entry-ui.spec.ts` | Chapter One closure: UI Green Hand spine → Echo Ward accept → crypt bind (no post-coda seed) | Mini App UI + persistence | **rename only** |
| `chapter-one-rogue-fight-ui.spec.ts` | Chapter One closure: UI Green Hand spine → Echo Ward fight → Caldus steel + brass dust economy | Mini App UI + persistence | **rename only** |
| `chapter-one-rogue-silence-ui.spec.ts` | Chapter One closure: UI Green Hand spine → Echo Ward silence → Caldus dark + brass dust economy | Mini App UI + persistence | **rename only** |
| `chapter-one-same-hero-ui.spec.ts` | continuous same hero: UI Chapter One → Green Hand → Echo Ward bind → continue | engine/API state | **rename only** |
| `chapter-one-spine-ui.spec.ts` | Chapter One spine: crypt, captive, Bell Warden, Caldus echo | Mini App UI + persistence; engine/API state; opt-in screenshots | **good** |
| `chapter-one-stage-cellar-ui.spec.ts` | Alpha stage A: cellar Play UI after free-text inspect (real state) | Mini App UI + persistence; opt-in screenshots | **rename only** |
| `chapter-one-stage-finale-ui.spec.ts` | Alpha stage C: Vault descent → Bell Warden → chapter complete (real state) | Mini App UI + persistence; opt-in screenshots | **rename only** |
| `chapter-one-stage-market-ui.spec.ts` | Alpha stage B: Market NPCs + altar moral → vault unlock (real state) | Mini App UI + persistence; opt-in screenshots | **rename only** |
| `chapter-one-wizard-bind-ui.spec.ts` | Chapter One closure: wizard Green Hand spine → Echo Ward bind → shrine charm payoff | Mini App UI + persistence | **rename only** |
| `chapter-one-wizard-fight-ui.spec.ts` | Chapter One closure: wizard Green Hand spine → Echo Ward fight → Caldus steel + brass dust economy | Mini App UI + persistence | **rename only** |
| `chapter-one-wizard-silence-ui.spec.ts` | Chapter One closure: wizard Green Hand spine → Echo Ward silence → Caldus dark + brass dust economy | Mini App UI + persistence | **rename only** |
| `character-creation-wizard.spec.ts` | manual step-by-step creation persists on character sheet after reload | Mini App UI + persistence | **good** |
| `character-sheet-before-snapshot.spec.ts` | baseline character sheet 375px (db01a21) | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `character-sheet-detail-screenshots.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `character-sheet-level-cap.spec.ts` | AC18-1 level cap shows Czech chapter lock sentence | Mini App UI + persistence | **rename only** |
| `character-sheet-pr-screenshots.spec.ts` | PR screenshot after character 375px at level cap | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `character-sheet-screenshots.spec.ts` | AC18-1 character sheet 375px | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `character-spell-screenshots.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `character-to-adventure.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence | **good** |
| `class-identity.spec.ts` | Sprint 21 class identity — engine outcomes & reload | engine/API state | **good** |
| `cleric-bless.spec.ts` | Cleric Bless shows its bonus, and reload keeps concentration | Mini App UI + persistence | **good** |
| `cleric-channel-divinity.spec.ts` | Sprint 36 — Cleric Preserve Life, Turn Undead, rest & idempotency | engine/API state | **good** |
| `cleric-channel-finish.spec.ts` | Cleric primary: Channel Turn Undead + Sacred Flame through chapter_one_complete | Mini App UI + persistence | **good** |
| `cleric-cure-wounds.spec.ts` | Cleric Cure Wounds names the healing, and reload keeps the spent slot | Mini App UI + persistence; engine/API state | **good** |
| `cleric-echo-ward-bind-ui.spec.ts` | Cleric Echo Ward: accept → crypt → bind with Guidance disarm (no shadow flake) | Mini App UI + persistence | **good** |
| `cleric-inflict-wounds.spec.ts` | Cleric creation keeps Inflict Wounds and combat casts it | Mini App UI + persistence; engine/API state | **good** |
| `cleric-sacred-flame-shadow.spec.ts` | Cleric: Sacred Flame exploits the crypt shadow, reload | Mini App UI + persistence | **good** |
| `cleric-spare-the-dying.spec.ts` | Spare the Dying names that it does nothing while you are standing | Mini App UI + persistence | **good** |
| `combat-action-economy.spec.ts` | Sprint 25 — bonus then action economy & reload | engine/API state | **good** |
| `combat-exploration-continuity.spec.ts` | explore → combat → exit → scene context + chips survive reload | Mini App UI + persistence | **good** |
| `combat-flee-failed-turn.spec.ts` | Schválená pravidla §3 — neúspěšný útěk, hráč dál jedná | engine/API state | **good** |
| `combat-paralyzed-screenshots.spec.ts` | paralyzed Continue sends end turn | Mini App UI + persistence; opt-in screenshots | **good** |
| `combat-pr3-visuals.spec.ts` | AC16-3 victory overlay 320px | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `combat-reactions.spec.ts` | disengage then step back avoids opportunity attack | Mini App UI + persistence; engine/API state | **good** |
| `combat-result-card-screenshots.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **good** |
| `combat-spell-range-screenshots.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `combat-sprint-screenshots.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **good** |
| `combat-sprint.spec.ts` | universal Sprint via API — fighter, cleric, wizard | engine/API state | **good** |
| `combat-text-batch-2-screenshots.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **good** |
| `combat-tiles-320-screenshots.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots | **good** |
| `combat-tiles-320.spec.ts` | combat tiles 320px layout — hubs, movement nowrap, attack height, deck denial | Mini App UI + persistence | **good** |
| `combat-ui-class-mandate.spec.ts` | fighter attacks through main combat deck | Mini App UI + persistence | **good** |
| `combat-ui-resolve.spec.ts` | UI combat driver: explore encounter, close distance, finish via deck | Mini App UI + persistence | **good** |
| `combat-units-metres-screenshots.spec.ts` | combat units metres paralyzed 375px (no movement row) | Mini App UI + persistence; opt-in screenshots | **good** |
| `combat-units-metres.spec.ts` | cs combat UI shows kobold at 18 m and updates after Advance | Mini App UI + persistence | **good** |
| `combat-v2-visuals.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `continue-map-quests-nav.spec.ts` | after create, Overview Continue plus Map and Quests replace prior screen | Mini App UI + persistence; opt-in screenshots | **good** |
| `corridor-cleric-stalker-light-ui.spec.ts` | Sunken Corridor: cleric casts Light on stalker via chip — trail, journal, reload | Mini App UI + persistence; engine/API state | **good** |
| `corridor-folk-hero-hospitality-free-text-ui.spec.ts` | Sunken Corridor: folk hero Czech free text unlocks Mara warning | Mini App UI + persistence | **good** |
| `corridor-open-intent.spec.ts` | Corridor: natural Czech listen maps to waterway danger discovery | engine/API state | **good** |
| `corridor-wizard-typed-light-ui.spec.ts` | Sunken Corridor: wizard typed Czech Light reveals stalker — CS journal, reload | Mini App UI + persistence; engine/API state | **good** |
| `crypt-open-intent.spec.ts` | Crypt: natural Czech inspect maps to sarcophagus discovery | engine/API state | **good** |
| `defeat-recovery.spec.ts` | defeat recovery: fallen modal, revive, positive HP, playable UI | Mini App UI + persistence | **rename only** |
| `deployed-app-health.spec.ts` | public health and readiness | Mini App UI + persistence (local/opt-in tier — not CI matrix gate) | **rename only** |
| `echo-charm-consequence-ui.spec.ts` | Echo charm payoff: seed → pilgrim chain → Quest chronicle | Mini App UI + persistence | **good** |
| `echo-fight-consequence-ui.spec.ts` | Echo fight payoff: seed → steel stakes → Quest chronicle brass lead | Mini App UI + persistence | **good** |
| `echo-shard-warden-advantage.spec.ts` | Echo shard vault spend shows Warden first-attack advantage in beats | Mini App UI + persistence | **good** |
| `echo-silence-consequence-ui.spec.ts` | Echo silence payoff: seed → mute stakes → Quest chronicle brass lead | Mini App UI + persistence | **good** |
| `echo-ward-campaign-ui.spec.ts` | Echo Ward offered: accept → crypt → bind aftermath (no Green Hand marathon) | Mini App UI + persistence | **good** |
| `echo-ward-fight-ui.spec.ts` | Echo Ward: accept → crypt → fight shadow → muted brass dust in pack | Mini App UI + persistence | **good** |
| `echo-ward-silence-ui.spec.ts` | Echo Ward: accept → crypt → silence → muted brass dust in pack | Mini App UI + persistence | **good** |
| `fantasy-hub-feel.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots | **good** |
| `fantasy-play-visuals.spec.ts` | (no test() title — describe/fixture only) | static preview HTML; opt-in screenshots | **rewrite assertions** |
| `fighter-dueling-finish.spec.ts` | Fighter primary: Dueling, Second Wind, Action Surge through chapter_one_complete | Mini App UI + persistence | **good** |
| `fighter-second-wind-shadow.spec.ts` | Fighter: Second Wind recovers the hit the crypt shadow landed, reload | Mini App UI + persistence | **good** |
| `first-session-npc-chain.spec.ts` | living first session: cellar → Mara → Caldus → Nib → consequence on return | Mini App UI + persistence; engine/API state | **rename only** |
| `first-session.spec.ts` | first session: create → overview → travel chip → Caldus → explore | Mini App UI + persistence | **good** |
| `ghoul-paralysis-combat.spec.ts` | ghoul paralyzing claws apply paralysis through real combat and UI | Mini App UI + persistence | **good** |
| `green-crafted-imbue.spec.ts` | A green-crafted longsword takes magic weapon when the player says so | Mini App UI + persistence | **good** |
| `green-hand-adventure-ui.spec.ts` | Green Hand: UI chips through Echo bind to Mara pilgrim pier | Mini App UI + persistence | **good** |
| `home-hub-navigation.spec.ts` | travel stream posts dedupe on corridor return without excess /actions/stream 200s | Mini App UI + persistence | **rewrite assertions** |
| `inventory-equip.spec.ts` | character inventory shows wielded weapon without redundant equip action | Mini App UI + persistence | **good** |
| `inventory-gameplay.spec.ts` | inventory hub: unequip AC, shop potion heals via API, journal visible after UI refresh | Mini App UI + persistence; engine/API state | **rewrite assertions** |
| `level-progression.spec.ts` | fighter levels through real combat, uses Action Surge, persists after reload | Mini App UI + persistence; engine/API state | **good** |
| `locale.spec.ts` | switches to Czech UI and patches narration language | Mini App UI + persistence | **good** |
| `location-creation-screenshots.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `mara-corridor-open-intent-api.spec.ts` | Sunken Corridor: natural Czech ask Mara warns about waterway | engine/API state | **rename only** |
| `mara-corridor-open-intent-ui.spec.ts` | Phase 3 UI: Mara CS/EN composer talk + clarify + reload | Mini App UI + persistence; opt-in screenshots | **rename only** |
| `market-criminal-contact-free-text-ui.spec.ts` | Goblin Market: criminal Czech free text unlocks bell rumor | Mini App UI + persistence | **good** |
| `market-open-intent.spec.ts` | Market: natural Czech ask-bell maps to Nib quest step | Mini App UI + persistence; engine/API state | **good** |
| `market-sell-ui.spec.ts` | Market: sell healing potion chip survives page reload | Mini App UI + persistence; engine/API state | **good** |
| `mini-app-adventure-turn.spec.ts` | requires Telegram initData outside Telegram | Mini App UI + persistence | **rename only** |
| `mobile-play-ia-gaps.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence | **good** |
| `mobile-text-first.spec.ts` | keeps the composer visible when the action field is focused (keyboard proxy) | Mini App UI + persistence | **good** |
| `mobile-viewports.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence | **good** |
| `narrow-combat-character-visuals.spec.ts` | (no test() title — describe/fixture only) | static preview HTML; opt-in screenshots | **rewrite assertions** |
| `narrow-first-session-ui.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots | **rename only** |
| `nib-discount-chronicle.spec.ts` | Nib discount bargain, potion purchase, and Quest Chronicle stay consistent | Mini App UI + persistence; engine/API state | **rename only** |
| `nib-ledger-bargain.spec.ts` | Nib ledger gold compensation chip resolves once | Mini App UI + persistence | **good** |
| `play-layout.spec.ts` | Character inventory remains reachable after reload on mobile widths | Mini App UI + persistence; opt-in screenshots | **good** |
| `racial-traits-four-races.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence | **good** |
| `reactive-spellcasting.spec.ts` | wizard Shield is reaction-only outside combat window | gameplay/UI per spec body | **good** |
| `river-hermit-discovery-free-text-ui.spec.ts` | Underground River: hermit Czech free text unlocks ferry revelation | Mini App UI + persistence | **good** |
| `river-open-intent.spec.ts` | River: natural Czech inspect maps to ferry clue flag | Mini App UI + persistence; engine/API state; opt-in screenshots | **good** |
| `rogue-cunning-action.spec.ts` | Sprint 36 — Rogue Cunning Action Dash, Disengage, Hide | engine/API state | **good** |
| `rogue-dismantle-dagger.spec.ts` | Rogue: dismantle the spare dagger, one white shard cannot fuse, reload | Mini App UI + persistence | **good** |
| `rogue-dismantle-from-pack.spec.ts` | Rogue dismantles the spare dagger from the pack, and reload keeps the white shard | Mini App UI + persistence | **good** |
| `rogue-fighter-echo-ward-bind-ui.spec.ts` | Rogue Echo Ward: thieves\ | Mini App UI + persistence | **good** |
| `rogue-five-white-fuse.spec.ts` | Rogue: spare kit, market handaxe, and crypt spear fuse into one green, reload | Mini App UI + persistence | **good** |
| `rogue-hide-shadow.spec.ts` | Rogue: Hide against the crypt shadow sets up Sneak Attack, reload | Mini App UI + persistence | **good** |
| `rogue-put-away-shortsword.spec.ts` | Put away the shortsword sheathes it, and reload keeps empty hands | Mini App UI + persistence | **good** |
| `rogue-sheathe-from-pack.spec.ts` | Rogue sheathes the shortsword from the pack, and reload keeps empty hands | Mini App UI + persistence | **good** |
| `rogue-sheathe-shortsword.spec.ts` | Rogue sheathes the shortsword, reload keeps empty hands, then draws it | Mini App UI + persistence | **good** |
| `rogue-sneak-attack-shadow.spec.ts` | Rogue: Sneak Attack lands after Hide on the crypt shadow, reload | Mini App UI + persistence | **good** |
| `rogue-spark-imbue.spec.ts` | Rogue primary: craft through chapter_one_complete, Caldus report, reload | Mini App UI + persistence | **good** |
| `rogue-unarmed-strike.spec.ts` | Sheathed rogue swing names the unarmed strike, and reload keeps empty hands | Mini App UI + persistence | **good** |
| `saving-throw-combat.spec.ts` | vault falling stones trigger a dexterity saving throw in the journal | Mini App UI + persistence; engine/API state | **good** |
| `shrine-acolyte-shelter-free-text-ui.spec.ts` | Shrine: acolyte Czech free text unlocks sanctuary lore | Mini App UI + persistence | **good** |
| `spell-picker-mobile-layout.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence | **rename only** |
| `spell-save-combat.spec.ts` | wizard Burning Hands shows monster saving throw and reduced HP | Mini App UI + persistence; engine/API state | **good** |
| `spellcasting-gameplay.spec.ts` | cleric Bless sets concentration via API | engine/API state | **good** |
| `spellcasting-integrity.spec.ts` | fighter cast attempt does not spend resources | engine/API state | **good** |
| `telegram-webview-resume.spec.ts` | kill simulation: about:blank return keeps hero, location, and journal state | Mini App UI + persistence | **good** |
| `ui-text-batch-screenshots.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `vault-captive-pit-ui.spec.ts` | Free captive: Pit shows scribe chalk consequence + reload keeps it | Mini App UI + persistence; engine/API state; opt-in screenshots | **rename only** |
| `vault-open-intent.spec.ts` | Vault: natural Czech free-prisoner after hazard maps to mercy flag | engine/API state | **good** |
| `vault-sage-research-free-text-ui.spec.ts` | Vault of Echoes: sage Czech free text unlocks Warden toll lore | Mini App UI + persistence | **good** |
| `visual-baseline.spec.ts` | hub and wizard layout | Mini App UI + persistence; opt-in screenshots | **good** |
| `white-shard-fuse-from-pack.spec.ts` | Five white shards fuse from the pack card, and reload keeps the green shard | Mini App UI + persistence | **good** |
| `white-shard-fuse.spec.ts` | Five white shards fuse into one green shard when the player says so | Mini App UI + persistence | **good** |
| `wizard-acid-splash.spec.ts` | Wizard Acid Splash shows adjacent foe splash chip | Mini App UI + persistence | **good** |
| `wizard-cantrip-finish.spec.ts` | Wizard primary: Fire Bolt cantrip floor through chapter_one_complete | Mini App UI + persistence; opt-in screenshots | **good** |
| `wizard-chill-touch.spec.ts` | Wizard Chill Touch shows healing block chip on a surviving hit | Mini App UI + persistence | **good** |
| `wizard-creation-mobile-layout.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence | **rename only** |
| `wizard-creation-screenshots.spec.ts` | (no test() title — describe/fixture only) | Mini App UI + persistence; opt-in screenshots (local/opt-in tier — not CI matrix gate) | **rename only** |
| `wizard-echo-ward-bind-ui.spec.ts` | Wizard Echo Ward: accept → crypt → bind with Mage Hand disarm (no shadow flake) | Mini App UI + persistence | **good** |
| `wizard-light.spec.ts` | Wizard Light names the Perception advantage, and reload keeps it | Mini App UI + persistence | **good** |
| `wizard-mage-armor.spec.ts` | Wizard Mage Armor shows the new AC, and reload keeps it | Mini App UI + persistence | **good** |
| `wizard-ray-of-frost.spec.ts` | Wizard creation keeps Ray of Frost and combat casts it | Mini App UI + persistence | **good** |
| `wizard-shocking-grasp-metal.spec.ts` | Wizard Shocking Grasp shows metal armor advantage chip | Mini App UI + persistence | **good** |
| `wizard-sleep.spec.ts` | Wizard creation keeps Sleep and combat casts it | Mini App UI + persistence | **good** |
| `wizard-true-strike.spec.ts` | Wizard True Strike names next-turn advantage and reload keeps concentration | Mini App UI + persistence | **good** |
