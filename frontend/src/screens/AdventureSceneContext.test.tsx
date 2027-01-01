import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LocaleProvider } from '../i18n';
import { characterStub } from '../test/characterStub';
import type { ScenePackage } from '../types';
import { AdventureSceneContext } from './AdventureSceneContext';
import { AdventureScreen } from './AdventureScreen';
import type { PlayScreenProps } from './sharedPlayUI';

function renderCs(ui: ReactElement) {
  localStorage.setItem('app_locale', 'cs');
  return render(<LocaleProvider>{ui}</LocaleProvider>);
}

afterEach(() => cleanup());

function shrinePkg(): ScenePackage {
  return {
    schema_version: 1,
    content_version: 'chapter_one_v1',
    scene_id: 'the_shrine_of_the_forgotten.default',
    location_id: 'The Shrine of the Forgotten',
    description_facts: ['Caldus waits by the cracked altar, listening for news of the stolen shrine bell.'],
    npcs_present: [
      {
        npc_id: 'caldus',
        display_name: 'Caldus',
        role: 'caretaker',
        talk_available: true,
        talk_action_hint: 'talk to Caldus about the shrine bell',
      },
    ],
    objects: [],
    interactions: [
      {
        interaction_id: 'shrine.talk_caldus_bell',
        label: 'Talk to Caldus about the bell',
        category: 'quest',
        suggested_action_text: 'talk to Caldus about the shrine bell',
      },
    ],
    clues: [],
    quest_context: { main_quest_step_id: 'bell_quest_accepted' },
    risks: [],
    ui_suggestions: [],
  };
}

function cellarPkg(): ScenePackage {
  return {
    schema_version: 1,
    content_version: 'chapter_one_v1',
    scene_id: 'the_whispering_cellar.default',
    location_id: 'The Whispering Cellar',
    description_facts: ['Damp stone and a sealed panel wait in the dark.'],
    npcs_present: [],
    objects: [
      {
        object_id: 'cellar_stone_panel',
        label: 'Stone panel',
        state: 'sealed',
        inspectable: true,
      },
    ],
    interactions: [
      {
        interaction_id: 'cellar.inspect_panel',
        label: 'Inspect the stone panel',
        category: 'explore',
        suggested_action_text: 'inspect the stone panel',
      },
    ],
    clues: [],
    quest_context: { main_quest_step_id: 'bell_quest_accepted' },
    risks: [
      {
        risk_id: 'cellar_panel_noise',
        summary: 'Forcing the panel may draw attention from deeper tunnels.',
      },
    ],
    ui_suggestions: [],
  };
}

describe('AdventureSceneContext', () => {
  it('shows translated Nib choices and lets the player choose an approach', () => {
    const onAction = vi.fn();
    const packageForMarket: ScenePackage = {
      ...shrinePkg(),
      scene_id: 'the_goblin_market.default',
      location_id: 'The Goblin Market',
      description_facts: ['Nib waits behind the counter.'],
      npcs_present: [
        {
          npc_id: 'nib',
          display_name: 'Nib',
          role: 'trader',
          talk_available: true,
          talk_action_hint: 'ask Nib about the shrine bell; persuade',
        },
      ],
      interactions: [
        {
          interaction_id: 'market.ask_nib_bell',
          label: 'Persuade Nib',
          category: 'quest',
          suggested_action_text: 'ask Nib about the shrine bell; persuade',
          outcomes_summary: 'Persuasion vs DC 12; one attempt. Failure leaves the bell here, but proof and other approaches remain.',
        },
        {
          interaction_id: 'market.bluff_nib_bell',
          label: 'Bluff Nib',
          category: 'talk',
          suggested_action_text: 'ask Nib about the shrine bell; bluff',
          outcomes_summary: 'Deception vs DC 12; one attempt. A failed bluff costs any later ledger bargain with Nib.',
        },
        {
          interaction_id: 'market.ledger_trade_bell',
          label: 'Trade the bandit ledger for the shrine bell',
          category: 'talk',
          suggested_action_text: 'trade the Shrine goods ledger to Nib for the shrine bell',
          outcomes_summary: 'No roll: Nib gives you the bell, but keeps the ledger Caldus could study for Bell Chorus preparation.',
        },
      ],
    };
    const character = characterStub({
      id: 'market-choice-ui',
      name: 'Hero',
      character_class: 'rogue',
      location: 'The Goblin Market',
      quest_flags: { bell_quest_accepted: true },
      scene_package: packageForMarket,
    });

    renderCs(<AdventureSceneContext character={character} onAction={onAction} />);

    const approaches = screen.getByTestId('scene-context-approaches');
    expect(approaches).toHaveAccessibleName('Možnosti postupu');
    expect(approaches).toHaveTextContent('Přesvědčit Niba');
    expect(approaches).toHaveTextContent(/Přesvědčování proti SO 12; jeden pokus/i);
    expect(approaches).toHaveTextContent('Obelhat Niba');
    expect(approaches).toHaveTextContent(/zruší možnost pozdější dohody/i);
    expect(approaches).toHaveTextContent('Vyměnit banditskou účetní knihu za chrámový zvon');
    expect(approaches).toHaveTextContent(/Bez hodu.*Caldus/i);
    expect(approaches).not.toHaveTextContent(/Persuasion|Deception|\bDC\b/);

    fireEvent.click(screen.getByTestId('scene-approach-market.bluff_nib_bell'));
    expect(onAction).toHaveBeenCalledWith('ask Nib about the shrine bell; bluff', 'market.bluff_nib_bell');
  });

  it('localizes the next campaign handoff and keeps it actionable', () => {
    const onAction = vi.fn();
    const character = characterStub({
      id: 'echo-route-ui',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Shrine of the Forgotten',
      scene_package: {
        ...shrinePkg(),
        interactions: [
          {
            interaction_id: 'shrine.travel_echo_ward_corridor',
            label: 'Set out for the Echo Ward (corridor)',
            category: 'travel',
            suggested_action_text: 'travel to The Sunken Corridor',
            outcomes_summary: 'Reach the Forgotten Crypt via the Sunken Corridor and Underground River.',
          },
        ],
      },
    });

    renderCs(<AdventureSceneContext character={character} onAction={onAction} />);

    const approaches = screen.getByTestId('scene-context-approaches');
    expect(approaches).toHaveTextContent('Vyrazit k Ozvěnové stráži chodbou');
    expect(approaches).toHaveTextContent(/Dojdi do Zapomenuté krypty přes Potopenou chodbu/i);
    expect(approaches).not.toHaveTextContent(/Set out|Reach the Forgotten|Sunken Corridor|Underground River/);
    fireEvent.click(screen.getByTestId('scene-approach-shrine.travel_echo_ward_corridor'));
    expect(onAction).toHaveBeenCalledWith('travel to The Sunken Corridor', 'shrine.travel_echo_ward_corridor');
  });

  it('auto-opens place furniture after arrive so Inspect is not buried', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Whispering Cellar',
      scene_package: cellarPkg(),
    });

    renderCs(
      <AdventureSceneContext
        character={character}
        onAction={vi.fn()}
      />,
    );

    const root = screen.getByTestId('adventure-scene-context');
    expect(root).toHaveClass('is-open');
    expect(screen.getByTestId('play-situation-title')).toHaveTextContent(/Stone panel|Kamenná deska/i);
    expect(screen.getByRole('button', { name: /Inspect|Prozkoumat/i })).toBeInTheDocument();
  });

  it('localizes authored wall-carving object labels in the scene context', () => {
    const character = characterStub({
      id: 'bell-warden-carving-cs',
      name: 'Hero',
      character_class: 'fighter',
      location: "The Bell Warden's Pit",
      scene_package: {
        ...shrinePkg(),
        scene_id: 'the_bell_wardens_pit.default',
        location_id: "The Bell Warden's Pit",
        description_facts: ["The wall carving still warns: the Warden keeps tolls even in death."],
        objects: [{
          object_id: 'bell_warden_carving',
          label: 'Wall carving: Warden keeps tolls',
          state: 'carved',
          inspectable: true,
        }],
        interactions: [],
      },
    });

    renderCs(<AdventureSceneContext character={character} />);

    const context = screen.getByTestId('adventure-scene-context');
    expect(context).toHaveTextContent('Rytina na stěně: Strážce vybírá mýto');
    expect(context).not.toHaveTextContent('Wall carving: Warden keeps tolls');
  });

  it('localizes corridor brass-token focal title and silt state for CS', () => {
    const character = characterStub({
      id: 'corridor-brass-cs',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Sunken Corridor',
      scene_package: {
        ...cellarPkg(),
        scene_id: 'the_sunken_corridor.default',
        location_id: 'The Sunken Corridor',
        description_facts: [
          'Mara, a lantern-bearing scavenger, warns that something follows the waterway.',
        ],
        objects: [
          {
            object_id: 'corridor_broken_moon_brass_token',
            label: 'Brass token stamped with a broken moon',
            state: 'silt',
            inspectable: true,
          },
        ],
        interactions: [
          {
            interaction_id: 'corridor.inspect_brass_token',
            label: 'Study the brass token in the silt',
            category: 'inspect',
            suggested_action_text: 'inspect the brass token in the silt',
          },
        ],
        npcs_present: [],
        risks: [],
      },
    });

    renderCs(<AdventureSceneContext character={character} onAction={vi.fn()} />);

    const title = screen.getByTestId('play-situation-title');
    expect(title).toHaveTextContent(/mosazný žeton/i);
    expect(title).toHaveTextContent(/bahno/i);
    expect(title).not.toHaveTextContent(/Brass token stamped/i);
    expect(title).not.toHaveTextContent(/\bsilt\b/i);
    const inspect = screen.getByRole('button', { name: /^Prozkoumat$/i });
    expect(inspect).toHaveAttribute('data-action', 'inspect the brass token in the silt');
  });

  it('shows the post-Echo waterway choices in Czech without leaking engine prose', () => {
    const character = characterStub({
      id: 'corridor-waterway-cs',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Sunken Corridor',
      quest_flags: {
        green_hand_campaign_complete: true,
        echo_ward_complete: true,
        waterway_river_ledger_closed: true,
        waterway_pilgrim_watch_named: true,
        waterway_brass_invent_scheme_done: true,
        waterway_market_gossip_sealed: true,
        waterway_silt_breach_complete: true,
        waterway_ferry_quiet_standing_acknowledged: true,
        waterway_ferry_rumormonger_stung: true,
      },
      scene_package: {
        ...cellarPkg(),
        scene_id: 'the_sunken_corridor.waterway-coda',
        location_id: 'The Sunken Corridor',
        interactions: [
          {
            interaction_id: 'corridor.pilgrim_watch_patrol',
            label: 'Walk the pilgrim watch',
            category: 'explore',
            suggested_action_text: 'walk the pilgrim watch in the corridor',
            outcomes_summary: 'Survival reads wet chalk and runner gossip — story XP and scrap gold; bind-path heroes may still ask Mara about the pier.',
          },
          {
            interaction_id: 'corridor.ask_mara_pilgrim_pier',
            label: 'Ask Mara about the pilgrim pier',
            category: 'talk',
            suggested_action_text: 'ask Mara about the pilgrim pier',
            outcomes_summary: 'Mara names the low chalk ferry approach — softer Athletics on the river chain.',
          },
          {
            interaction_id: 'corridor.ask_mara_pilgrims_fear',
            label: 'Ask Mara what pilgrims still fear',
            category: 'talk',
            suggested_action_text: 'ask Mara what pilgrims still fear on the shrine road',
            outcomes_summary: 'Class skill (Religion / Insight / Persuasion / Arcana) names pilgrim fear — success sets campaign recall and eases post-coda river scout DC by 1.',
          },
          {
            interaction_id: 'corridor.mara_brief_silt_breach',
            label: 'Ask Mara about the ferry claws',
            category: 'talk',
            suggested_action_text: 'ask Mara about the kobold claws on the ferry chain',
            outcomes_summary: 'Marks the tunnel mouth on your river scout.',
          },
          {
            interaction_id: 'corridor.travel_underground_river',
            label: 'Travel to the Underground River',
            category: 'travel',
            suggested_action_text: 'travel to The Underground River',
            outcomes_summary: 'Meet the brass scavengers in the silt crate.',
          },
          {
            interaction_id: 'corridor.follow_tracks_to_shrine',
            label: 'Follow the wet tracks to the shrine',
            category: 'travel',
            suggested_action_text: 'travel to The Shrine of the Forgotten',
            outcomes_summary: 'The logged footprints climb under the shrine doors.',
          },
          {
            interaction_id: 'corridor.follow_waterway',
            label: 'Follow the waterway to the Underground River',
            category: 'travel',
            suggested_action_text: 'travel to The Underground River',
            outcomes_summary: "Follow Mara's warning downstream to the broken ferry.",
          },
        ],
      },
    });

    renderCs(<AdventureSceneContext character={character} onAction={vi.fn()} />);

    const approaches = screen.getByTestId('scene-context-approaches');
    expect(approaches).toHaveTextContent('Projdi poutnickou hlídku');
    expect(approaches).toHaveTextContent('Zeptat se Mary na Poutní molo');
    expect(approaches).toHaveTextContent('Zeptat se Mary, čeho se poutníci pořád bojí');
    expect(approaches).toHaveTextContent('Zeptej se Mary na přívozní drápy');
    expect(approaches).toHaveTextContent('Vydat se k Podzemní řece');
    expect(approaches).toHaveTextContent(/mokrou křídu|křídovou cestu|poutnický strach|ústí tunelu|sběrači mosazi|rozbitému přívozu/i);
    expect(approaches).not.toHaveTextContent(/Survival|Athletics|Religion|Insight|Persuasion|Arcana|story XP|scrap gold|Travel to/i);
  });

  it('shows localized cellar costs before choosing an approach', () => {
    const onAction = vi.fn();
    const pkg = cellarPkg();
    pkg.interactions = [
      {
        interaction_id: 'cellar.panel_force',
        label: 'Force the stone panel',
        category: 'manipulate',
        suggested_action_text: 'force open the stone panel',
        outcomes_summary: 'Athletics DC 14. A miss spends this approach; forcing it may attract a threat on your next explore.',
      },
      {
        interaction_id: 'cellar.panel_dex',
        label: 'Work the panel mechanism',
        category: 'manipulate',
        suggested_action_text: 'work the panel mechanism',
        outcomes_summary: 'Dexterity DC 12. A miss spends this approach; success opens the panel quietly.',
      },
      {
        interaction_id: 'cellar.inspect_panel',
        label: 'Inspect the stone panel',
        category: 'inspect',
        suggested_action_text: 'inspect the stone panel',
        outcomes_summary: 'Optional study — class approaches already work on the sealed panel.',
      },
    ];
    pkg.risks = [{
      risk_id: 'cellar_panel_noise',
      summary: 'One try per approach. A miss spends this approach; noise may draw a threat. Survey to find a way in without a roll.',
    }];
    const character = characterStub({
      id: 'cellar-choice-readout',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Whispering Cellar',
      scene_package: pkg,
    });

    renderCs(<AdventureSceneContext character={character} onAction={onAction} />);

    const approaches = screen.getByTestId('scene-context-approaches');
    expect(approaches).toHaveAccessibleName('Možnosti postupu');
    expect(approaches).toHaveTextContent('Vynutit otevření kamenné desky');
    expect(approaches).toHaveTextContent(/Atletika SO 14.*neúspěch vyčerpá tento postup/i);
    expect(approaches).toHaveTextContent('Uvolnit mechanismus desky');
    expect(approaches).toHaveTextContent(/Obratnost SO 12.*neúspěch vyčerpá tento postup/i);
    expect(approaches).not.toHaveTextContent(/Athletics|Dexterity|\bDC\b/);
    expect(screen.getByTestId('play-situation-risk')).toHaveTextContent(
      /každý postup můžeš zkusit jednou.*neúspěch ho vyčerpá.*hluk může přilákat hrozbu.*průzkum odhalí cestu bez hodu/i,
    );
    expect(approaches).toHaveTextContent(/neúspěch vyčerpá tento postup/i);

    fireEvent.click(screen.getByTestId('scene-approach-cellar.panel_force'));
    expect(onAction).toHaveBeenCalledWith('force open the stone panel', 'cellar.panel_force');
  });

  it('updates the cellar risk after the tracks reveal a no-roll opening', () => {
    const pkg = cellarPkg();
    pkg.risks = [{
      risk_id: 'cellar_panel_noise',
      summary: 'One try per approach. A miss spends this approach; noise may draw a threat. The tracks show a way in without a roll.',
    }];
    const character = characterStub({
      id: 'cellar-tracks-known',
      name: 'Hero',
      character_class: 'rogue',
      location: 'The Whispering Cellar',
      scene_package: pkg,
    });

    renderCs(<AdventureSceneContext character={character} />);

    expect(screen.getByTestId('adventure-scene-context')).toHaveTextContent(
      /každý postup můžeš zkusit jednou.*neúspěch ho vyčerpá.*stopy ukazují cestu bez hodu/i,
    );
    expect(screen.getByTestId('adventure-scene-context')).not.toHaveTextContent(/průzkum odhalí cestu/i);
  });

  it('shows localized river risks and every current approach before the player acts', () => {
    const onAction = vi.fn();
    const character = characterStub({
      id: 'river-choice-readout',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Underground River',
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_underground_river.default',
        location_id: 'The Underground River',
        description_facts: ['Black water tugs at your boots beside the broken chain.'],
        npcs_present: [],
        objects: [
          { object_id: 'river_ferry_chain', label: 'Broken ferry chain', state: 'broken', inspectable: true },
        ],
        interactions: [
          {
            interaction_id: 'river.secure_chain',
            label: 'Secure the ferry chain',
            category: 'investigate',
            suggested_action_text: 'secure the ferry chain',
            outcomes_summary: 'An unassisted miss costs no HP; one retry with Guidance remains. A guided miss spends Athletics.',
          },
          {
            interaction_id: 'river.secure_chain_guidance',
            label: 'Secure the ferry chain with Guidance',
            category: 'investigate',
            suggested_action_text: 'secure the ferry chain with Guidance',
            outcomes_summary: 'Guidance adds 1d4 and uses concentration. A miss spends Athletics.',
          },
          {
            interaction_id: 'river.balance_chain',
            label: 'Carefully balance along the chain',
            category: 'investigate',
            suggested_action_text: 'carefully balance along the chain',
            outcomes_summary: 'Acrobatics check crosses without securing the chain; a slip deals 1d6 damage. You can try again or choose another way.',
          },
          {
            interaction_id: 'river.balance_chain_guidance',
            label: 'Balance the ferry chain with Guidance',
            category: 'investigate',
            suggested_action_text: 'carefully balance along the chain with Guidance',
            outcomes_summary: 'Guidance adds 1d4 to Acrobatics and requires concentration; a slip still deals 1d6 damage.',
          },
          {
            interaction_id: 'river.use_echo_shard',
            label: 'Part the water with the Echo shard',
            category: 'investigate',
            suggested_action_text: 'use the Echo shard to part the water',
            outcomes_summary: 'No check is needed; the Echo shard is consumed to open the crossing.',
          },
        ],
        clues: [],
        quest_context: { main_quest_step_id: 'bell_quest_accepted' },
        risks: [
          {
            risk_id: 'river_chain_slip',
            summary: 'Athletics miss costs no HP; if unassisted, one retry with Guidance remains. Balance slip costs 1d6 HP.',
          },
          {
            risk_id: 'river_ford_fall',
            summary: 'A wrong step on the ford may dunk you into the black water.',
          },
        ],
        ui_suggestions: [],
      },
    });

    localStorage.setItem('app_locale', 'cs');
    const props = {
      character,
      playerFacingCompact: true,
      autoExpandOnArrive: false,
      onAction,
    } as const;
    const { rerender } = render(
      <LocaleProvider><AdventureSceneContext {...props} busy={false} /></LocaleProvider>,
    );

    const root = screen.getByTestId('adventure-scene-context');
    expect(root).toHaveClass('is-collapsed');
    expect(root).toHaveTextContent(/zranění za 1k6/i);
    expect(root).not.toHaveTextContent('Špatný krok na brodu tě může ponořit do černé vody.');
    expect(screen.queryByTestId('scene-context-approaches')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Detaily scény' }));
    expect(root).toHaveClass('is-open');
    const threats = screen.getByRole('region', { name: 'Hrozby' });
    expect(threats).toHaveTextContent(/Neúspěch Atletikou neubere životy/i);
    expect(threats).toHaveTextContent('Špatný krok na brodu tě může ponořit do černé vody.');
    const approaches = screen.getByTestId('scene-context-approaches');
    expect(approaches).toHaveAccessibleName('Možnosti postupu');
    expect(approaches).toHaveTextContent('Zajistit přívozní řetěz');
    expect(approaches).toHaveTextContent('Zajistit přívozní řetěz Vedením');
    expect(approaches).toHaveTextContent('Opatrně přejít po řetězu');
    expect(approaches).toHaveTextContent('Přejít přívozní řetěz Vedením');
    expect(approaches).toHaveTextContent('Rozestoupit vodu střepem ozvěny');
    expect(approaches).toHaveTextContent(/uklouznutí způsobí zranění za 1k6/i);
    expect(approaches).toHaveTextContent(/jeden pokus s Vedením/i);
    expect(approaches).toHaveTextContent(/Vedení přidá 1k4 a vyžaduje soustředění/i);
    expect(approaches).toHaveTextContent(/neúspěch Atletiku vyčerpá/i);
    expect(approaches).toHaveTextContent('střep ozvěny se spotřebuje');
    expect(root).toHaveTextContent('Neúspěch Atletikou neubere životy');
    expect(root).not.toHaveTextContent(/Athletics|Acrobatics|\bDC\b/);
    const secureChoice = screen.getByTestId('scene-approach-river.secure_chain');
    expect(secureChoice).toHaveTextContent('Zajistit přívozní řetěz');
    fireEvent.click(secureChoice);
    expect(onAction).toHaveBeenCalledWith('secure the ferry chain', 'river.secure_chain');

    rerender(<LocaleProvider><AdventureSceneContext {...props} busy /></LocaleProvider>);
    rerender(<LocaleProvider><AdventureSceneContext {...props} busy={false} /></LocaleProvider>);
    expect(root).toHaveClass('is-collapsed');
    expect(screen.queryByTestId('scene-context-approaches')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Hrozby' })).toBeNull();
    expect(root).not.toHaveTextContent('Špatný krok na brodu tě může ponořit do černé vody.');
    expect(root).toHaveTextContent(/zranění za 1k6/i);
  });

  it('shows the silt-breach bargain, price, and fight stakes in Czech', () => {
    const character = characterStub({
      id: 'river-silt-breach-readout',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Underground River',
      scene_package: {
        ...cellarPkg(),
        scene_id: 'the_underground_river.silt-breach',
        location_id: 'The Underground River',
        interactions: [
          {
            interaction_id: 'river.bargain_silt_breach',
            label: 'Bargain with the tunnel kobolds',
            category: 'talk',
            suggested_action_text: 'negotiate with the kobolds about the silt breach',
            outcomes_summary: 'Persuasion check; success earns 7 gp and quiets the crossing, failure leaves pay, hush, or steel.',
          },
          {
            interaction_id: 'river.pay_silt_breach',
            label: 'Pay off the tunnel kobolds',
            category: 'talk',
            suggested_action_text: 'pay off the kobolds at the silt breach',
            outcomes_summary: 'Costs 14 gp; paying quiets the tunnel and completes the breach.',
          },
          {
            interaction_id: 'river.fight_silt_breach',
            label: 'Fight the tunnel kobolds',
            category: 'combat',
            suggested_action_text: 'attack the kobolds at the silt breach',
            outcomes_summary: 'Starts a real kobold fight; victory clears the breach, while defeat or retreat leaves it active.',
          },
        ],
      },
    });

    renderCs(<AdventureSceneContext character={character} onAction={vi.fn()} />);

    const approaches = screen.getByTestId('scene-context-approaches');
    expect(approaches).toHaveTextContent('Smlouvej s koboldy v tunelu');
    expect(approaches).toHaveTextContent('Vyplať koboldy v tunelu');
    expect(approaches).toHaveTextContent('Bojuj s koboldy v tunelu');
    expect(approaches).toHaveTextContent(/7 zl.*utiší přechod/i);
    expect(approaches).toHaveTextContent(/Stojí 14 zl.*uzavře průlom/i);
    expect(approaches).toHaveTextContent(/skutečný boj s koboldy.*porážka nebo ústup/i);
    expect(approaches).not.toHaveTextContent(/Persuasion|Costs|Starts a real|gp/);
  });

  it.each([
    {
      locale: 'en' as const,
      atmosphere: 'Broken bells hang from rusted chains. Empty shackles mark where the captive scribe slipped free — the pit rim still waits below.',
      firstRisk: 'Lingering on the rim may draw the Warden upward.',
      secondRisk: 'Loud noise may wake what sleeps below.',
      threats: 'Threats',
      collapsedToggle: 'Scene details',
      expandedToggle: 'Hide details',
    },
    {
      locale: 'cs' as const,
      atmosphere: 'Rozbité zvony visí na zrezivělých řetězech. Prázdná pouta značí, kde písař unikl — okraj jámy stále čeká dole.',
      firstRisk: 'Zůstávat na okraji může přivábit Strážce nahoru.',
      secondRisk: 'Hlasitý zvuk může vzbudit to, co spí dole.',
      threats: 'Hrozby',
      collapsedToggle: 'Detaily scény',
      expandedToggle: 'Skrýt podrobnosti',
    },
  ])('keeps long $locale scene context and multiple risks usable while collapsed and expanded', ({
    locale,
    atmosphere,
    firstRisk,
    secondRisk,
    threats: threatsLabel,
    collapsedToggle,
    expandedToggle,
  }) => {
    localStorage.setItem('app_locale', locale);
    const pkg: ScenePackage = {
      ...shrinePkg(),
      scene_id: 'the_vault_of_echoes.default',
      location_id: 'The Vault of Echoes',
      description_facts: [
        'Broken bells hang from rusted chains. Empty shackles mark where the captive scribe slipped free — the pit rim still waits below.',
      ],
      npcs_present: [],
      objects: [{ object_id: 'vault_pit_rim', label: 'Pit rim', state: 'exposed', inspectable: true }],
      interactions: [],
      risks: [
        { risk_id: 'vault_rim_noise', summary: 'Lingering on the rim may draw the Warden upward.' },
        { risk_id: 'vault_bell_noise', summary: 'Loud noise may wake what sleeps below.' },
      ],
      quest_context: { main_quest_step_id: 'vault_unlocked' },
    };
    const character = characterStub({
      id: `vault-context-${locale}`,
      name: 'Hero',
      character_class: 'wizard',
      location: 'The Vault of Echoes',
      scene_package: pkg,
    });

    render(
      <LocaleProvider>
        <AdventureSceneContext
          character={character}
          playerFacingCompact
          autoExpandOnArrive={false}
        />
      </LocaleProvider>,
    );

    const root = screen.getByTestId('adventure-scene-context');
    expect(root).toHaveClass('is-collapsed');
    expect(screen.getByTestId('play-situation-atmosphere')).toHaveTextContent(atmosphere);
    expect(screen.getByTestId('play-situation-risk')).toHaveTextContent(firstRisk);
    expect(root).not.toHaveTextContent(secondRisk);
    expect(screen.queryByTestId('scene-full-atmosphere')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: collapsedToggle }));
    expect(root).toHaveClass('is-open');
    expect(screen.getByTestId('scene-full-atmosphere')).toHaveTextContent(atmosphere);
    const threats = screen.getByRole('region', { name: threatsLabel });
    expect(threats).toHaveTextContent(firstRisk);
    expect(threats).toHaveTextContent(secondRisk);

    fireEvent.click(screen.getByRole('button', { name: expandedToggle }));
    expect(root).toHaveClass('is-collapsed');
    expect(screen.getByTestId('play-situation-atmosphere')).toHaveTextContent(atmosphere);
    expect(screen.getByTestId('play-situation-risk')).toHaveTextContent(firstRisk);
    expect(root).not.toHaveTextContent(secondRisk);
  });

  it('shows Czech market bell objective help in compact Play', () => {
    const pressHint =
      'Press Nib for the stolen shrine bell — Persuasion, bluff, threaten, or trade the ledger if you earned it.';
    const pkg: ScenePackage = {
      ...shrinePkg(),
      scene_id: 'the_goblin_market.default',
      location_id: 'The Goblin Market',
      description_facts: ["Nib's stall still glitters under lantern smoke."],
      npcs_present: [],
      interactions: [],
      objects: [],
      quest_context: {
        main_quest_step_id: 'bell_acquired',
        objective_label: 'Obtain the bell from Nib',
        objective_hint: pressHint,
        objective_location: 'The Goblin Market',
      },
    };
    const character = characterStub({
      id: 'market-bell-hint-cs',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Goblin Market',
      scene_package: pkg,
      quest_flags: { bell_quest_accepted: true },
    });
    renderCs(
      <AdventureSceneContext
        character={character}
        playerFacingCompact
        autoExpandOnArrive={false}
      />,
    );
    const hint = screen.getByTestId('play-situation-objective-hint');
    expect(hint).toHaveTextContent(/přesvědčování|blaf/i);
    expect(hint).not.toHaveTextContent(/Persuasion, bluff/i);
  });

  it('shows pre-invent objective coaching in compact Play before Details is opened', () => {
    const inventHint =
      'At the Goblin Market or shrine, use the invent-scheme chip against the brass chalk smugglers — trace runners at Nib\'s fence or map a hush angle. Normal free text still resolves the same class skill check.';
    const pkg: ScenePackage = {
      ...shrinePkg(),
      scene_id: 'the_goblin_market.default',
      location_id: 'The Goblin Market',
      description_facts: ['Nib\'s stall still glitters under lantern smoke.'],
      npcs_present: [],
      interactions: [],
      objects: [],
      quest_context: {
        main_quest_step_id: 'engine_objective',
        objective_label: 'Invent your next move',
        objective_hint: inventHint,
        objective_location: 'The Goblin Market',
      },
    };
    const character = characterStub({
      id: 'pre-invent-compact',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Goblin Market',
      scene_package: pkg,
    });
    localStorage.setItem('app_locale', 'en');
    render(
      <LocaleProvider>
        <AdventureSceneContext
          character={character}
          playerFacingCompact
          autoExpandOnArrive={false}
        />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('play-situation-objective-hint')).toHaveTextContent(/invent-scheme chip/i);
    expect(screen.getByTestId('play-situation-objective-hint')).toHaveTextContent(/Nib/i);
  });

  it('does not repeat illustrated atmosphere while keeping scene actions accessible', () => {
    const onAction = vi.fn();
    const pkg = cellarPkg();
    pkg.risks = [];
    pkg.quest_context = { main_quest_step_id: 'bell_quest_accepted' };
    const character = characterStub({
      id: 'compact-cellar',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Whispering Cellar',
      scene_package: pkg,
    });
    localStorage.setItem('app_locale', 'en');
    render(
      <LocaleProvider>
        <AdventureSceneContext character={character} playerFacingCompact
          autoExpandOnArrive={false} atmosphereOnIllustration onAction={onAction} />
      </LocaleProvider>,
    );
    expect(screen.queryByTestId('scene-full-atmosphere')).toBeNull();
    expect(screen.queryByTestId('play-situation-atmosphere')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Scene details' }));
    expect(screen.queryByTestId('scene-full-atmosphere')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Inspect' }));
    expect(onAction).toHaveBeenCalledWith('inspect the stone panel', 'cellar.inspect_panel');
    fireEvent.click(screen.getByRole('button', { name: 'Hide details' }));
    expect(screen.queryByTestId('scene-full-atmosphere')).toBeNull();
  });

  it('shows remembered campaign consequences in Czech inside the Play scene', () => {
    const pkg: ScenePackage = {
      ...shrinePkg(),
      description_facts: [],
      campaign_recall: [
        {
          fact_id: 'moral:vault:freed_chained_scribe',
          summary: 'You freed the chained vault scribe — chalk arrows, Mara\'s lantern, and Nib\'s softer potions still mark that quiet mercy.',
        },
      ],
    };
    const character = characterStub({
      id: 'memory-in-scene',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Shrine of the Forgotten',
      scene_package: pkg,
    });

    renderCs(
      <AdventureSceneContext
        character={character}
        playerFacingCompact
        autoExpandOnArrive={false}
      />,
    );

    const echo = screen.getByTestId('adventure-scene-echo');
    expect(echo).toHaveTextContent('Pamatují si');
    expect(echo).toHaveTextContent(/Osvobodil jsi spoutaného písaře/);
    expect(echo).not.toHaveTextContent(/You freed the chained vault scribe/);
  });

  it('shows the reported Bell Warden victory in natural Czech in the Play scene', () => {
    const pkg: ScenePackage = {
      ...shrinePkg(),
      description_facts: [],
      campaign_recall: [
        {
          fact_id: 'story:caldus:warden_victory_reported',
          summary: 'Caldus remembers you brought word that the Bell Warden fell.',
        },
      ],
    };
    const character = characterStub({
      id: 'warden-report-in-scene',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Shrine of the Forgotten',
      scene_package: pkg,
    });

    renderCs(
      <AdventureSceneContext
        character={character}
        playerFacingCompact
        autoExpandOnArrive={false}
      />,
    );

    const echo = screen.getByTestId('adventure-scene-echo');
    expect(echo).toHaveTextContent('Pamatují si');
    expect(echo).toHaveTextContent('Caldus si pamatuje, že jsi mu oznámil pád Strážce zvonu.');
    expect(echo).not.toHaveTextContent('Caldus remembers you brought word');
  });

  it('labels vault captive Free and routes free-the-prisoner through onAction', () => {
    const onAction = vi.fn();
    const character = characterStub({
      id: '2',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Vault of Echoes',
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_vault_of_echoes.default',
        location_id: 'The Vault of Echoes',
        description_facts: ['Falling stones have already shaken this stretch of the vault.'],
        npcs_present: [],
        objects: [
          {
            object_id: 'vault_captive',
            label: 'Chained prisoner',
            state: 'chained',
            inspectable: true,
          },
        ],
        interactions: [
          {
            interaction_id: 'vault.free_prisoner',
            label: 'Free the prisoner',
            category: 'manipulate',
            suggested_action_text: 'free the prisoner',
          },
        ],
        clues: [],
        quest_context: { main_quest_step_id: 'vault_unlocked' },
        risks: [],
        ui_suggestions: [],
      },
    });

    renderCs(
      <AdventureSceneContext character={character} expandedByDefault onAction={onAction} />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Free|Osvobodit/i }));
    expect(onAction).toHaveBeenCalledWith('free the prisoner', 'vault.free_prisoner');
  });

  it('stays available after journal events and routes Talk through onAction', () => {
    const onAction = vi.fn();
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Shrine of the Forgotten',
      scene_package: shrinePkg(),
    });

    renderCs(
      <AdventureSceneContext
        character={character}
        expandedByDefault
        onAction={onAction}
      />,
    );

    expect(screen.getByTestId('adventure-scene-context')).toHaveAttribute(
      'data-location',
      'The Shrine of the Forgotten',
    );
    expect(screen.getByTestId('play-situation-title')).toHaveTextContent('Caldus');
    fireEvent.click(screen.getByRole('button', { name: /Mluvit|Talk/i }));
    expect(onAction).toHaveBeenCalledWith('talk to Caldus about the shrine bell', 'shrine.talk_caldus_bell');
  });

  it('keeps scene context on AdventureScreen after the first journal event', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Shrine of the Forgotten',
      scene_package: shrinePkg(),
    });
    const props: PlayScreenProps = {
      character,
      events: [
        {
          id: 1,
          action: 'look around',
          result: 'The cracked altar waits in silence.',
          created_at: '2026-01-01T00:00:00Z',
        },
      ],
      spells: [],
      locations: [],
      busy: false,
      error: null,
      narrationStatus: null,
      onAction: vi.fn(),
      onOpenSheet: vi.fn(),
    };

    renderCs(<AdventureScreen {...props} />);
    expect(screen.getByTestId('adventure-scene-context')).toBeInTheDocument();
    expect(screen.queryByText(/Kde jsi a co chceš|Where you are and what you want/i)).not.toBeInTheDocument();
  });
});
