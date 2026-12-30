import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LocaleProvider } from '../i18n';
import { QuestChronicle } from './QuestChronicle';
import type { Character } from '../types';

const pitReadyFlags = {
  bell_quest_accepted: true,
  bell_acquired: true,
  bell_found: true,
  bell_quest_complete: true,
  vault_hint_given: true,
  vault_unlocked: true,
  vault_first_descent_story_awarded: true,
};

function hero(level: number): Character {
  return {
    id: '1',
    name: 'Test',
    level,
    location: 'The Vault of Echoes',
    quest_flags: pitReadyFlags,
  } as unknown as Character;
}

function renderQuest(ui: ReactElement) {
  return render(<LocaleProvider>{ui}</LocaleProvider>);
}

function withQuestContext(
  character: Character,
  quest_context: NonNullable<Character['scene_package']>['quest_context'],
): Character {
  return {
    ...character,
    scene_package: {
      schema_version: 1,
      content_version: 'test',
      scene_id: 'test',
      location_id: character.location ?? '',
      ui_suggestions: [],
      quest_context,
    },
  };
}

const cryptRelicCatalog = {
  campaigns: [],
  side_quests: [
    {
      id: 'crypt_echo_relic',
      title: 'Echo of the Forgotten',
      hint: 'At the Forgotten Crypt, inspect the sarcophagus, then claim the echo relic with History or Investigation.',
      location: 'The Forgotten Crypt',
      reward_flag: 'crypt_relic_claimed',
    },
  ],
};

describe('QuestChronicle Bell Warden objective', () => {
  it('shows the level-prep goal and level gate for a level-2 hero', () => {
    renderQuest(<QuestChronicle character={hero(2)} />);
    expect(screen.getByTestId('quest-resume-card')).toBeInTheDocument();
    expect(screen.getByTestId('quest-resume-location')).toHaveTextContent(/Vault of Echoes|Komnata/i);
    expect(screen.getByTestId('quest-active-badge')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Reach level 3 before the Bell Warden/i })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Bell Warden requires at least level/i);
    expect(screen.getByRole('status')).toHaveTextContent(/level 2/i);
  });

  it('orients mid-fight interrupt with Return to the fight above objectives', () => {
    const fighting = {
      ...hero(3),
      in_combat: true,
      combat_round: 1,
      combatant: { name: 'Goblin scout', hp: 7, max_hp: 7, armor_class: 13 },
    } as Character;
    renderQuest(
      <QuestChronicle character={fighting} onContinueAdventure={() => undefined} />,
    );
    expect(screen.getByTestId('quest-combat-interrupt')).toHaveAttribute('data-in-combat', 'true');
    expect(screen.getByTestId('quest-combat-interrupt')).toHaveTextContent(/Goblin scout/i);
    expect(screen.getByTestId('quest-continue-adventure')).toHaveAttribute('data-action', 'return-to-fight');
    expect(screen.getByTestId('quest-continue-adventure')).toHaveTextContent(/Return to the fight|Vrátit se do boje/i);
    expect(screen.getByTestId('quest-still-open-objective')).toHaveAttribute('data-still-open', 'true');
    expect(screen.getByTestId('quest-active-badge')).toHaveTextContent(/Active|Aktivní/i);
  });

  it('surfaces Echo Ward steel recall on quest continue path', () => {
    localStorage.setItem('app_locale', 'cs');
    const echoFoughtRecall = {
      ...hero(3),
      location: 'The Shrine of the Forgotten',
      quest_flags: { echo_ward_complete: true, echo_ward_fought: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_shrine_of_the_forgotten.default',
        location_id: 'The Shrine of the Forgotten',
        description_facts: [],
        npcs_present: [],
        objects: [],
        interactions: [],
        clues: [],
        quest_context: {},
        risks: [],
        ui_suggestions: [],
        campaign_recall: [
          {
            fact_id: 'story:hero:echo_ward_fought',
            summary:
              'You shattered the Echo Ward haunt in steel — muted brass dust marks the blade-work; '
              + 'Caldus feels the missing warning, and Nib smells scavenger luck.',
          },
        ],
      },
    } as Character;
    renderQuest(
      <QuestChronicle character={echoFoughtRecall} onContinueAdventure={() => undefined} />,
    );
    expect(screen.getByTestId('quest-resume-echo')).toHaveTextContent(/ocelí/);
    expect(screen.getByTestId('quest-resume-echo')).toHaveTextContent('Pamatují si');
  });

  it('keeps the waterway main card on the market beat after the ledger closes', () => {
    localStorage.setItem('app_locale', 'cs');
    renderQuest(
      <QuestChronicle
        character={{
          ...hero(4),
          location: 'The Sunken Corridor',
          quest_flags: {
            green_hand_campaign_complete: true,
            echo_ward_complete: true,
            silt_heart_echo_settled: true,
            waterway_river_ledger_closed: true,
            waterway_pilgrim_watch_named: true,
            waterway_pilgrim_watch_complete: true,
          },
        } as Character}
      />,
    );
    expect(screen.getAllByText(/vyslechni na Gobliním trhu, co šeptají Nib a běžci/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/uzavři říční účetní knihu/i)).not.toBeInTheDocument();
  });

  it('does not advertise the unclaimed crypt relic after Echo Ward closes that branch', () => {
    renderQuest(
      <QuestChronicle
        character={withQuestContext(
          {
            ...hero(4),
            location: 'The Forgotten Crypt',
            quest_flags: {
              green_hand_campaign_complete: true,
              echo_ward_complete: true,
            },
          } as Character,
          { active_side_quests: [] },
        )}
        questCatalog={cryptRelicCatalog}
      />,
    );
    expect(screen.queryByRole('heading', { name: /Echo of the Forgotten|Ozvěna zapomenutých/i })).not.toBeInTheDocument();
  });

  it('keeps the undiscovered crypt relic out of the early quest screen', () => {
    renderQuest(
      <QuestChronicle
        character={withQuestContext(
          {
            ...hero(2),
            location: 'The Shrine of the Forgotten',
            quest_flags: {},
          } as Character,
          { active_side_quests: ['crypt_relic'] },
        )}
        questCatalog={cryptRelicCatalog}
      />,
    );
    expect(screen.queryByRole('heading', { name: /Echo of the Forgotten|Ozvěna zapomenutých/i })).not.toBeInTheDocument();
  });

  it('reveals the crypt relic after the sarcophagus has been inspected', () => {
    renderQuest(
      <QuestChronicle
        character={withQuestContext(
          {
            ...hero(2),
            location: 'The Forgotten Crypt',
            quest_flags: { crypt_sarcophagus_inspected: true },
          } as Character,
          { active_side_quests: ['crypt_relic'] },
        )}
        questCatalog={cryptRelicCatalog}
      />,
    );
    expect(screen.getByRole('heading', { name: /Echo of the Forgotten|Ozvěna zapomenutých/i })).toBeInTheDocument();
  });

  it('lets the terminal Echo Ward flag beat a stale scene package side-quest list', () => {
    renderQuest(
      <QuestChronicle
        character={withQuestContext(
          {
            ...hero(4),
            location: 'The Forgotten Crypt',
            quest_flags: {
              green_hand_campaign_complete: true,
              echo_ward_complete: true,
            },
          } as Character,
          { active_side_quests: ['crypt_relic'] },
        )}
        questCatalog={cryptRelicCatalog}
      />,
    );
    expect(screen.queryByRole('heading', { name: /Echo of the Forgotten|Ozvěna zapomenutých/i })).not.toBeInTheDocument();
  });

  it('keeps a genuinely claimed crypt relic visible as completed history', () => {
    renderQuest(
      <QuestChronicle
        character={withQuestContext(
          {
            ...hero(4),
            location: 'The Forgotten Crypt',
            quest_flags: {
              green_hand_campaign_complete: true,
              echo_ward_complete: true,
              crypt_relic_claimed: true,
            },
          } as Character,
          { active_side_quests: [] },
        )}
        questCatalog={cryptRelicCatalog}
      />,
    );
    expect(screen.getByRole('heading', { name: /Echo of the Forgotten|Ozvěna zapomenutých/i })).toBeInTheDocument();
    expect(screen.getByText(/Relic secured in the Forgotten Crypt|Relikvie je zajištěna/i)).toBeInTheDocument();
  });

  it('keeps alternate Green Hand and Echo Ward milestones in Czech', () => {
    localStorage.setItem('app_locale', 'cs');
    renderQuest(
      <QuestChronicle
        character={{
          ...hero(4),
          location: 'The Shrine of the Forgotten',
          quest_flags: {
            green_hand_toll_persuaded: true,
            green_hand_toll_paid: true,
            green_hand_toll_fought: true,
            green_hand_courier_met: true,
            green_hand_vex_exposed: true,
            green_hand_adventure_complete: true,
            broken_moon_sera_exposed: true,
            river_brass_scavenge_recovered: true,
            green_hand_coda_ready: true,
            echo_ward_quest_accepted: true,
            echo_ward_complete: true,
            echo_ward_bound: true,
            echo_ward_fought: true,
            echo_ward_silenced: true,
            echo_charm_shrine_blessing: true,
            soft_ledger_pilgrim_door: true,
            mara_pilgrim_pier_tip: true,
            waterway_river_ledger_closed: true,
          },
        } as Character}
      />,
    );
    const body = document.body.textContent ?? '';
    expect(body).toContain('Rell na Přístavišti zlomeného měsíce ustoupil');
    expect(body).toContain('Přísahal jsi, že se postavíš Ozvěnové stráži');
    expect(body).toContain('Tvůj poutnický řetězec varování je úplný');
    expect(body).not.toContain('Rell folded at the Moonbroken Landing');
    expect(body).not.toContain('You swore to face the Echo Ward');
    expect(body).not.toContain('Your pilgrim warning chain is complete');
  });

  it('shows the full waterway aftermath as learned campaign milestones', () => {
    localStorage.setItem('app_locale', 'cs');
    renderQuest(
      <QuestChronicle
        character={{
          ...hero(5),
          location: 'The Goblin Market',
          quest_flags: {
            green_hand_campaign_complete: true,
            echo_ward_complete: true,
            waterway_silt_heart_named: true,
            river_brass_scavenge_complete: true,
            silt_heart_echo_settled: true,
            silt_heart_echo_memory: true,
            waterway_river_ledger_closed: true,
            waterway_pilgrim_watch_complete: true,
            soft_ledger_silt_market_hush_collected: true,
            waterway_market_fence_line_heard: true,
            waterway_fence_chalk_secured: true,
            waterway_market_gossip_sealed: true,
            waterway_silt_breach_known: true,
            waterway_silt_breach_scouted: true,
            waterway_silt_breach_warded: true,
            waterway_silt_breach_complete: true,
            waterway_silt_breach_reported_caldus: true,
            waterway_ferry_quiet_standing_acknowledged: true,
            waterway_ferry_rumormonger_stung: true,
            waterway_brass_invent_scheme_done: true,
            waterway_pilgrim_fear_named: true,
            waterway_post_brass_buyers_read: true,
            waterway_post_brass_fence_cased: true,
            waterway_ferry_lantern_asked: true,
            waterway_ferry_lantern_hung: true,
          },
        } as Character}
      />,
    );
    const body = document.body.textContent ?? '';
    expect(body).toContain('Mara pojmenovala hlubší tep bahenního srdce');
    expect(body).toContain('Odpověděl jsi bahennímu srdci svázanou ozvěnovou vzpomínkou');
    expect(body).toContain('Caldus spálil tržní fámy');
    expect(body).toContain('Zmapoval jsi koboldí tunel');
    expect(body).toContain('Ochraňoval jsi ústí přívozu');
    expect(body).toContain('Zavěsil jsi lucernu na přívozní hák');
    expect(body).toContain('KAMPAŇ');
    expect(body).toContain('Fáze kampaně: říční účetní kniha uzavřena');
    expect(body).not.toContain('Zvonkový úkol splněn');
    expect(body).not.toContain('Zjisti, co se stalo se chrámovým zvonem');
    expect(body).not.toContain('Sklep je za tebou. Pokračuj ke svatyni.');
    expect(body).not.toContain('Caldus burned the market gossip');
    expect(body).not.toContain('You mapped the kobold tunnel');
  });

  it('surfaces living campaign recall on quest continue path', () => {
    localStorage.setItem('app_locale', 'cs');
    const withRecall = {
      ...hero(1),
      location: 'The Goblin Market',
      quest_flags: { bell_quest_accepted: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_goblin_market.default',
        location_id: 'The Goblin Market',
        description_facts: [],
        npcs_present: [],
        objects: [],
        interactions: [],
        clues: [],
        quest_context: {},
        risks: [],
        ui_suggestions: [],
        campaign_recall: [
          {
            fact_id: 'bargain:nib:green_hand_brand_pressed',
            summary: 'You pressed Nib with the green hand fence brand — he admitted shrine brass crates.',
          },
        ],
      },
    } as Character;
    renderQuest(
      <QuestChronicle character={withRecall} onContinueAdventure={() => undefined} />,
    );
    expect(screen.getByTestId('quest-resume-echo')).toHaveTextContent(/Přitlačil jsi Niba důkazem zelené ruky/);
    expect(screen.getByTestId('quest-resume-echo')).toHaveTextContent('Pamatují si');
  });

  it('shows the boss goal without level gate at level 3', () => {
    renderQuest(<QuestChronicle character={hero(3)} />);
    expect(screen.getByRole('heading', { level: 2, name: /Defeat the Bell Warden/i })).toBeInTheDocument();
    expect(screen.queryByText(/Bell Warden requires at least level/i)).not.toBeInTheDocument();
  });

  it('shows the Bell Warden pit hint in Czech', () => {
    localStorage.setItem('app_locale', 'cs');
    renderQuest(<QuestChronicle character={hero(3)} />);
    expect(
      screen.getByText('Do Jámy strážce zvonu se vydej, až dosáhneš alespoň 3. úrovně. Potom se Strážci postav.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Enter the Bell Warden's Pit/i)).not.toBeInTheDocument();
  });

  it('keeps the cellar main quest free of the stolen-bell spoiler', () => {
    const cellar = {
      id: 'cellar-1',
      name: 'Vela',
      level: 1,
      location: 'The Whispering Cellar',
      visited_locations: ['The Whispering Cellar'],
      quest_flags: {},
    } as unknown as Character;
    renderQuest(<QuestChronicle character={cellar} />);
    expect(screen.getByRole('heading', { level: 2, name: /^Whispering Cellar$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Explore the Whispering Cellar/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: /The lost shrine bell/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/stolen bell|Vault of Echoes/i)).not.toBeInTheDocument();
  });

  it('moves the main quest banner into the Green Hand phase after the Warden report', () => {
    const continued = {
      ...hero(3),
      location: 'The Shrine of the Forgotten',
      quest_flags: {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
      },
    } as Character;
    renderQuest(<QuestChronicle character={continued} />);

    expect(screen.getByRole('heading', { level: 2, name: /Campaign phase: Green Hand war/i })).toBeInTheDocument();
    expect(screen.getByText(/Caldus named the next road/i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: /The lost shrine bell/i })).not.toBeInTheDocument();
  });

  it('keeps the post-victory handoff visible until the Warden is reported to Caldus', () => {
    const pendingReport = {
      ...hero(3),
      location: 'The Bell Warden\'s Pit',
      quest_flags: {
        chapter_one_complete: true,
      },
    } as Character;
    renderQuest(<QuestChronicle character={pendingReport} />);

    expect(screen.getByRole('heading', { level: 2, name: /Campaign phase: Return to Caldus/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Tell Caldus the Warden fell/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: /Campaign phase: Green Hand war/i })).not.toBeInTheDocument();
  });

  it('keeps the active campaign phase localized after Green Hand closes', () => {
    localStorage.setItem('app_locale', 'cs');
    const echo = {
      ...hero(3),
      location: 'The Shrine of the Forgotten',
      quest_flags: {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_offered: true,
      },
    } as Character;
    renderQuest(<QuestChronicle character={echo} />);

    expect(screen.getByRole('heading', { level: 2, name: /Fáze kampaně: Ozvěnová stráž/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: /Ztracený chrámový zvon/i })).not.toBeInTheDocument();
  });
});

describe('QuestChronicle adventure sections', () => {
  it('shows optional leads and preparations without spoiling early main quest', () => {
    const character = withQuestContext(
      {
        ...hero(3),
        inventory: ['Shrine goods ledger'],
        quest_flags: {
          ...pitReadyFlags,
          bandit_shrine_evidence: true,
        },
      } as Character,
      { caldus_ledger_prep_eligible: true },
    );
    renderQuest(<QuestChronicle character={character} />);
    expect(screen.getByRole('heading', { name: /Optional leads|Volitelné stopy/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Preparation for the Bell Warden|Příprava na Strážce zvonu/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/nib_ledger_/i)).not.toBeInTheDocument();
  });

  it('shows consumed discount state in chronicle copy', () => {
    const character = withQuestContext(
      {
        ...hero(2),
        inventory: ['Shrine goods ledger'],
        quest_flags: {
          bandit_shrine_evidence: true,
          bell_quest_complete: true,
          vault_hint_given: true,
          nib_ledger_bargain_resolved: true,
          nib_ledger_bargain_discount: true,
          nib_ledger_discount_consumed: true,
        },
      } as Character,
      { nib_ledger_bargain_outcome: 'discount_consumed' },
    );
    renderQuest(<QuestChronicle character={character} />);
    expect(screen.getByText(/honored your potion discount|slevu na lektvar/i)).toBeInTheDocument();
    expect(screen.queryByText(/discount is still available|stále dluží.*slevu/i)).not.toBeInTheDocument();
  });

  it('localizes quest journal action snippets in Czech', () => {
    localStorage.setItem('app_locale', 'cs');
    const character = {
      ...hero(2),
      location: 'The Goblin Market',
      quest_flags: { bell_quest_accepted: true },
    } as Character;
    const journalEvents = [
      {
        id: 1,
        action: 'travel to The Goblin Market',
        result: 'You return the shrine bell to Caldus.',
        created_at: '2025-01-01T00:00:00Z',
      },
      {
        id: 2,
        action: 'talk to Caldus about the shrine bell',
        result: 'Caldus says the bell is missing.',
        created_at: '2025-01-02T00:00:00Z',
      },
    ];
    renderQuest(<QuestChronicle character={character} journalEvents={journalEvents} />);
    expect(screen.getByText('Cesta: Gobliní trh')).toBeInTheDocument();
    expect(screen.getByText('Promluvit s Caldusem o chrámovém zvonu')).toBeInTheDocument();
    expect(screen.queryByText(/travel to The/i)).not.toBeInTheDocument();
  });

  it('localizes journal result snippets instead of leaking English engine facts', () => {
    localStorage.setItem('app_locale', 'cs');
    const character = {
      ...hero(2),
      location: 'The Shrine of the Forgotten',
      quest_flags: { bell_quest_accepted: true },
    } as Character;
    renderQuest(
      <QuestChronicle
        character={character}
        journalEvents={[{
          id: 3,
          action: 'talk to Caldus about the shrine bell',
          result: 'You gain 60 XP for closing the river ledger with Caldus.',
          created_at: '2025-01-03T00:00:00Z',
        }]}
      />,
    );
    expect(screen.getByText('Získáváš 60 XP za uzavření říční účetní knihy s Caldusem.')).toBeInTheDocument();
    expect(screen.queryByText(/You gain 60 XP/i)).not.toBeInTheDocument();
  });
});
