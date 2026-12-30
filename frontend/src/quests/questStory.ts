import type { JournalEvent } from '../types';
import { classifyJournalCategory, type JournalCategory } from '../journalCategories';
import type { CampaignOpeningPlace, QuestStep } from '../questProgress';

const LEARNED_MILESTONES: Array<{ flag: string; messageKey: string }> = [
  { flag: 'bell_quest_accepted', messageKey: 'Caldus told you the shrine bell was stolen — the Vault of Echoes grows louder every night.' },
  { flag: 'bell_acquired', messageKey: 'You secured the shrine bell from Nib at the Goblin Market.' },
  { flag: 'bell_found', messageKey: 'You found a lead on the stolen shrine bell.' },
  { flag: 'bell_quest_complete', messageKey: 'You returned the bell to Caldus; the shrine falls quiet again.' },
  { flag: 'vault_hint_given', messageKey: 'Caldus revealed the path to the Vault of Echoes beneath the cellar.' },
  { flag: 'vault_unlocked', messageKey: 'The sealed route to the Vault of Echoes is open.' },
  { flag: 'chapter_one_complete', messageKey: 'You defeated the Bell Warden and ended the echo-threat for now.' },
  { flag: 'caldus_warden_victory_reported', messageKey: 'Caldus heard how the Warden fell — and named the Green Hand tolls at the Moonbroken Landing.' },
  { flag: 'green_hand_quest_accepted', messageKey: 'You took Caldus\'s charge to silence the false Green Hand tolls.' },
  { flag: 'green_hand_toll_persuaded', messageKey: 'Rell folded at the Moonbroken Landing — the false toll went quiet without steel.' },
  { flag: 'green_hand_toll_paid', messageKey: 'You paid Rell\'s Green Hand toll to buy a quiet passage at the Landing.' },
  { flag: 'green_hand_toll_fought', messageKey: 'You cut Rell\'s toll rope in a fight at the Moonbroken Landing.' },
  { flag: 'green_hand_quest_complete', messageKey: 'The Moonbroken Landing no longer rings for the Green Hand.' },
  { flag: 'green_hand_courier_met', messageKey: 'A Green Hand courier named the Soft Ledger Cut at the Goblin Market.' },
  { flag: 'green_hand_vex_exposed', messageKey: 'You copied Vex\'s north brass manifests — Caldus can break the yard racket when you report at the shrine.' },
  { flag: 'green_hand_adventure_complete', messageKey: 'Vex\'s north brass yard went quiet — the ledger scrap named the Broken Moon Wharf.' },
  { flag: 'broken_moon_sera_exposed', messageKey: 'You lifted broken-moon crate seals at the pier — Caldus needs them before camp heat spikes.' },
  { flag: 'broken_moon_wharf_complete', messageKey: 'Sera\'s last Green Hand crate at the pier is settled.' },
  { flag: 'river_brass_scavenge_recovered', messageKey: 'River silt yielded shrine-marked seals — one Caldus report closes the last brass ledger.' },
  { flag: 'waterway_silt_heart_named', messageKey: 'Mara named the deeper silt-heart pulse where Green Hand brass still washes.' },
  { flag: 'river_brass_scavenge_complete', messageKey: 'You cleared the Green Hand brass from the river silt — the deeper silt-heart can answer now.' },
  { flag: 'silt_heart_echo_memory', messageKey: 'You answered the silt-heart with bound Echo memory; its warning hum still rides the ferry stones.' },
  { flag: 'silt_heart_echo_quiet', messageKey: 'You quieted the silt-heart without steel; the muted crossing carries on.' },
  { flag: 'silt_heart_echo_steel', messageKey: 'You ended the silt-heart remnant with steel; the river still remembers the noise.' },
  { flag: 'silt_heart_echo_settled', messageKey: 'The silt-heart is settled — the last Green Hand river pulse is quiet.' },
  {
    flag: 'green_hand_coda_ready',
    messageKey: 'The brass road ends at the river — Caldus at the shrine will judge how you walked it.',
  },
  { flag: 'green_hand_campaign_complete', messageKey: 'Caldus closed the Green Hand brass war — the shrine names a different threat in the crypt.' },
  { flag: 'echo_ward_quest_accepted', messageKey: 'You swore to face the Echo Ward beneath the Forgotten Crypt.' },
  { flag: 'echo_ward_complete', messageKey: 'The Echo Ward no longer hunts the returned bell\'s resonance.' },
  { flag: 'echo_ward_bound', messageKey: 'You bound the Echo Ward with mercy — pilgrims may still hear a warning in the brass hum.' },
  { flag: 'echo_ward_fought', messageKey: 'You broke the Echo Ward haunt in steel — muted brass dust was all that warning left in your pack.' },
  { flag: 'echo_ward_silenced', messageKey: 'You silenced the Echo Ward and erased its warning — muted brass dust is the lasting hush.' },
  { flag: 'echo_charm_shrine_blessing', messageKey: 'Caldus sealed your Echo warning charm into a pilgrim blessing at the shrine.' },
  { flag: 'soft_ledger_pilgrim_door', messageKey: 'The Soft Ledger opened a pilgrim side door for Caldus\'s hush-sign — a path, not a price cut.' },
  { flag: 'mara_pilgrim_pier_tip', messageKey: 'Mara named the quieter chalk ferry approach when Green Hand brass still whispers at the river.' },
  // The waterway continuation is a real campaign arc, not an invisible postscript.
  // Keep its durable milestones in the same chronicle so the player can see the
  // consequences of the choices they made after Echo Ward.
  { flag: 'waterway_river_ledger_closed', messageKey: 'Caldus closed the river ledger — walk the pilgrim watch in the Sunken Corridor before market rumors harden.' },
  { flag: 'waterway_pilgrim_watch_complete', messageKey: 'The pilgrim watch is complete — hear what Nib and the runners whisper at the Goblin Market.' },
  { flag: 'soft_ledger_silt_market_hush_collected', messageKey: 'The Soft Ledger hush reached Nib\'s stall — the crossing now has a quieter market price.' },
  { flag: 'waterway_market_fence_line_heard', messageKey: 'Nib\'s fence line exposed the wet brass chalk still feeding pilgrim rumors.' },
  { flag: 'waterway_fence_chalk_secured', messageKey: 'You recovered the wet brass chalk as proof before the rumor could harden.' },
  { flag: 'waterway_market_gossip_sealed', messageKey: 'Caldus burned the market gossip so pilgrims would stop paying rumor tax.' },
  { flag: 'waterway_silt_breach_known', messageKey: 'The burned chalk revealed claws under the ferry stones.' },
  { flag: 'waterway_silt_breach_scouted', messageKey: 'You mapped the kobold tunnel beneath the ferry chain.' },
  { flag: 'waterway_silt_breach_warded', messageKey: 'You warded the ferry mouth with bound Echo memory instead of feeding the claws coin or steel.' },
  { flag: 'waterway_silt_breach_hushed', messageKey: 'You hushed the ferry tunnel with stealth and left the kobolds no new story to sell.' },
  { flag: 'waterway_silt_breach_paid', messageKey: 'You paid the kobolds to leave the ferry silt alone.' },
  { flag: 'waterway_silt_breach_fought', messageKey: 'You fought the kobolds beneath the ferry chain and cleared the crossing by force.' },
  { flag: 'waterway_silt_breach_complete', messageKey: 'The ferry silt breach is quiet and the crossing is safe to report.' },
  { flag: 'waterway_silt_breach_reported_caldus', messageKey: 'Caldus sealed the ferry breach report in the pilgrim ledger.' },
  { flag: 'waterway_ferry_quiet_standing_acknowledged', messageKey: 'You stood watch at the quiet ferry and read what the crossing still feared.' },
  { flag: 'waterway_ferry_rumormonger_stung', messageKey: 'You exposed the hawker selling false claw rumors at the market.' },
  { flag: 'waterway_brass_invent_scheme_done', messageKey: 'You invented a new move after the brass smuggler arc closed.' },
  { flag: 'waterway_pilgrim_fear_named', messageKey: 'Mara named what pilgrims still fear at the ferry.' },
  { flag: 'waterway_post_brass_buyers_read', messageKey: 'You searched the river and mapped the leftover brass buyers.' },
  { flag: 'waterway_post_brass_fence_cased', messageKey: 'You cased Nib\'s fence for the last runner gossip.' },
  { flag: 'waterway_ferry_lantern_asked', messageKey: 'Caldus told you about the snapped ferry lantern and the empty chains.' },
  { flag: 'waterway_ferry_lantern_hung', messageKey: 'You hung a lantern on the ferry hook and left pilgrims a visible crossing.' },
  { flag: 'waterway_ferry_lantern_refused', messageKey: 'You left the ferry lantern unlit, keeping the crossing honest but unsettling.' },
];

export function questLearnedFromFlags(flags: Record<string, boolean> = {}): string[] {
  return LEARNED_MILESTONES.filter(item => Boolean(flags[item.flag])).map(item => item.messageKey);
}

export function questStakesMessage(
  flags: Record<string, boolean> = {},
  opening?: CampaignOpeningPlace | null,
): string {
  if (flags.waterway_river_ledger_closed) {
    if (flags.waterway_pilgrim_watch_named && !flags.waterway_pilgrim_watch_complete) {
      return 'Caldus closed the river ledger — walk the pilgrim watch in the Sunken Corridor before market rumors harden.';
    }
    if (
      flags.waterway_pilgrim_watch_complete
      && flags.soft_ledger_silt_crossing_hush
      && !flags.soft_ledger_silt_market_hush_collected
    ) {
      return 'The pilgrim watch is complete — collect the Soft Ledger hush at Nib\'s stall before the market rumor beat.';
    }
    if (flags.waterway_pilgrim_watch_complete && !flags.waterway_market_fence_line_heard) {
      return 'The pilgrim watch is complete — hear what Nib and the runners whisper at the Goblin Market.';
    }
    if (flags.waterway_market_fence_line_heard && !flags.waterway_fence_chalk_secured) {
      return 'The fence line points behind Nib\'s stall — recover the wet brass chalk before the rumor hardens.';
    }
    if (flags.waterway_fence_chalk_secured && !flags.waterway_market_gossip_sealed) {
      return 'The wet brass chalk is proof — return to Caldus at the shrine and seal the market gossip.';
    }
    if (flags.waterway_market_gossip_sealed && !flags.waterway_silt_breach_known) {
      return 'Burning the gossip chalk stirred claws under the ferry stones — ask Caldus what woke in the silt.';
    }
    if (flags.waterway_silt_breach_known && !flags.waterway_silt_breach_scouted) {
      return 'Caldus named the ferry threat — scout the silt breach under the chain at the Underground River.';
    }
    if (flags.waterway_silt_breach_scouted && !flags.waterway_silt_breach_complete) {
      return 'The kobold tunnel is exposed — quell the ferry silt breach before pilgrims cross.';
    }
    if (flags.waterway_silt_breach_complete && !flags.waterway_silt_breach_reported_caldus) {
      return 'The ferry breach is quiet — report to Caldus at the shrine so pilgrims stop paying rumor tax.';
    }
    if (
      flags.waterway_silt_breach_reported_caldus
      && !flags.waterway_ferry_quiet_standing_acknowledged
    ) {
      return 'Caldus sealed the breach report — stand watch at the quiet ferry in the Underground River.';
    }
    if (
      flags.waterway_ferry_quiet_standing_acknowledged
      && !flags.waterway_ferry_rumormonger_stung
    ) {
      return 'The ferry watch is logged — sting the hawker still selling claw rumors at the Goblin Market.';
    }
    if (
      flags.waterway_ferry_rumormonger_stung
      && !flags.waterway_brass_invent_scheme_done
    ) {
      return 'The rumor hawker is exposed — invent your next move at the Goblin Market or shrine.';
    }
    if (flags.waterway_brass_invent_scheme_done) {
      if (!flags.waterway_pilgrim_fear_named) {
        return 'The brass smuggler arc is closed — ask Mara what pilgrims still fear at the ferry.';
      }
      if (!flags.waterway_post_brass_buyers_read) {
        return 'Mara named the lingering fear — search the Underground River for leftover brass buyers.';
      }
      if (!flags.waterway_post_brass_fence_cased) {
        return 'The river buyers are mapped — case Nib\'s fence for leftover runner gossip.';
      }
      if (!flags.waterway_ferry_lantern_asked) {
        return 'The last runner gossip points to empty chains — ask Caldus about the snapped ferry lantern.';
      }
      if (flags.waterway_ferry_lantern_bought && !flags.waterway_ferry_lantern_hung) {
        return 'Nib\'s ferry lantern is ready — hang it on the snapped hook at the Underground River.';
      }
      if (
        !flags.waterway_ferry_lantern_bought
        && !flags.waterway_ferry_lantern_hung
        && !flags.waterway_ferry_lantern_refused
      ) {
        return 'The ferry lantern is still missing — buy one from Nib or repair the snapped hook with scrap at the river.';
      }
      if (flags.waterway_ferry_lantern_hung) {
        return 'The ferry lantern holds — the brass road is closed and the quiet crossing remains.';
      }
      if (flags.waterway_ferry_lantern_refused) {
        return 'The brass road is closed — empty ferry chains still worry pilgrims after you left the lantern unlit.';
      }
    }
  }
  if (
    flags.mara_pilgrim_pier_tip
    && flags.echo_charm_shrine_blessing
    && flags.waterway_river_ledger_closed
  ) {
    return 'Your pilgrim warning chain is complete — shrine blessing, Soft Ledger hush, and Mara\'s ferry chalk still ride the river.';
  }
  if (flags.echo_charm_shrine_blessing && !flags.soft_ledger_pilgrim_door) {
    return 'Carry Caldus\'s pilgrim hush-sign to the Soft Ledger — the side door opens paths, not potion discounts.';
  }
  if (
    flags.echo_charm_shrine_blessing
    && (flags.soft_ledger_pilgrim_door || flags.echo_pilgrim_hush_used)
    && !flags.mara_pilgrim_pier_tip
  ) {
    return 'The Soft Ledger opened the pilgrim side door — ask Mara in the Sunken Corridor about the quieter ferry approach.';
  }
  if (flags.mara_pilgrim_pier_tip && !flags.waterway_silt_heart_named) {
    return 'Mara named the quieter ferry approach — ask her about the deeper pulse where Green Hand brass still washes.';
  }
  if (flags.waterway_silt_heart_named && !flags.river_brass_scavenge_complete) {
    return 'The deeper pulse is named — clear the Green Hand brass silt at the Underground River.';
  }
  if (flags.river_brass_scavenge_complete && !flags.silt_heart_echo_settled) {
    return 'The river brass is cleared — answer the silt-heart pulse at the Underground River.';
  }
  if (flags.silt_heart_echo_settled && !flags.waterway_river_ledger_closed) {
    return 'The silt-heart is settled — return to Caldus at the shrine and close the river ledger.';
  }
  if (flags.echo_ward_bound && !flags.echo_charm_shrine_blessing) {
    return 'Present the Echo warning charm to Caldus — binding left pilgrims a hum that shrine mercy can still shape.';
  }
  if (flags.echo_ward_fought) {
    if (flags.muted_brass_dust_spent || flags.muted_brass_stealth_ready) {
      return 'Steel settled the haunt — you already spent muted brass dust on a quiet crossing.';
    }
    return 'Steel ended the crypt haunt — muted brass dust in your pack still buys one Stealth advantage.';
  }
  if (flags.echo_ward_silenced) {
    if (flags.muted_brass_dust_spent || flags.muted_brass_stealth_ready) {
      return 'The crypt went mute and the dust is spent — bandit shadows already met your hushed steps.';
    }
    return 'The crypt warning is gone — use muted brass dust before the next Stealth beat that cannot echo.';
  }
  if (flags.echo_ward_complete && flags.echo_ward_bound && !flags.echo_charm_shrine_blessing) {
    return 'The Echo Ward is bound — present the warning charm to Caldus at the shrine before the pilgrim road closes.';
  }
  if (flags.echo_ward_complete && flags.echo_ward_fought) {
    if (flags.muted_brass_dust_spent || flags.muted_brass_stealth_ready) {
      return 'Steel settled the Echo Ward — Caldus mourns the missing warning at the shrine bell.';
    }
    return 'Steel ended the Echo Ward — Caldus waits at the shrine while muted brass dust still buys one quiet crossing.';
  }
  if (flags.echo_ward_complete && flags.echo_ward_silenced) {
    return 'The Echo Ward went mute in the crypt — Caldus keeps a hollow quiet at the shrine that steel or binding would have spared.';
  }
  if (flags.echo_ward_complete) {
    return 'The crypt ward is settled — talk to Caldus at the Shrine of the Forgotten about how the bell\'s echo changed.';
  }
  if (flags.echo_ward_quest_accepted) {
    return 'The Echo Ward waits in the Forgotten Crypt — study it, disarm the glyph, then choose bind or silence.';
  }
  if (flags.green_hand_campaign_complete && flags.echo_ward_quest_offered && !flags.echo_ward_quest_accepted) {
    return 'Caldus names the Echo Ward — ask him at the shrine, then descend to the Forgotten Crypt.';
  }
  if (flags.green_hand_coda_ready && !flags.green_hand_campaign_complete) {
    return 'The brass road ends at the river — Caldus at the shrine will judge how you walked it.';
  }
  if (flags.river_brass_scavenge_recovered && !flags.river_brass_scavenge_complete) {
    return 'The river seals are proof enough — return to Caldus at the Shrine of the Forgotten to close the brass ledger.';
  }
  if (flags.river_brass_scavenge_known && !flags.river_brass_scavenge_complete) {
    return 'Green Hand brass still washes the Underground River — bargain, pay, or fight the scavengers.';
  }
  if (flags.green_hand_camp_fallout_known && !flags.green_hand_camp_fallout_complete) {
    return 'Bandit runners want their cut of the Green Hand brass that used to cross their camp.';
  }
  if (flags.broken_moon_wharf_known && !flags.broken_moon_wharf_complete) {
    if (flags.broken_moon_sera_exposed) {
      return 'Sera\'s crate seals are proof enough — return to Caldus at the Shrine of the Forgotten before camp heat rises.';
    }
    return 'The Broken Moon Wharf holds the last shrine-brass crate — negotiate with Sera or cut the pier fight short.';
  }
  if (flags.green_hand_adventure_complete && !flags.broken_moon_wharf_complete) {
    return 'Soft Ledger scrap names the Broken Moon Wharf — the pier is the next brass knot.';
  }
  if (flags.green_hand_vex_exposed && !flags.green_hand_adventure_complete) {
    return 'Vex\'s manifests are proof enough — return to Caldus at the Shrine of the Forgotten before chasing the wharf lead.';
  }
  if (flags.green_hand_quest_complete && !flags.green_hand_adventure_complete) {
    if (flags.green_hand_toll_intimidated) {
      return 'Fear opened the Moonbroken pier — show the courier mark at Soft Ledger before Green Hand fences forget the threat.';
    }
    if (flags.green_hand_toll_deceived) {
      return 'A courier lie opened the pier — prove the mark at Soft Ledger before Vex tests whether the introduction was true.';
    }
    if (flags.green_hand_toll_paid) {
      return 'Gold bought the quiet at Moonbroken Landing — the courier and north yard still move stolen shrine metal.';
    }
    if (flags.green_hand_toll_fought) {
      return 'Steel cut the false toll rope — follow the courier and ledger before the yard hears how loud you were.';
    }
    return 'The toll is quiet but the courier and north yard still move stolen shrine metal.';
  }
  if (flags.green_hand_quest_complete) {
    return 'The false toll is quiet — follow the courier, ledger, and yard before the wharf.';
  }
  if (flags.green_hand_quest_accepted) {
    if (flags.green_hand_toll_persuade_failed) {
      return 'Persuasion is spent at the Moonbroken Landing — pay the toll or cut the false toll rope with steel.';
    }
    return 'False Green Hand tolls still ring at the Moonbroken Landing — ask the price, talk him down, bluff or threaten once, pay, or cut the rope.';
  }
  if (flags.caldus_warden_victory_reported) {
    return 'Caldus named the next road — ask him about the Green Hand tolls, then travel past the Goblin Market.';
  }
  if (flags.chapter_one_complete) {
    return 'The cellar can breathe again — tell Caldus the Warden fell, then the campaign continues.';
  }
  if (!flags.bell_quest_accepted) {
    const place = opening?.location?.trim() ?? '';
    const visited = new Set(opening?.visitedLocations ?? []);
    if (place) visited.add(place);
    if (visited.has('The Shrine of the Forgotten')) {
      return 'Someone below the shrine needs answers before the echoes spill into the village.';
    }
    if (place && place !== 'The Whispering Cellar') {
      return 'The cellar is behind you. Continue toward the shrine.';
    }
    return 'The Whispering Cellar still holds its secrets — inspect the stone, listen, and follow what you find.';
  }
  if (!flags.bell_quest_complete) {
    return 'Without the bell, Caldus cannot quiet the Vault — and the echoes will spread.';
  }
  if (!flags.vault_hint_given && !flags.vault_unlocked) {
    return 'The bell is home, but Caldus still owes you the truth about what lies beneath.';
  }
  return 'The Vault of Echoes must be silenced at its source — the Bell Warden waits below.';
}

export function questJournalSnippets(
  events: JournalEvent[],
  categories: JournalCategory[] = ['quest', 'talk', 'discover', 'rewards'],
  limit = 4,
): JournalEvent[] {
  const picked: JournalEvent[] = [];
  for (let i = events.length - 1; i >= 0 && picked.length < limit; i -= 1) {
    const event = events[i];
    const category = classifyJournalCategory(event);
    if (categories.includes(category)) {
      picked.unshift(event);
    }
  }
  return picked;
}

export function questObjectiveWhy(active: QuestStep | null, flags: Record<string, boolean> = {}): string {
  if (!active) return '';
  switch (active.id) {
    case 'bell_quest_accepted':
      if (flags.bell_quest_accepted) {
        return 'Caldus trusts you to recover sacred metal before the echoes worsen.';
      }
      if (/reached the shrine/i.test(active.hint) || /^Ask about the stolen/i.test(active.label)) {
        return 'The shrine is where you learn who took the bell.';
      }
      if (/behind you/i.test(active.hint)) {
        return 'The trail leaves the cellar. The shrine is the next place to ask.';
      }
      return 'The stone panel and the dark beyond it are the first things this cellar will answer.';
    case 'bell_acquired':
      return 'Nib trades in secrets as much as goods — the bell is the proof Caldus needs.';
    case 'bell_quest_complete':
      return 'Returning the bell restores the shrine and unlocks Caldus’s next counsel.';
    case 'vault_hint_given':
      return 'Only Caldus knows how to reach the Vault once the bell rings true again.';
    case 'chapter_one_complete':
      return 'The Bell Warden feeds on stolen sound — leave it undefeated and the depths stay hungry.';
    case 'caldus_warden_victory_reported':
      return 'Caldus needs the Warden’s fall in his own words before he names what still stirs at the Landing.';
    case 'green_hand_quest_accepted':
      if (flags.green_hand_quest_accepted) {
        return 'The charge is accepted — Moonbroken Landing waits past the Goblin Market.';
      }
      return 'Ask Caldus what moves stolen shrine metal now that the cellar is quiet.';
    case 'green_hand_quest_complete':
      if (flags.green_hand_toll_persuade_failed) {
        return 'The toll scarred — steel or gold may be the only language Rell hears now.';
      }
      return 'The rope is quiet, but brass still moves through courier, ledger, and north yard.';
    case 'green_hand_courier_met':
      return 'The courier’s tip opens the Soft Ledger Cut — the north route is on paper now.';
    case 'green_hand_north_yard_known':
      if (flags.green_hand_vex_exposed && !flags.green_hand_adventure_complete) {
        return 'The manifests are proof enough — return to Caldus at the Shrine of the Forgotten before chasing the wharf lead.';
      }
      return 'Vex prices hush from how you silenced Rell — read the ledger before the North Brass Yard.';
    case 'green_hand_adventure_complete':
      return 'Yard quiet is not war’s end — ledger scrap still names the Broken Moon pier.';
    case 'broken_moon_wharf_known':
      if (flags.broken_moon_sera_exposed && !flags.broken_moon_wharf_complete) {
        return 'Sera’s crate seals are proof enough — return to Caldus at the Shrine of the Forgotten before camp heat rises.';
      }
      return 'Soft Ledger scrap points to Sera’s last shrine-brass crate under a broken moon.';
    case 'broken_moon_wharf_complete':
      return 'The pier crate is settled — bandit camp heat is the next brass knot.';
    case 'green_hand_camp_fallout_known':
      return 'Camp runners want their cut of the Green Hand brass that used to cross their tents.';
    case 'green_hand_camp_fallout_complete':
      return 'The camp heat cooled — river silt still washes stolen shrine metal.';
    case 'river_brass_scavenge_known':
      if (flags.river_brass_scavenge_recovered && !flags.river_brass_scavenge_complete) {
        return 'The river seals are proof enough — return to Caldus at the Shrine of the Forgotten to close the brass ledger.';
      }
      return 'Green Hand brass still washes the Underground River — bargain, pay, or fight the scavengers.';
    case 'river_brass_scavenge_complete':
      return 'River silt is cleared — Caldus at the shrine closes the brass war with how you walked it.';
    case 'green_hand_coda_ready':
      return 'Return to Caldus — he settles lasting consequences from the brass road you chose.';
    case 'green_hand_campaign_complete':
      return 'The Green Hand war is closed — Caldus names a different threat beneath the crypt.';
    case 'echo_ward_quest_accepted':
      return 'The returned bell hums wrong — accept Caldus’s Echo Ward charge before the crypt claims you.';
    case 'echo_ward_complete':
      return 'The haunt is settled — pilgrims and shrine mercy still echo how you bound or silenced it.';
    case 'chapter_two_pilgrim_epilogue':
      // The engine keeps this spine id while its packaged objective advances
      // through the waterway coda; reuse the same projection as the banner so
      // the explanatory line never reopens an earlier beat.
      return questStakesMessage(flags);
    default:
      return '';
  }
}
