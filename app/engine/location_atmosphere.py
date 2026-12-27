"""State-aware arrival atmosphere for Chapter One locations.

Static ``Location.arrival_beat`` remains the first-visit baseline catalog line.
When quest state changes the place, the player should hear and see that — on
return travel and in ScenePackage facts — without inventing mechanical outcomes.
"""

from __future__ import annotations

from .srd_chapter_one_facts import (
    BANDIT_SHRINE_EVIDENCE_FLAG,
    CHAPTER_ONE_BANDIT_CAMP_LOCATION,
    FLAG_BANDIT_SOCIAL_CHALLENGE_DONE,
    FLAG_BANDIT_STEALTH_CHALLENGE_DONE,
)
from .locations import LOCATIONS
from .models import CharacterState

BANDIT_CAMP = CHAPTER_ONE_BANDIT_CAMP_LOCATION
SHRINE = "The Shrine of the Forgotten"
MARKET = "The Goblin Market"
PIT = "The Bell Warden's Pit"
CELLAR = "The Whispering Cellar"
CORRIDOR = "The Sunken Corridor"
VAULT = "The Vault of Echoes"
CRYPT = "The Forgotten Crypt"
RIVER = "The Underground River"
LANDING = "The Moonbroken Landing"
SOFT_LEDGER = "The Soft Ledger Cut"
BRASS_YARD = "The North Brass Yard"
WHARF = "The Broken Moon Wharf"


def location_arrival_atmosphere(character: CharacterState) -> str:
    """Best single atmosphere line for the hero's current location and quest state."""
    location = character.location
    catalog = LOCATIONS.get(location)
    baseline = catalog.arrival_beat if catalog else ""
    flags = character.quest_flags

    if location == BANDIT_CAMP:
        if flags.get("chapter_one_complete"):
            if flags.get("mc_helped_bandit"):
                return (
                    "Ash cools in abandoned cookfires. The runner you spared is long gone — "
                    "only the empty drill-yard remembers that mercy after the Bell Warden fell."
                )
            if flags.get("mc_refused_bandit"):
                return (
                    "Ash cools where hard justice left a colder camp. The corner that held a wounded "
                    "runner stays empty under the quiet after the Vault."
                )
            if flags.get(BANDIT_SHRINE_EVIDENCE_FLAG):
                return (
                    "Cookfires are dead. The ledger is gone from this yard — the market and shrine "
                    "already felt that theft, and the Warden's silence seals the chapter."
                )
            return (
                "The bandit yard is quiet under the chapter's end. Wind picks at cold ash where "
                "drills once rattled."
            )
        if flags.get(BANDIT_SHRINE_EVIDENCE_FLAG):
            if not flags.get("bandit_captain_stash_looted"):
                return (
                    "Cookfires smolder untended. The captain's drill-yard is empty — "
                    "a false-bottom cot still waits if you returned for the abandoned stash."
                )
            return (
                "Cookfires smolder untended. The captain's drill-yard is empty — "
                "whoever held the shrine ledger is gone, and the camp knows it."
            )
        if flags.get("bandit_camp_alerted"):
            return (
                "Sentries pace with drawn steel. Rough laughter has thinned — "
                "the camp knows an outsider slipped through."
            )
        if flags.get(FLAG_BANDIT_STEALTH_CHALLENGE_DONE) and flags.get(
            FLAG_BANDIT_SOCIAL_CHALLENGE_DONE
        ):
            return (
                "The captain's tent is still watched. Soft approaches already failed — "
                "steel may be the only way left to the shrine goods ledger."
            )
        return baseline

    if location == SHRINE:
        if flags.get("silt_heart_echo_settled"):
            if not flags.get("waterway_river_ledger_closed"):
                return (
                    "Caldus keeps the river ledger open by the altar — the silt-heart is still, "
                    "and the shrine pages still need the word of how your Echo rite ended in the mud."
                )
            if flags.get("waterway_pilgrim_watch_named") and not flags.get(
                "waterway_pilgrim_watch_complete"
            ):
                return (
                    "Caldus closed the river ledger — he named a quiet pilgrim watch in the "
                    "Sunken Corridor before Nib's fence rumor hardens at market."
                )
            if flags.get("waterway_pilgrim_watch_complete") and not flags.get(
                "waterway_market_gossip_sealed"
            ):
                return (
                    "Caldus closed the Green Hand river — Nib's market fence still carries wet "
                    "brass gossip from the silt, and the shrine will burn that line when you bring proof."
                )
            if flags.get("waterway_market_gossip_sealed"):
                from .waterway_silt_breach import (
                    FLAG_BREACH_COMPLETE,
                    FLAG_BREACH_KNOWN,
                    FLAG_BREACH_REPORTED,
                    FLAG_BREACH_SCOUTED,
                    silt_breach_eligible,
                )

                if silt_breach_eligible(flags) and not flags.get(FLAG_BREACH_KNOWN):
                    return (
                        "Caldus burned the rumor chalk — kobold claws still stir under the ferry "
                        "stones, and pilgrims need the threat named."
                    )
                if silt_breach_eligible(flags) and flags.get(FLAG_BREACH_KNOWN) and not flags.get(
                    FLAG_BREACH_SCOUTED
                ):
                    return (
                        "Caldus burned Nib's rumor chalk — kobold claws still scratch silt under "
                        "the ferry stones. Pilgrims need the river scouted before they cross blind."
                    )
                if silt_breach_eligible(flags) and flags.get(FLAG_BREACH_SCOUTED):
                    return (
                        "Caldus keeps the burned chalk ash by the ledger — the ferry nest is open, "
                        "and the shrine waits on how you quiet the kobolds under the stones."
                    )
                if flags.get(FLAG_BREACH_COMPLETE) and not flags.get(FLAG_BREACH_REPORTED):
                    return (
                        "The ferry nest is quiet, but Caldus still needs the shrine word of how "
                        "you quelled the silt breach."
                    )
                if flags.get(FLAG_BREACH_REPORTED):
                    from .waterway_silt_breach import (
                        FLAG_FERRY_STANDING,
                        FLAG_INVENT_SCHEME_DONE,
                        FLAG_PILGRIM_FEAR_NAMED,
                        FLAG_RUMORMONGER_STUNG,
                    )

                    if not flags.get(FLAG_FERRY_STANDING):
                        return (
                            "Caldus closed the claw rumor in the ferry ledger — he asked you to "
                            "stand one honest watch at the quiet crossing."
                        )
                    if not flags.get(FLAG_RUMORMONGER_STUNG):
                        return (
                            "Caldus closed the quiet ferry watch — a hawker at Nib's stall still "
                            "sells claw fright the nest already slept."
                        )
                    if not flags.get(FLAG_INVENT_SCHEME_DONE):
                        return (
                            "Caldus closed the rumor tax — Nib's fence still wants one honest "
                            "scheme against the brass chalk smugglers."
                        )
                    from .waterway_silt_breach import (
                        FLAG_POST_BRASS_BUYERS_READ,
                        FLAG_POST_BRASS_FENCE_CASED,
                    )

                    fear_named = bool(flags.get(FLAG_PILGRIM_FEAR_NAMED))
                    buyers_read = bool(flags.get(FLAG_POST_BRASS_BUYERS_READ))
                    fence_cased = bool(flags.get(FLAG_POST_BRASS_FENCE_CASED))
                    if fear_named and buyers_read and fence_cased:
                        from .waterway_silt_breach import (
                            FLAG_FERRY_LANTERN_HUNG,
                            FLAG_FERRY_LANTERN_REFUSED,
                        )

                        if flags.get(FLAG_FERRY_LANTERN_HUNG):
                            return (
                                "Caldus keeps the brass road closed — a quiet ferry lantern now "
                                "hangs on the snapped hook, and empty chains read as empty."
                            )
                        if flags.get(FLAG_FERRY_LANTERN_REFUSED):
                            return (
                                "Caldus keeps the brass road closed — pilgrims still hesitate at "
                                "empty ferry chains after you left the snapped lantern unlit."
                            )
                        return (
                            "Caldus keeps the brass road closed — leftover pilgrim fear is named "
                            "and the snapped ferry lantern still waits on the river hook."
                        )
                    if fear_named and buyers_read:
                        return (
                            "Caldus keeps the brass road closed — leftover fear is named and the "
                            "river showed no buyers, but Nib's fence still wants a leftover gossip case."
                        )
                    if fear_named:
                        return (
                            "Caldus keeps the brass road closed — Mara already named leftover "
                            "pilgrim fear, and the river still wants a buyer search."
                        )
                    if buyers_read:
                        return (
                            "Caldus keeps the brass road closed — the river already showed no "
                            "buyers, and Mara in the corridor can still name leftover pilgrim fear."
                        )
                    return (
                        "Caldus keeps the brass road closed — Mara in the corridor can still "
                        "name leftover pilgrim fear, and the river still wants a buyer search."
                    )
        if (
            flags.get("green_hand_campaign_complete")
            and flags.get("echo_ward_complete")
            and not flags.get("waterway_silt_heart_named")
            and not flags.get("silt_heart_echo_settled")
        ):
            if flags.get("echo_ward_bound"):
                return (
                    "Caldus keeps the returned bell near the altar — a faint brass hum still warns "
                    "pilgrims. Mara in the corridor still hears a deeper pulse under the ferry stones."
                )
            if flags.get("echo_ward_silenced"):
                return (
                    "Caldus tends the shrine in a silence that unsettles him — the Echo Ward went dark "
                    "in the crypt. Mara in the corridor still hears a deeper pulse under the ferry stones."
                )
            if flags.get("echo_ward_fought"):
                return (
                    "Caldus rubs a nick on the returned bell — steel ended the Echo Ward, and Mara "
                    "in the corridor still hears a deeper pulse under the ferry stones."
                )
        if flags.get("echo_ward_complete"):
            if flags.get("echo_ward_bound"):
                return (
                    "Caldus keeps the returned bell near the altar — a faint brass hum still warns "
                    "pilgrims that shrine metal must not be fenced. He heard you bound the Echo Ward."
                )
            if flags.get("echo_ward_silenced"):
                return (
                    "Caldus tends the shrine in a silence that unsettles him — the Echo Ward went dark "
                    "in the crypt, and he will not pretend the missing warning costs nothing."
                )
            if flags.get("echo_ward_fought"):
                return (
                    "Caldus rubs a nick on the returned bell — he heard you ended the Echo Ward in steel. "
                    "Pilgrims are safe, but the warning died with the haunt."
                )
        if flags.get("green_hand_campaign_complete"):
            if flags.get("green_hand_lasting_steel_heat"):
                return (
                    "Caldus tends the shrine with a hard eye — he closed the Green Hand war counting your steel, "
                    "and Nib's heat still shadows pilgrim purses."
                )
            if flags.get("green_hand_lasting_quiet_favor"):
                return (
                    "Caldus keeps the returned bell steady — he named you a quiet hand after the brass war closed, "
                    "and the shrine favors word and coin over blood."
                )
            if flags.get("green_hand_lasting_mixed_standing"):
                return (
                    "Caldus weighs a mixed ledger by the altar — the Green Hand campaign is closed, "
                    "yet the market stays wary of your road."
                )
            return (
                "The shrine feels settled after Caldus closed the Green Hand brass war — "
                "false tolls and fenced shrine metal are done."
            )
        if flags.get("green_hand_coda_ready"):
            return (
                "Caldus waits by the cracked altar — the brass road from landing to river is broken, "
                "and he will close the Green Hand war when you report."
            )
        if flags.get("river_brass_scavenge_complete"):
            if flags.get("river_brass_scavenge_fought"):
                return (
                    "Caldus keeps the returned bell steady, yet river mud still ghosts the shrine steps — "
                    "steel ended Green Hand scavengers in the silt below."
                )
            if flags.get("river_brass_scavenge_recovered"):
                return (
                    "Caldus sorts silt-stained seals by the altar — he heard you hauled river-crate proof "
                    "from the Underground River without another pier brawl."
                )
            if flags.get("river_brass_scavenge_paid") or flags.get("river_brass_scavenge_deal"):
                return (
                    "Caldus tends the shrine in a calmer hush — word reached him the river scavengers "
                    "left their Green Hand crate for coin or bargain, not blood."
                )
            return (
                "The shrine air feels lighter — Caldus heard the Underground River silt no longer carries "
                "Green Hand brass in the current."
            )
        if flags.get("broken_moon_wharf_complete"):
            if flags.get("broken_moon_sera_defeated"):
                return (
                    "Caldus listens past the quiet bell — dock steel at the broken-moon pier still echoes "
                    "in pilgrim whispers."
                )
            if flags.get("broken_moon_sera_exposed"):
                return (
                    "Caldus weighs copied broken-moon seals by the altar — the last pier crate closed "
                    "before bandit runners chased the brass inland."
                )
            return (
                "Caldus tends the shrine knowing the Broken Moon Wharf went dark — "
                "the north brass road broke at the pier before the river mud stirred."
            )
        if flags.get("caldus_warden_victory_reported"):
            return (
                "The shrine feels settled. Caldus tends the returned bell, listening past the quiet "
                "for a deeper pulse that has not yet named itself."
            )
        if flags.get("chapter_one_complete"):
            return (
                "The shrine feels settled, yet Caldus watches the door — "
                "he still waits to hear how the Bell Warden fell."
            )
        if flags.get("bell_quest_complete"):
            return (
                "The shrine feels steadier with its brass returned; "
                "Caldus keeps a quieter vigil by the altar."
            )
        if flags.get("bell_quest_accepted"):
            return (
                "Caldus waits by the cracked altar, listening for news of the stolen shrine bell."
            )
        return baseline

    if location == MARKET:
        if flags.get("silt_heart_echo_settled") and flags.get("waterway_river_ledger_closed"):
            from .waterway_silt_coda import (
                waterway_fence_chalk_pending,
                waterway_fence_line_pending,
                waterway_gossip_seal_pending,
            )

            if waterway_fence_line_pending(flags):
                return (
                    "Nib's stall still glitters, but post-war pilgrims buy wet brass rumors — "
                    "shrine brass stopped moving through the silt, and his fence still sells the leftover talk."
                )
            if waterway_fence_chalk_pending(flags):
                return (
                    "Nib taps the loose fence board behind his stall — post-war pilgrims still buy "
                    "rumors written in wet brass chalk."
                )
            if waterway_gossip_seal_pending(flags):
                return (
                    "Wet brass chalk still rides your pack — Caldus at the shrine must burn the rumor "
                    "line before pilgrims pay Nib's fence tax again."
                )
            if flags.get("waterway_market_gossip_sealed"):
                if flags.get("waterway_silt_breach_complete"):
                    from .waterway_silt_breach import (
                        FLAG_FERRY_STANDING,
                        FLAG_INVENT_SCHEME_DONE,
                        FLAG_RUMORMONGER_STUNG,
                    )

                    if flags.get(FLAG_FERRY_STANDING) and not flags.get(FLAG_RUMORMONGER_STUNG):
                        return (
                            "Nib's fence still hides a hawker selling claw fright — Caldus sealed "
                            "the real threat, but rumor tax still walks the stall."
                        )
                    if flags.get(FLAG_RUMORMONGER_STUNG) and not flags.get(FLAG_INVENT_SCHEME_DONE):
                        return (
                            "Nib's board still carries brass chalk ghosts — invent a scheme "
                            "against the remaining smuggler path."
                        )
                    if flags.get(FLAG_INVENT_SCHEME_DONE):
                        from .waterway_silt_breach import (
                            FLAG_FERRY_LANTERN_HUNG,
                            FLAG_FERRY_LANTERN_REFUSED,
                        )

                        if flags.get(FLAG_FERRY_LANTERN_HUNG):
                            return (
                                "Nib's board is quiet — the brass road is closed, and a quiet "
                                "ferry lantern now hangs on the river hook."
                            )
                        if flags.get(FLAG_FERRY_LANTERN_REFUSED):
                            return (
                                "Nib's board still carries pilgrim fear — empty ferry chains "
                                "after you left the snapped lantern unlit."
                            )
                        return (
                            "Nib's board only carries pilgrim fear now — the brass road is closed, "
                            "and leftover chalk ghosts are not fresh runners."
                        )
                    return (
                        "Nib's fence stays quiet after the ferry nest slept — pilgrims still talk, "
                        "but the claw rumor lost its heat."
                    )
                return (
                    "Nib's fence went quiet after Caldus burned the rumor chalk — shrine brass talk "
                    "no longer sells, but ferry pilgrims still fear claws in the silt."
                )
        if (
            flags.get("green_hand_campaign_complete")
            and flags.get("echo_ward_complete")
            and not flags.get("waterway_silt_heart_named")
            and not flags.get("silt_heart_echo_settled")
        ):
            if flags.get("echo_ward_bound"):
                return (
                    "Nib's stall still glitters — pilgrims still whisper about a bound warning charm, "
                    "and Mara still hears a deeper pulse at the Underground River."
                )
            if flags.get("echo_ward_silenced"):
                return (
                    "Nib's stall still glitters — muted brass from the hushed crypt haunt is not his "
                    "price chalk, and Mara still hears a deeper pulse at the Underground River."
                )
            if flags.get("echo_ward_fought"):
                return (
                    "Nib's stall still glitters — muted brass from the crypt haunt you broke in steel "
                    "is not his price chalk, and Mara still hears a deeper pulse at the Underground River."
                )
        if flags.get("echo_ward_bound"):
            return (
                "Nib's stall still glitters, but pilgrims whisper about a warning charm — "
                "he heard you bound the crypt haunt and sends shrine brass talk back to Caldus."
            )
        if flags.get("echo_ward_silenced"):
            return (
                "Nib pretends not to listen, yet his claws still — "
                "market gossip says the crypt went mute, and muted brass dust is not his price chalk."
            )
        if flags.get("echo_ward_fought"):
            return (
                "Nib's stall still glitters, but scavengers whisper — "
                "you scraped muted brass from a haunt you broke in steel, not rite."
            )
        if flags.get("green_hand_campaign_complete"):
            from .waterway_silt_coda import waterway_fence_chalk_pending

            if waterway_fence_chalk_pending(flags):
                if flags.get("green_hand_toll_intimidated") or flags.get("green_hand_toll_fought"):
                    return (
                        "Nib's claws stay tight — fence runners still watch your landing steel, "
                        "and the loose board behind his stall smells of rusted nails."
                    )
                if flags.get("green_hand_toll_deceived") and not flags.get("green_hand_named_fence"):
                    return (
                        "Nib will not look you in the eye — the courier story from the landing "
                        "is still being weighed behind his stall."
                    )
                if flags.get("green_hand_named_fence") or (
                    flags.get("green_hand_toll_persuaded")
                    and not flags.get("green_hand_toll_intimidated")
                    and not flags.get("green_hand_toll_deceived")
                ):
                    return (
                        "Nib's stall stays open to a quiet landing name — wet brass chalk still waits "
                        "behind the loose fence board if you search it."
                    )
                return (
                    "Nib taps the loose fence board behind his stall — post-war pilgrims still buy "
                    "rumors written in wet brass chalk."
                )
            if flags.get("green_hand_lasting_steel_heat"):
                return (
                    "Nib's claws tighten on his counter — Caldus closed the brass war counting your steel, "
                    "and Green Hand heat still warms every potion price chalk."
                )
            if flags.get("green_hand_lasting_quiet_favor"):
                return (
                    "Nib sells charms under a softer hush — Caldus named you a quiet hand, "
                    "and shrine favor cools his potion surcharges for now."
                )
            if flags.get("green_hand_lasting_mixed_standing"):
                return (
                    "Nib mutters over mixed Green Hand gossip — the campaign closed at the shrine, "
                    "but his stall still measures quiet against steel on your road."
                )
            return (
                "Market noise thins when shrine brass talk dies — Nib heard Caldus closed the Green Hand war."
            )
        if flags.get("green_hand_coda_ready"):
            return (
                "Nib keeps glancing toward the shrine road — word says Caldus waits to close the Green Hand brass war."
            )
        if flags.get("river_brass_scavenge_complete"):
            if flags.get("river_brass_scavenge_fought"):
                return (
                    "Nib's stall still glitters, but wet-boot gossip says steel took the river silt scavengers — "
                    "Green Hand crate dust still warms his price chalk."
                )
            if flags.get("river_brass_scavenge_paid") or flags.get("river_brass_scavenge_deal"):
                return (
                    "Nib minds his charms while travelers mutter — coin or bargain cleared the river brass crate, "
                    "and fences breathe easier for a day."
                )
            return (
                "Market noise thins when river mud tracks in — Nib heard the Underground River silt went quiet."
            )
        if flags.get("broken_moon_wharf_complete"):
            if flags.get("broken_moon_sera_defeated"):
                return (
                    "Nib's claws tighten on his counter — pier steel at the broken moon still heats every "
                    "shrine-brass rumor."
                )
            return (
                "Nib sells charms under pier gossip — the Broken Moon Wharf crate closed, and broken-moon brass "
                "stopped walking his fences."
            )
        if flags.get("chapter_one_complete"):
            if flags.get("nib_ledger_bargain_gold"):
                return (
                    "Nib's stall still glitters, but he flinches when you approach — "
                    "hush gold from the ledger silence still cools the counter."
                )
            if flags.get("nib_ledger_bargain_resolved"):
                return (
                    "Market noise goes on. Nib sells charms under the quiet after the Vault, "
                    "still measuring you for the ledger bargain he closed."
                )
            if flags.get("caldus_warden_victory_reported"):
                return (
                    "Market noise goes on; Nib hawks charms under the quiet after Caldus "
                    "heard the Bell Warden fell."
                )
            return (
                "Market noise goes on, but Nib keeps glancing toward the shrine — "
                "news of the Vault silence has reached him."
            )
        if flags.get("nib_ledger_bargain_resolved"):
            return (
                "Nib's stall still glitters with mismatched charms, "
                "but his eyes track you — the ledger confrontation is not forgotten."
            )
        if flags.get(BANDIT_SHRINE_EVIDENCE_FLAG):
            return (
                "Market noise continues, yet Nib glances at your pack — "
                "he can smell trouble when shrine goods proof walks into his stall."
            )
        if (
            flags.get("mc_freed_prisoner")
            and not flags.get("mc_freed_prisoner_noisy")
            and not flags.get("chapter_one_complete")
        ):
            return (
                "Market noise continues, yet Nib's claws ease when he sees you — "
                "word of the quiet vault free softens his potion prices."
            )
        if flags.get("mc_abandoned_prisoner") and not flags.get("chapter_one_complete"):
            return (
                "Market noise continues, yet Nib keeps one ear cocked as if vault chains "
                "still answer — abandoned prisoners heat his stall."
            )
        if flags.get("river_chain_secured") and not flags.get("chapter_one_complete"):
            return (
                "Market noise continues, yet Nib nods at news from the flooded road — "
                "Mara's secured ferry softens his potion prices while goods move safer."
            )
        if flags.get("bell_acquired") or flags.get("bell_quest_complete"):
            return (
                "Nib minds his stall of mismatched charms. The stolen shrine bell "
                "is no longer his problem to hawk."
            )
        return baseline

    if location == PIT:
        if flags.get("chapter_one_complete"):
            return (
                "The pit is quiet. Shackled bells hang still where the Bell Warden fell."
            )
        if flags.get("mc_freed_prisoner") and flags.get("vault_unlocked"):
            return (
                "Chalk scrapes mark a frantic route down the pit rim — the freed vault scribe "
                "passed this way. Below, the Bell Warden stirs, bells rattling as if searching "
                "for a voice that already escaped."
            )
        if flags.get("mc_abandoned_prisoner") and flags.get("vault_unlocked"):
            return (
                "A second set of chains scrapes somewhere above the pit — the vault prisoner "
                "you left behind still answers when the Bell Warden's bells toll. "
                "The Warden itself stirs in the ring of scorched stone."
            )
        if flags.get("vault_unlocked"):
            return baseline
        return baseline

    if location == CELLAR:
        if flags.get("chapter_one_complete"):
            return (
                "The cellar stairs feel familiar now — a safe refuge after the chapter's storm."
            )
        if flags.get("cellar_panel_opened"):
            return (
                "A cold draft curls around the old stone stairs; "
                "the opened panel still breathes toward the sunken corridor."
            )
        return baseline

    if location == CORRIDOR:
        if flags.get("silt_heart_echo_settled"):
            if flags.get("waterway_river_ledger_closed") and not flags.get(
                "waterway_pilgrim_watch_complete"
            ):
                return (
                    "Wet chalk still streaks the flood stones. Caldus named a pilgrim watch here "
                    "before market gossip hardens at the Goblin Market."
                )
            if flags.get("waterway_silt_breach_complete"):
                if not flags.get("waterway_silt_breach_reported_caldus"):
                    return (
                        "The corridor still breathes toward a quiet ferry — Caldus at the shrine "
                        "still needs the word of how the nest slept."
                    )
                if not flags.get("waterway_ferry_quiet_standing_acknowledged"):
                    return (
                        "The corridor still leads to a quiet ferry — Caldus asked you to stand "
                        "one honest watch at the crossing."
                    )
                from .waterway_silt_breach import (
                    FLAG_INVENT_SCHEME_DONE,
                    FLAG_PILGRIM_FEAR_NAMED,
                    FLAG_RUMORMONGER_STUNG,
                )

                if not flags.get(FLAG_RUMORMONGER_STUNG):
                    return (
                        "The corridor still leads toward the Goblin Market — a hawker at Nib's "
                        "fence still sells ferry claw rumors."
                    )
                if not flags.get(FLAG_INVENT_SCHEME_DONE):
                    return (
                        "The corridor still leads to Nib's market fence — the brass chalk trail "
                        "wants one honest invent."
                    )
                if flags.get(FLAG_PILGRIM_FEAR_NAMED):
                    from .waterway_silt_breach import (
                        FLAG_FERRY_LANTERN_HUNG,
                        FLAG_FERRY_LANTERN_REFUSED,
                    )

                    if flags.get(FLAG_FERRY_LANTERN_HUNG):
                        return (
                            "The corridor still breathes under Mara's named fear — a quiet ferry "
                            "lantern now hangs on the river hook, and empty chains read as empty."
                        )
                    if flags.get(FLAG_FERRY_LANTERN_REFUSED):
                        return (
                            "The corridor still breathes under Mara's named fear — empty ferry "
                            "chains after you left the snapped lantern unlit."
                        )
                    return (
                        "The corridor still breathes under Mara's named fear — empty ferry chains "
                        "after the brass road closed, not living claws."
                    )
                return (
                    "The corridor still breathes toward Mara — pilgrims still fear empty ferry "
                    "chains after the brass road closed."
                )
            if flags.get("waterway_market_gossip_sealed"):
                return (
                    "The corridor still breathes toward the Underground River — kobold claws scratch "
                    "under the ferry stones after the rumor chalk burned."
                )
            if flags.get("waterway_pilgrim_watch_complete"):
                return (
                    "The corridor still breathes under the closed river war — Nib's fence at the "
                    "Goblin Market wants the runner gossip the chalk still remembers."
                )
            return (
                "Black water still whispers past the stone. The silt-heart is still — Caldus at "
                "the shrine still needs the river word before the ledger can close."
            )
        if flags.get("waterway_silt_heart_named"):
            return (
                "Black water still whispers past the stone. Mara named the silt-heart under the "
                "ferry stones — the Underground River still wants an answer."
            )
        if flags.get("mara_pilgrim_pier_tip"):
            return (
                "Wet chalk marks downstream still echo Mara's pilgrim pier tip — "
                "the low ferry approach fights the current less when brass rumors run hot."
            )
        if flags.get("soft_ledger_pilgrim_door") and flags.get("echo_charm_shrine_blessing"):
            return (
                "A spent Soft Ledger hush-sign still rides your palm — Mara waits downstream "
                "if you mean to name the quieter chalk crossing."
            )
        if (
            flags.get("green_hand_campaign_complete")
            and flags.get("echo_ward_complete")
            and not flags.get("waterway_silt_heart_named")
            and not flags.get("silt_heart_echo_settled")
        ):
            return (
                "Black water still whispers past the stone. Mara in this corridor can still name "
                "the deeper pulse under the ferry stones, where Green Hand brass still washes."
            )
        if flags.get("chapter_one_complete"):
            return (
                "Black water still whispers past the stone, but the corridor feels like a road "
                "already walked — the shrine light ahead no longer holds the chapter's question."
            )
        if flags.get("bell_acquired") or flags.get("bell_quest_complete"):
            return (
                "Wet stone remembers hurried boots. The shrine light ahead waits for brass "
                "that already changed hands."
            )
        if flags.get("cellar_panel_opened") or flags.get("bell_quest_accepted"):
            return (
                "Fresh draft from the cellar panel cools the flooded passage; "
                "wet footprints still trail toward the shrine light ahead."
            )
        return baseline

    if location == VAULT:
        if flags.get("chapter_one_complete"):
            return (
                "Hanging bells hang quieter now. The spiral pit remembers the Warden's fall, "
                "and every echo comes back thinner."
            )
        if flags.get("mc_freed_prisoner"):
            return (
                "Broken bells hang from rusted chains. Empty shackles mark where the captive "
                "scribe slipped free — the pit rim still waits below."
            )
        if flags.get("mc_abandoned_prisoner"):
            return (
                "Broken bells hang from rusted chains. A distant scrape answers from the "
                "prisoner you left — the Warden's pit still waits below."
            )
        if flags.get("vault_unlocked"):
            return (
                "Damp stone amplifies every footstep; the unlocked descent hums like a held breath."
            )
        return baseline

    if location == CRYPT:
        if flags.get("echo_ward_complete"):
            pre_silt_pulse = (
                flags.get("green_hand_campaign_complete")
                and not flags.get("waterway_silt_heart_named")
                and not flags.get("silt_heart_echo_settled")
            )
            if flags.get("echo_ward_bound"):
                if pre_silt_pulse:
                    return (
                        "The crypt floor glyph is quiet under a bound brass hum — a pilgrim warning, "
                        "not a weapon. Mara in the corridor still hears a deeper pulse under the ferry stones."
                    )
                return (
                    "The crypt floor glyph is quiet under a bound brass hum — a pilgrim warning, "
                    "not a weapon. Bone dust settles where the haunt once pressed."
                )
            if flags.get("echo_ward_silenced"):
                if pre_silt_pulse:
                    return (
                        "The crypt is oddly mute. Where the Echo Ward sang, only cold stone answers — "
                        "Mara in the corridor still hears a deeper pulse under the ferry stones."
                    )
                return (
                    "The crypt is oddly mute. Where the Echo Ward sang, only cold stone answers — "
                    "the warning memory is gone."
                )
            if flags.get("echo_ward_fought"):
                if flags.get("waterway_brass_invent_scheme_done"):
                    from .waterway_silt_breach import (
                        FLAG_FERRY_LANTERN_HUNG,
                        FLAG_FERRY_LANTERN_REFUSED,
                    )

                    if flags.get(FLAG_FERRY_LANTERN_HUNG):
                        return (
                            "Scraped brass dust still glints where the haunt fell — a quiet ferry "
                            "lantern hangs on the far-bank hook, not in this crypt."
                        )
                    if flags.get(FLAG_FERRY_LANTERN_REFUSED):
                        return (
                            "Scraped brass dust still glints where the haunt fell — empty ferry "
                            "chains still worry pilgrims after you left the lantern unlit."
                        )
                    return (
                        "Scraped brass dust still glints where the haunt fell — the brass road is "
                        "closed, and leftover pilgrim fear lives on the far bank, not in this crypt."
                    )
                if pre_silt_pulse:
                    return (
                        "Scraped brass dust glints where the haunt fell — steel stilled the Echo Ward, "
                        "not binding rope or hush-rite. Mara in the corridor still hears a deeper pulse "
                        "under the ferry stones."
                    )
                return (
                    "Scraped brass dust glints where the haunt fell — steel stilled the Echo Ward, "
                    "not binding rope or hush-rite."
                )
            return (
                "Brass dust lies inert on the crypt floor. The Echo Ward's conflict is over."
            )
        if flags.get("echo_ward_quest_accepted") and not flags.get("echo_ward_complete"):
            if flags.get("echo_ward_trap_disarmed"):
                return (
                    "A disarmed pressure glyph waits under brass dust. The Echo Ward still hums — "
                    "bind the pain as warning, silence it, or call the haunt to steel."
                )
            if flags.get("echo_ward_studied"):
                return (
                    "You already mapped the brass-fed haunt: a pressure glyph mid-floor feeds the Echo Ward. "
                    "Disarm carefully, or the shadow will tear free."
                )
            return (
                "Brass-fed memory hums through the niches. An Echo Ward stirs here — "
                "study it, reveal it with Detect Magic if you know the spell, or risk the floor glyph blind."
            )
        if flags.get("crypt_relic_claimed"):
            from .crypt_relic import claimed_crypt_relic_description

            return claimed_crypt_relic_description(character)
        if flags.get("crypt_sarcophagus_inspected"):
            if flags.get("crypt_echo_shadow_spawned"):
                return (
                    "The cracked sarcophagus stands open on a humming niche. Wards already lashed once — "
                    "a shadow rose here, and the echo shard still waits behind brittle magic."
                )
            return (
                "The cracked sarcophagus stands open on a humming niche. An echo shard glows behind "
                "brittle wards — study them before you take it."
            )
        if flags.get("vault_unlocked"):
            return (
                "Collapsed biers lean toward the vault route. Cold draft from the unlocked "
                "echo chamber stirs bone dust across the floor."
            )
        return baseline

    if location == RIVER:
        from .silt_heart_echo import silt_heart_echo_eligible

        if flags.get("waterway_market_gossip_sealed"):
            from .waterway_silt_breach import (
                FLAG_BREACH_COMPLETE,
                FLAG_BREACH_SCOUTED,
                silt_breach_eligible,
            )

            if silt_breach_eligible(flags) and not flags.get(FLAG_BREACH_SCOUTED):
                return (
                    "The silt-heart is still, but kobold claws scratch under the ferry stones — "
                    "the burned rumor chalk woke a nest pilgrims still cross above."
                )
            if silt_breach_eligible(flags) and flags.get(FLAG_BREACH_SCOUTED):
                return (
                    "The tunnel under the ferry chain is open — kobolds wait in the nest that "
                    "rumor tax hid."
                )
            if flags.get(FLAG_BREACH_COMPLETE):
                from .waterway_silt_breach import (
                    FLAG_INVENT_SCHEME_DONE,
                    FLAG_POST_BRASS_BUYERS_READ,
                )

                if flags.get(FLAG_INVENT_SCHEME_DONE):
                    if flags.get(FLAG_POST_BRASS_BUYERS_READ):
                        from .waterway_silt_breach import (
                            FLAG_FERRY_LANTERN_HUNG,
                            FLAG_FERRY_LANTERN_REFUSED,
                            ferry_lantern_pending,
                        )

                        if flags.get(FLAG_FERRY_LANTERN_HUNG):
                            return (
                                "A quiet lantern hangs on the snapped ferry hook — empty chains "
                                "read as empty, not hiding claws."
                            )
                        if flags.get(FLAG_FERRY_LANTERN_REFUSED):
                            return (
                                "The snapped ferry hook stays dark — pilgrims still hesitate at "
                                "empty chains after you left the lantern unlit."
                            )
                        if ferry_lantern_pending(flags):
                            return (
                                "The ferry stones stay quiet — leftover brass buyers already quit, "
                                "and the snapped lantern hook still wants a quiet lamp."
                            )
                        return (
                            "The ferry stones stay quiet — leftover brass buyers already quit, and "
                            "the snapped lantern hook still marks where runners left."
                        )
                    return (
                        "The ferry stones stay quiet — leftover brass buyers already quit, and a "
                        "search still names the closed road."
                    )
                return (
                    "The ferry stones are quiet again — the kobold nest slept after you quelled "
                    "the silt breach."
                )
        if flags.get("silt_heart_echo_settled"):
            if flags.get("soft_ledger_silt_crossing_hush"):
                return (
                    "The silt-heart lies still under the chain anchor — your crypt hush crossed Nib's Soft "
                    "Ledger cut, and even the black water stopped counting pilgrims aloud."
                )
            if flags.get("silt_heart_echo_memory"):
                return (
                    "The ferry stones carry a faint bell hum — bound warning memory sealed the silt-heart, "
                    "and Caldus's pilgrims already whisper about the current that listens back."
                )
            if flags.get("silt_heart_echo_steel"):
                return (
                    "Brass foam stains the slick stones where steel ended the echo-touched remnant — the "
                    "silt-heart is still, and Green Hand gossip drifts back toward Nib's stall."
                )
            if flags.get("silt_heart_echo_quiet"):
                return (
                    "Black water slaps the stones without waking another haunt — the silt-heart matched "
                    "the silence you bought in the crypt."
                )
            return (
                "The named silt-heart no longer turns below the crossing — only the open crypt route "
                "and shrine roads still pull travelers onward."
            )
        if silt_heart_echo_eligible(flags):
            if flags.get("silt_heart_echo_attuned") and not flags.get("silt_heart_echo_agitated"):
                if flags.get("echo_ward_bound"):
                    return (
                        "The silt-heart keeps the rhythm you caught — foam gathers, and the echo-touched remnant "
                        "waits for bound memory, your Echo charm, or steel."
                    )
                if flags.get("echo_ward_silenced"):
                    return (
                        "The silt-heart keeps the rhythm you caught — foam gathers, and the echo-touched remnant "
                        "waits for a quiet crossing or muted brass dust."
                    )
                if flags.get("echo_ward_fought"):
                    return (
                        "The silt-heart keeps the rhythm you caught — foam gathers, and the echo-touched remnant "
                        "waits for another listen or steel."
                    )
                return (
                    "The silt-heart keeps the rhythm you caught — foam gathers, and the echo-touched remnant "
                    "waits for another listen, or steel."
                )
            if flags.get("silt_heart_echo_agitated"):
                return (
                    "Brass foam boils at the chain anchor — the silt-heart doubled when your first listen slipped, "
                    "and something brass-eyed may climb if you hesitate."
                )
            if flags.get("echo_ward_bound"):
                return (
                    "The silt-heart drums under the ferry stones — bound crypt memory still rides the current, "
                    "and the pulse asks whether pilgrims hear it again."
                )
            if flags.get("echo_ward_silenced"):
                return (
                    "Black water slaps the stones in a jealous hush — the silt-heart turns where you erased "
                    "the crypt warning, hungry for a quiet answer."
                )
            if flags.get("echo_ward_fought"):
                return (
                    "Brass foam gathers at the chain anchor — steel already ended one haunt, and the silt-heart "
                    "tests whether blade-work is your only tongue here."
                )
            return (
                "The named silt-heart still turns below the crossing — something in the mud remembers your Echo rite."
            )
        # Echo Ward resolve echoes on the crypt crossing — same moral axes as shrine/Market.
        if flags.get("echo_ward_complete"):
            if (
                flags.get("green_hand_campaign_complete")
                and not flags.get("waterway_silt_heart_named")
                and not flags.get("silt_heart_echo_settled")
            ):
                if flags.get("echo_ward_bound"):
                    return (
                        "The current runs clearer — word already crossed that you bound the crypt haunt. "
                        "Mara in the corridor still hears a deeper pulse under the ferry stones."
                    )
                if flags.get("echo_ward_silenced"):
                    return (
                        "Black water slaps the stones in an odd hush — the Echo Ward went mute in the crypt. "
                        "Mara in the corridor still hears a deeper pulse under the ferry stones."
                    )
                if flags.get("echo_ward_fought"):
                    return (
                        "Scraped brass dust ghosts the slick stones — steel ended the haunt below, "
                        "and Mara in the corridor still hears a deeper pulse under the ferry stones."
                    )
            if flags.get("echo_ward_bound"):
                return (
                    "The current runs clearer — word already crossed that you bound the crypt haunt. "
                    "A faint brass hum still rides the water toward pilgrims who fear desecration."
                )
            if flags.get("echo_ward_silenced"):
                return (
                    "Black water slaps the stones in an odd hush — the Echo Ward went mute in the crypt, "
                    "and the crossing lost the warning hum pilgrims once feared."
                )
            if flags.get("echo_ward_fought"):
                return (
                    "Scraped brass dust ghosts the slick stones — steel ended the haunt below, "
                    "and the river carries that blade-work back toward Caldus."
                )
        if flags.get("echo_ward_quest_accepted") and not flags.get("echo_ward_complete"):
            if flags.get("echo_ward_studied"):
                return (
                    "The crossing murmurs toward the Forgotten Crypt — you already mapped the Echo Ward; "
                    "bind, silence, or steel still waits on the far bank."
                )
            return (
                "Black water tugs toward the crypt route. Caldus charged you with the Echo Ward — "
                "study the brass-fed haunt before you bind, silence, or call it out in steel."
            )
        if flags.get("mara_pilgrim_pier_tip") and not (
            flags.get("river_chain_secured") or flags.get("river_acrobatics_crossed")
        ):
            return (
                "Low chalk at the waterline marks Mara's pilgrim pier tip — "
                "the ferry approach here fights the current less when brass heat runs hot."
            )
        # The crossing is a visible physical consequence, not just a quest objective.
        if flags.get("river_chain_secured"):
            return (
                "The ferry chain you secured strains against the current. Water breaks "
                "against the anchor stone, but the way across holds."
            )
        if flags.get("river_acrobatics_crossed"):
            return (
                "Water beads on the slick stones where you found your footing. "
                "You recognize the narrow way across to the crypt."
            )
        if flags.get("river_shard_parted"):
            return (
                "Pale traces of the Echo shard mark the crossing you opened. "
                "The black current murmurs beside the path to the crypt."
            )
        if flags.get("river_chain_slipped") or flags.get("river_acrobatics_slipped"):
            return (
                "The current claws at the broken ferry chain. The stones are still slick "
                "where you slipped; the far bank remains out of reach."
            )
        if flags.get("chapter_one_complete"):
            return (
                "Black water still tugs at your boots, but the current no longer pulls toward "
                "an unanswered shrine theft."
            )
        if flags.get("bell_acquired") or flags.get("bell_quest_complete"):
            return (
                "The underground current slides past mossy stone — the shrine bell's trail "
                "has already left this waterway behind."
            )
        return baseline

    if location == LANDING:
        if flags.get("green_hand_campaign_complete"):
            return (
                "Broken moon tokens still glitter in the silt, but the toll rope is gone — "
                "Rell's booth stays shuttered after Caldus closed the brass war."
            )
        if flags.get("green_hand_toll_fought"):
            return (
                "Cracked shrine bells lie scattered in the mud where you cut Rell's rope. "
                "The crooked pier breathes easier without the false toll."
            )
        if flags.get("green_hand_toll_intimidated"):
            return (
                "The toll rope sags slack from fear, not trust. Rell's booth stays half-shuttered, "
                "and Green Hand chalk still watches who threatened this pier."
            )
        if flags.get("green_hand_toll_deceived"):
            return (
                "The toll rope sags slack on a courier lie. Rell bought the story; "
                "the Soft Ledger and Vex may still test the brand in your pack."
            )
        if flags.get("green_hand_toll_persuaded") or flags.get("green_hand_toll_paid"):
            return (
                "The toll rope sags slack — Rell let you pass, whether by words or gold. "
                "Green-hand chalk still marks crates bound for the ledger cut."
            )
        if flags.get("green_hand_toll_fled"):
            return (
                "The toll rope is still strung with cracked bells. Rell's hired blade "
                "already chased you once — pay, persuade, or steel still waits."
            )
        if flags.get("green_hand_toll_persuade_failed"):
            return (
                "Rell keeps one hand on the rope. Your last persuasion failed — "
                "only gold or steel will clear the Moonbroken pier now."
            )
        if flags.get("moonbroken_landing_surveyed"):
            return (
                "You mapped the crooked pier: green-hand chalk, broken moon tokens, "
                "and a toll rope ringing cracked shrine bells for the Green Hand."
            )
        if flags.get("green_hand_quest_accepted"):
            return (
                "Broken moon tokens glitter in the silt. Rell watches the toll rope — "
                "survey the pier, talk him down, pay, or cut the rope with steel."
            )
        return baseline

    if location == SOFT_LEDGER:
        if flags.get("green_hand_campaign_complete"):
            return (
                "The culvert air is damp but quiet — no fresh chalk marks the soft ledger "
                "since Caldus closed the brass war."
            )
        if flags.get("soft_ledger_cut_heat"):
            return (
                "Chalk arrows jerk toward ambush alcoves. The soft ledger left heat on you — "
                "the North Brass Yard will answer with steel if you linger."
            )
        if flags.get("soft_ledger_cut_read"):
            if flags.get("green_hand_north_yard_known"):
                return (
                    "The culvert still smells of ink and brass dust. The ledger named Vex's yard — "
                    "wagon ruts packed with green-hand chalk lead north."
                )
            return (
                "Soft-bound pages dried in the damp air. Shrine brass moves here without bells — "
                "the ledger hints at a north yard fence."
            )
        if flags.get("green_hand_courier_met"):
            if flags.get("green_hand_toll_intimidated"):
                return (
                    "Damp culvert air; the courier's chalk is cold. "
                    "Show the frightened brand or read the ledger — neither will buy you a friendly fence."
                )
            if flags.get("green_hand_toll_deceived"):
                return (
                    "Damp culvert air; a courier's chalk still frames the cut. "
                    "The brand in your pack can open the ledger once, if the lie still holds."
                )
            return (
                "Damp culvert air; a courier's chalk still frames the narrow cut. "
                "The soft-bound ledger waits if you mean to read it."
            )
        return baseline

    if location == BRASS_YARD:
        if flags.get("green_hand_adventure_complete"):
            return (
                "Stacked shrine brass cools in the yard — Vex's racket is done, and chalk alarms "
                "no longer answer your boots."
            )
        if flags.get("green_hand_vex_exposed"):
            return (
                "Manifest scraps still flutter from your pack. Vex's yard smells of copper — "
                "Caldus still waits for proof if you have not reported."
            )
        if flags.get("green_hand_yard_alarm_disabled"):
            return (
                "Chalk trip-lines hang harmless. Thieves' work bought you a quieter yard — "
                "persuade, pay, investigate, or steel against Vex still waits."
            )
        if flags.get("green_hand_brass_yard_ambush_done"):
            return (
                "Scorched chalk marks where enforcers tried an ambush. Stacked brass still hums "
                "with fenced shrine metal — Vex is not finished."
            )
        if flags.get("green_hand_vex_persuade_failed"):
            return (
                "Vex's hobgoblin grin hardens. Persuasion already failed — pay hush gold, "
                "copy manifests for Caldus, or call steel."
            )
        if flags.get("green_hand_north_yard_known"):
            if flags.get("green_hand_toll_intimidated"):
                return (
                    "Wagon ruts pack green-hand chalk around stacked shrine brass. "
                    "Vex has heard the pier was threatened — deal harder, show no empty brand, or fight."
                )
            if flags.get("green_hand_toll_deceived") and not flags.get("green_hand_named_fence"):
                return (
                    "Wagon ruts pack green-hand chalk around stacked shrine brass. "
                    "Vex will test a courier brand that never came with a true introduction."
                )
            return (
                "Wagon ruts pack green-hand chalk around stacked shrine brass. "
                "Vex watches alarms and manifests — disable, deal, investigate, or fight."
            )
        return baseline

    if location == WHARF:
        if flags.get("broken_moon_wharf_complete"):
            return (
                "Black water slaps pilings under a faded broken-moon mark. Sera's crate is gone — "
                "the last Green Hand pier run closed."
            )
        if flags.get("broken_moon_sera_exposed"):
            return (
                "Wax seals match the Soft Ledger scrap in your notes. The warehouse crate waits "
                "for Caldus unless you already reported."
            )
        if flags.get("broken_moon_wharf_ambush_done"):
            return (
                "Wet boot prints circle the warehouse door. Ambush steel already met you — "
                "Sera still guards the last crate by pay, words, or proof."
            )
        if flags.get("broken_moon_sera_persuade_failed"):
            return (
                "Sera keeps her hand on the crate nails. Persuasion failed — pay pier gold, "
                "investigate seals, or fight for the broken-moon proof."
            )
        if flags.get("broken_moon_wharf_known"):
            if flags.get("green_hand_toll_intimidated"):
                return (
                    "Broken-moon chalk marks a warehouse above black water. Sera heard the landing "
                    "was threatened — her crate price and patience both run harder."
                )
            if flags.get("green_hand_toll_deceived") and not flags.get("green_hand_named_fence"):
                return (
                    "Broken-moon chalk marks a warehouse above black water. Sera has heard a courier "
                    "story from the landing and will test it before she bargains."
                )
            return (
                "Broken-moon chalk marks a warehouse above black water. Sera guards shrine brass "
                "in a pier crate — bargain, buy, investigate, or steel."
            )
        return baseline

    return baseline
