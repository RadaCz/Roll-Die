"""Deterministic phrase aliases → interaction_id (Lite DM)."""

from __future__ import annotations

import re
from typing import Any, Iterable

# (interaction_id, compiled patterns matching player text)
_ALIAS_ROWS: tuple[tuple[str, tuple[re.Pattern[str], ...]], ...] = (
    (
        "shrine.ask_remaining_green_hand_brass",
        (
            re.compile(
                r"(?:ask|talk|speak|zeptej|zeptat|promluv|mluv).{0,32}"
                r"caldus.{0,64}(?:last|remaining|crate|wharf|pier|broken.?moon|"
                r"brass|posledn\w*|zbývaj\w*|zbyvaj\w*|bedn\w*|molo|mosaz\w*)",
                re.I,
            ),
        ),
    ),
    (
        "shrine.talk_caldus_bell",
        (
            re.compile(
                r"(?:zept|promluv|mluv|chci se).{0,24}caldus.{0,40}(?:zvon|bell|bell)",
                re.I,
            ),
            re.compile(r"talk to caldus about the (?:shrine )?bell", re.I),
            re.compile(r"ask Caldus about the market brass rumor", re.I),
            re.compile(r"ask Caldus about the vault(?: shrine)? tag", re.I),
            re.compile(r"Ask Caldus about the vault shrine tag", re.I),
            re.compile(
                r"(?:ask|sanction|zept).{0,24}caldus.{0,40}"
                r"(?:brass|rumor|market|trh|klep|mosaz)",
                re.I,
            ),
            re.compile(
                r"(?:ask|talk|speak|zept|promluv).{0,24}caldus.{0,40}"
                r"(?:vault|komnat).{0,24}(?:tag|štít|stit|cedul)",
                re.I,
            ),
            re.compile(
                r"(?:ask|zept).{0,24}caldus.{0,40}(?:where|kde).{0,24}(?:bell|zvon)",
                re.I,
            ),
            re.compile(
                r"(?:offer|volunteer|agree|accept|take on|přijmu|prijmu|nabídnu|nabidnu|vezmu|beru).{0,56}"
                r"(?:quest|mission|task|úkol|ukol|hledání|hledani).{0,48}"
                r"(?:bell|zvon|recover|stolen|shrine|ukraden)",
                re.I,
            ),
            re.compile(
                r"(?:offer|volunteer|promise|agree|nabídnu|nabidnu|slibím|slibim).{0,56}"
                r"(?:find|recover|bring back|return|hunt|track|najít|najit|najdu|vrátit|vratit|"
                r"chytit|sledovat).{0,48}(?:bell|zvon|shrine bell|stolen|ukraden\w*)",
                re.I,
            ),
            re.compile(
                r"(?:volunteer|offer|nabídnu|nabidnu).{0,48}"
                r"(?:hunt|track|find|chase|chytit|sledovat).{0,48}"
                r"(?:thieves?|bandits?|lupič\w*|lupic\w*|zloděj\w*|zlodej\w*)",
                re.I,
            ),
            re.compile(
                r"(?:chci|chtěl|chtel|pomůžu|pomuzu|pomoc).{0,40}"
                r"(?:najít|najit|najdu|hledat|hledám|hledam|vrátit|vratit).{0,40}"
                r"(?:ukraden\w*|stolen).{0,24}(?:zvon|bell|shrine bell)",
                re.I,
            ),
            re.compile(
                r"(?:pomůžu|pomuzu).{0,24}(?:ti|vám|vam)?.{0,24}"
                r"(?:najít|najit|hledat).{0,32}(?:zvon|bell|shrine bell)",
                re.I,
            ),
            re.compile(
                r"(?:kde|where).{0,32}(?:je|is|skončil|skoncil|zmizel|went).{0,32}"
                r"(?:zvon|bell|shrine bell)",
                re.I,
            ),
            re.compile(
                r"(?:look|examine|inspect|study|prohléd|prohled|podívat|podivat).{0,32}"
                r"(?:at |na )?(?:the )?(?:bell rope|bell|shrine bell|zvon|lano zvonu)",
                re.I,
            ),
            re.compile(
                r"(?:ring|zvonit|rozezvo\w*).{0,32}(?:the )?(?:bell|zvon|shrine bell)",
                re.I,
            ),
        ),
    ),
    (
        "shrine.follow_vault_tag_to_market",
        (
            re.compile(r"Follow the vault tag charge to Nib", re.I),
            re.compile(
                r"(?:follow|take|bring|jdi|odnes).{0,40}"
                r"(?:vault tag|tag charge|štít|stit).{0,40}"
                r"(?:nib|market|trh)",
                re.I,
            ),
        ),
    ),
    (
        "shrine.follow_green_hand_to_market",
        (
            re.compile(r"Follow the green hand brand to Nib", re.I),
            re.compile(
                r"(?:follow|take|bring|jdi|odnes|sleduj).{0,40}"
                r"(?:green hand|zelenou ruk|zelena ruk|fence brand).{0,40}"
                r"(?:nib|market|trh)",
                re.I,
            ),
        ),
    ),
    (
        "market.press_green_hand_brand",
        (
            re.compile(r"confront Nib with the green hand brand", re.I),
            re.compile(
                r"(?:confront|press|ukáž|ukaz|konfront).{0,40}(?:Nib|him).{0,40}"
                r"(?:green hand|zelenou ruk|zelena ruk|fence brand|brand)",
                re.I,
            ),
        ),
    ),
    (
        "market.take_rumor_to_caldus",
        (
            re.compile(r"Take the brass rumor to Caldus for sanction", re.I),
            re.compile(
                r"(?:take|bring|carry|dones|odnes).{0,32}"
                r"(?:rumor|gossip|klep|brass|mosaz).{0,40}"
                r"(?:caldus|shrine|svatyn)",
                re.I,
            ),
        ),
    ),
    (
        "market.return_bell_to_caldus",
        (
            re.compile(r"Return the shrine bell to Caldus", re.I),
            re.compile(
                r"(?:return|take|bring|vrat|vr[aá]t|odnes|dones).{0,40}"
                r"(?:(?:shrine )?bell|zvon).{0,40}"
                r"(?:caldus|shrine|svatyn)",
                re.I,
            ),
        ),
    ),
    (
        "shrine.return_bell",
        (
            # Chip-exact + natural EN/CS: give/hand/Vrátím/Předám + bell/zvon/brass.
            re.compile(
                r"(?:vrat|vr[aá]t|return|odevz|deliver|p[rř]ed[aá]|pred[aá]|give|hand|bring)"
                r".{0,48}(?:(?:shrine )?bell|zvon|brass)",
                re.I,
            ),
            re.compile(
                r"(?:give|hand|bring|take).{0,24}(?:the )?(?:shrine )?(?:bell|brass).{0,24}back",
                re.I,
            ),
            re.compile(
                r"(?:(?:shrine )?bell|zvon).{0,32}(?:caldus|svatyn|back)",
                re.I,
            ),
            re.compile(r"return the shrine bell(?: to caldus)?", re.I),
        ),
    ),
    (
        "shrine.talk_caldus_vault",
        (
            re.compile(
                r"(?:zept|promluv|mluv|ask|talk|speak).{0,24}caldus.{0,40}"
                r"(?:vault of echoes|komnat(?:a|u)? ozv|krypt(?!.*tag))",
                re.I,
            ),
            re.compile(r"talk to caldus about the vault(?: of echoes)?(?!.*tag)", re.I),
            re.compile(r"ask caldus about the vault of echoes", re.I),
        ),
    ),
    (
        "shrine.descend_to_vault",
        (
            re.compile(
                r"(?:descend|vstoup|sestup|enter|go|head|travel).{0,40}"
                r"(?:vault of echoes|komnat(?:a|u)? ozv|vault)",
                re.I,
            ),
            re.compile(r"descend into the vault(?: of echoes)?", re.I),
            re.compile(r"travel to The Vault of Echoes", re.I),
        ),
    ),
    (
        "shrine.report_warden_victory",
        (
            re.compile(
                r"(?:tell|report|ohl[aá]s|rekn|řekn|mluv|promluv|ask|talk|speak).{0,40}"
                r"caldus.{0,48}(?:warden|str[aá][zž]ce|strazce|pit|j[aá]m[au]|victory|"
                r"fell|padl|poraz|defeat)",
                re.I,
            ),
            re.compile(
                r"(?:tell|report|ohl[aá]s|rekn|řekn).{0,40}"
                r"(?:warden|str[aá][zž]ce|strazce).{0,32}"
                r"(?:fell|padl|poraz|defeat|victory|caldus)",
                re.I,
            ),
            re.compile(
                r"(?:warden|str[aá][zž]ce|strazce).{0,24}(?:fell|padl|poraz).{0,32}caldus",
                re.I,
            ),
            re.compile(r"talk to caldus about the bell warden", re.I),
            re.compile(r"tell caldus the warden fell", re.I),
        ),
    ),
    (
        "shrine.ask_caldus_warden_tolls",
        (
            re.compile(r"ask Caldus about the Warden's tolls", re.I),
            re.compile(r"Ask Caldus about the Warden's tolls", re.I),
            re.compile(
                r"(?:ask|talk|speak|zept|promluv).{0,32}caldus.{0,40}"
                r"(?:toll|mýt|myt|chorus|chorál|choral|warden|stráž|straz)",
                re.I,
            ),
            re.compile(r"bell chorus", re.I),
        ),
    ),
    (
        "shrine.present_bandit_ledger",
        (
            re.compile(r"talk to caldus about the bandit ledger", re.I),
            # Chip CS label + natural doklad / důkaz / účetní kniha wording.
            re.compile(r"předložit caldusovi banditský (?:doklad|ledger)", re.I),
            re.compile(
                r"(?:show|present|hand|give|brief|dej|dám|dam|předlož|predloz|předám|predam|"
                r"ukaz|ukaž|ukáž|tell|explain|řekn|rekn|promluv|mluv).{0,40}"
                r"caldus.{0,56}"
                r"(?:ledger|doklad|důkaz|dukaz|účetní|ucetni|accounting|bandit|lupič|lupi[cč]|"
                r"camp|tábor|tabor|shrine goods|ukraden|zbož[ií]|zbozi)",
                re.I,
            ),
            re.compile(
                r"(?:show|present|hand|give|brief|dej|dám|dam|předlož|predloz|předám|predam|"
                r"ukaz|ukaž|ukáž).{0,56}"
                r"(?:ledger|doklad|důkaz|dukaz|účetní(?:\s+knih\w*)?|ucetni(?:\s+knih\w*)?|"
                r"accounting(?:\s+book)?|shrine goods).{0,40}caldus",
                re.I,
            ),
            re.compile(
                r"(?:tell|explain|brief|řekn|rekn).{0,40}caldus.{0,56}"
                r"(?:discovered|stolen shrine|shrine goods|ledger|doklad|účetní|ucetni|"
                r"ukraden|zbož[ií]|zbozi|svatyn)",
                re.I,
            ),
            re.compile(
                r"(?:promluv|mluv|zept).{0,40}caldus.{0,48}"
                r"(?:ledger|doklad|důkaz|dukaz|účetní|ucetni|bandit|lupič|lupi)",
                re.I,
            ),
            re.compile(r"předám caldusovi účetní knihu", re.I),
            re.compile(r"ukážu caldusovi účetní knihu", re.I),
            re.compile(r"dám caldusovi (?:banditský )?doklad", re.I),
            re.compile(r"brief caldus with the ledger", re.I),
        ),
    ),
    (
        "crypt.inspect_claw_marks",
        (
            re.compile(r"inspect the claw marks on the sarcophagus lid", re.I),
            re.compile(r"Study the claw marks on the lid", re.I),
            re.compile(
                r"(?:look at|glance at).{0,24}(?:the )?(?:claw|scratch).{0,24}(?:lid|marks)",
                re.I,
            ),
            re.compile(
                r"(?:prohl[eé]d|inspect|examine|study|prozkoum|podívat|podivat).{0,40}"
                r"(?:claw|scratch|škráb|škrab|skrab|marks|lid|drápy|drapy|víko|viko)",
                re.I,
            ),
            re.compile(
                r"(?:podívat|podivat|look at).{0,24}(?:na |at )?"
                r"(?:škráb|škrab|skrab|claw|scratch).{0,32}(?:vík\w*|vik\w*|lid)",
                re.I,
            ),
        ),
    ),
    (
        "crypt.inspect_sarcophagus",
        (
            re.compile(
                r"(?:prohl[eé]d|inspect|examine|prozkoum|otevř|otevr|look).{0,32}"
                r"(?:sarkof|sarcophag|coffin|rakev|rakvi)",
                re.I,
            ),
            re.compile(
                r"(?:podívat|podivat|look at).{0,24}(?:se\s+)?(?:na |at )?"
                r"(?:sarkof|sarcophag|coffin|rakev|rakvi)",
                re.I,
            ),
            re.compile(r"inspect the cracked sarcophagus", re.I),
            re.compile(r"examine the echo-touched coffin", re.I),
            re.compile(r"look inside the coffin", re.I),
            re.compile(r"prohlédnu rakev(?: ozvěny)?", re.I),
            re.compile(r"prozkoumám rakev", re.I),
            re.compile(r"otevřu rakev", re.I),
        ),
    ),
    (
        "crypt.investigate_relic",
        (
            re.compile(r"(?:stud|investig|zanalyz|zkouma).{0,32}relik", re.I),
            re.compile(r"investigate the relic", re.I),
            re.compile(r"recall the relic'?s history", re.I),
            re.compile(r"study the relic'?s arcane wards", re.I),
            re.compile(r"study the relic'?s burial ritual", re.I),
            # Natural take/claim of the Echo shard after sarcophagus inspect.
            re.compile(
                r"(?:take|grab|pick\s*up|claim|seber|zvedn|zved|vezmu|vem|"
                r"získám|ziskam|získat|ziskat|získej|ziskej)."
                r"{0,40}(?:echo\s+shard|střep\s+ozvěny|strep\s+ozveny|"
                r"útržek\s+echa|utrzek\s+echa|relic|relik)",
                re.I,
            ),
        ),
    ),
    (
        "vault.free_prisoner_force",
        (
            re.compile(r"force the prisoner'?s? chains", re.I),
            re.compile(
                r"(?:break|rozbij|cut|přeříz|preriz|přesek|presek|force|yank|wrench).{0,24}"
                r"(?:chain|řetěz|retez)",
                re.I,
            ),
            re.compile(r"cut the prisoner'?s? chains", re.I),
            re.compile(r"přeříznu řetězy zajatci", re.I),
            re.compile(r"break the chains with athletics", re.I),
        ),
    ),
    (
        "vault.second_wind",
        (
            re.compile(r"second wind", re.I),
            re.compile(r"Catch your breath with Second Wind", re.I),
            re.compile(r"druh[yý]\s+dech", re.I),
        ),
    ),
    (
        "vault.cure_wounds",
        (
            re.compile(r"cast\s+cure\s+wounds", re.I),
            re.compile(r"Heal yourself with Cure Wounds", re.I),
            re.compile(r"cure\s+wounds", re.I),
            re.compile(r"l[eé]čen[ií]\s+ran", re.I),
        ),
    ),
    (
        "vault.mage_armor",
        (
            re.compile(r"cast\s+mage\s+armor", re.I),
            re.compile(r"Brace with Mage Armor", re.I),
            re.compile(r"mage\s+armor", re.I),
            re.compile(r"m[aá]gov[aá]\s+zbroj", re.I),
        ),
    ),
    (
        "vault.rogue_short_rest",
        (
            re.compile(r"Bind your wounds \(short rest\)", re.I),
            re.compile(r"bind your wounds", re.I),
            re.compile(r"o[šs]et[rř]i?\s+r[aá]ny", re.I),
        ),
    ),
    (
        "vault.free_prisoner",
        (
            re.compile(
                # \bpust avoids matching inside Czech opustím (abandon).
                r"(?:free|osvobo[dď]|release|\bpust(?:ím|im|it)?).{0,32}"
                r"(?:prisoner|captive|v[eě]zn|zajate?c\w*|scribe|písa[rř]\w*|pisar\w*)",
                re.I,
            ),
            re.compile(r"free the prisoner", re.I),
            re.compile(r"osvobodím zajatce", re.I),
        ),
    ),
    (
        "vault.abandon_prisoner",
        (
            re.compile(
                r"(?:leave|abandon|nech|ignore|ignoruj|opust(?:ím|im|it)?).{0,32}"
                r"(?:prisoner|captive|v[eě]zn|zajate?c\w*|them|scribe|písa[rř]\w*|pisar\w*)",
                re.I,
            ),
            re.compile(r"leave them", re.I),
            re.compile(r"abandon the chained scribe", re.I),
            re.compile(r"opustím zajatce", re.I),
            re.compile(r"ignoruji zajatce", re.I),
            re.compile(r"nechám písaře v řetězech", re.I),
        ),
    ),
    (
        "vault.echo_shard_weakness",
        (
            re.compile(
                r"(?:use|spend|přilož|prilož|hold|použij|pouzij|použít|pouzit|vlo[zž]|vložím|vlozim)."
                r"{0,24}(?:echo\s+)?(?:shard|střep|strep|střípek|stripek|střípkem|stripkem)."
                r"{0,24}(?:bell|zvon)",
                re.I,
            ),
            re.compile(
                r"(?:střep\s+ozvěny|strep\s+ozveny|útržek\s+echa|utrzek\s+echa|"
                r"střípek\s+ozvěny|stripek\s+ozveny).{0,32}(?:bell|zvon)",
                re.I,
            ),
            re.compile(
                r"(?:shard|střep|strep|stříp|strip|útrž|utrz).{0,24}"
                r"(?:on|na|proti|ke|k|do|to|against).{0,24}(?:bell|zvon)",
                re.I,
            ),
            re.compile(
                r"(?:weaken|oslab).{0,48}"
                r"(?:echo\s+shard|střep\s+ozvěny|strep\s+ozveny|útržek\s+echa|utrzek\s+echa|"
                r"střípek\s+ozvěny|stripek\s+ozveny|střípkem(?:\s+ozvěny)?|stripkem(?:\s+ozveny)?|"
                r"(?:echo\s+)?(?:shard|střep|strep|střípek|stripek))",
                re.I,
            ),
            re.compile(r"use echo shard on the bells", re.I),
            re.compile(r"použít střep ozvěny na zvony", re.I),
            re.compile(r"weaken (?:the )?(?:warden|bells) with the echo shard", re.I),
            re.compile(r"vložím střep do zvonů", re.I),
            re.compile(r"oslabím (?:zvony|strážce) střípkem(?: ozvěny)?", re.I),
        ),
    ),
    (
        "bandit.sneak_sentries",
        (
            re.compile(r"(?:sneak|proklouzn|pl[ií]ž).{0,32}(?:sentr|hl[ií]dk|guard)", re.I),
            re.compile(r"sneak past the bandit sentries", re.I),
        ),
    ),
    (
        "bandit.bluff_captain",
        (
            re.compile(r"(?:bluff|oklam|lž|přesvěd|presved|distrakt).{0,24}(?:captain|velitel)", re.I),
            re.compile(r"(?:přesvěd|presved|oklam).{0,32}(?:bandit|lupič|lupi)", re.I),
            re.compile(r"bluff the bandit captain", re.I),
        ),
    ),
    (
        "bandit.fallout_deal",
        (
            re.compile(
                r"(?:deal|negotiate|persuade|bargain|vyjedná|vyjedna).{0,48}"
                r"(?:green\s+hand|brass|mosaz|runner|pier|camp)",
                re.I,
            ),
            re.compile(r"negotiate a deal about the Green Hand brass", re.I),
        ),
    ),
    (
        "bandit.fallout_pay",
        (
            re.compile(
                r"(?:pay|bribe|zapla\w*|uplác\w*).{0,40}"
                r"(?:camp\s+heat|heat\s+gold|brass|pier|tábor|tabor)",
                re.I,
            ),
            re.compile(r"pay camp heat gold", re.I),
        ),
    ),
    (
        "bandit.fallout_fight",
        (
            re.compile(
                r"(?:attack|fight|draw\s+steel|zaútoč|zautoc).{0,40}"
                r"(?:captain'?s?\s+second|camp\s+second)",
                re.I,
            ),
            re.compile(r"attack the captain's second", re.I),
        ),
    ),
    (
        "shrine.altar_take",
        (
            re.compile(r"\btake gold\b", re.I),
            re.compile(r"\bpocket the coins\b", re.I),
            # EN imperatives plus CS first-person (vezmu/seberu/ukradnu).
            re.compile(
                r"(?:take|grab|pocket|steal|"
                r"vezmu|vezmi|vem|seberu|seber|ukradnu|ukradni)."
                r"{0,40}(?:the\s+)?(?:gold|zlato|coins|minc|ob[eě]tin|ob[eě]t|misky|misku)",
                re.I,
            ),
        ),
    ),
    (
        "shrine.altar_respect",
        (
            re.compile(r"\bleave the offering\b", re.I),
            re.compile(r"\brespect the altar\b", re.I),
            re.compile(
                r"(?:refuse|don't|dont|do not|nechci|odm[ií]t\w*).{0,40}"
                r"(?:take|pocket|grab|steal|vezm|vem|seber|vz[ií]t).{0,40}"
                r"(?:gold|zlato|coins|minc|altar|olt[aá][rř]|offering)",
                re.I,
            ),
            # EN leave/respect plus CS first-person (nechám/respektuji/nesáhnu).
            re.compile(
                r"(?:leave|respect|undisturbed|"
                r"nechám|necham|nech|ponechám|ponecham|"
                r"respektuji|respektuj|respekt|"
                r"nesáhnu|nesahnu|nedotknu)."
                r"{0,40}(?:the\s+)?(?:offering|ob[eě]tin|ob[eě]t|"
                r"misku|mísy|misy|oltá[rř]|oltar|bowl|altar)",
                re.I,
            ),
            re.compile(
                r"(?:kneel|klek\w*|bow|poklekn\w*).{0,32}(?:at |u |before )?"
                r"(?:the )?(?:altar|olt[aá]ř?\w*|shrine|svatyn\w*)",
                re.I,
            ),
        ),
    ),
    (
        "shrine.inspect_bowl",
        (
            re.compile(r"(?:prohl[eé]d|inspect).{0,24}(?:bowl|m[ií]s)", re.I),
            re.compile(
                r"(?:podívat|podivat|look at).{0,24}(?:se\s+)?(?:na |at )?"
                r"(?:bowl|m[ií]s[uy]?|ob[eě]t)",
                re.I,
            ),
            re.compile(r"inspect the offering bowl", re.I),
        ),
    ),
    (
        "shrine.ask_green_hand",
        (
            re.compile(r"ask Caldus about the green hand", re.I),
            # Chip CS label.
            re.compile(r"zeptej se calduse na zelenou ruku", re.I),
            re.compile(
                # Do not use bare "hand" — it false-hits the noun in "green hand".
                r"(?:ask|show|give|tell|talk|explain|zeptej|zeptám|zeptam|ukaž|ukáž|ukaz|"
                r"řekn|rekn|promluv|mluv).{0,40}(?:caldus)?.{0,32}"
                r"(?:green\s*hand|green\s*(?:map|mark|brand|scrap|fragment)|"
                r"zelen\w*|fragment|útržek|utrzek|značk\w*|znack\w*)",
                re.I,
            ),
            re.compile(
                r"(?:zept|promluv|mluv|chci se|řekn|rekn).{0,24}caldus.{0,48}"
                r"(?:zelen\w*|green\s*hand|útržek|utrzek|fragment|značk\w*|znack\w*)",
                re.I,
            ),
            # At the shrine, naming the green hand without Caldus still binds the ask chip.
            re.compile(
                r"(?:zept|zeptám|zeptam|ask).{0,32}(?:na |about )?(?:zelenou ruku|green hand)",
                re.I,
            ),
            re.compile(
                r"(?:co znamen|what (?:does|is)|explain).{0,32}"
                r"(?:zelen\w*\s*ruk|green\s*hand).{0,24}caldus",
                re.I,
            ),
        ),
    ),
    (
        "shrine.study_map_fragment",
        (
            re.compile(
                r"(?:study|decipher|decode|prostud|rozlušt|rozlust|recall).{0,32}"
                r"(?:map|fragment|útržek|utrzek|green hand|zelen)",
                re.I,
            ),
            # Solo study — not when the player is clearly asking Caldus.
            re.compile(
                r"(?:co znamen|prohl[eé]d).{0,24}(?:útržek|utrzek|fragment|zelen)"
                r"(?!.*caldus)",
                re.I,
            ),
            re.compile(r"study the map fragment", re.I),
            re.compile(r"recall the map fragment'?s history", re.I),
            re.compile(r"study the map fragment'?s sacred mark", re.I),
        ),
    ),
    (
        "explore.survey",
        (
            re.compile(r"^Survey the area$", re.I),
            re.compile(r"^Prozkoumat okolí$", re.I),
            re.compile(r"(?:prozkoumej|rozhl[eé]d|survey|search|look around).{0,24}(?:m[ií]st|area|room|okol)", re.I),
        ),
    ),
    (
        "cellar.inspect_panel",
        (
            re.compile(
                r"(?:prohl[eé]d|inspect|examine).{0,32}(?:panel|desku|kamenn|škráb|škrab|skrab|scratch)",
                re.I,
            ),
            re.compile(
                r"(?:co je|pod[ií]vej|pod[ií]vat).{0,24}(?:panel|desku|kamenn|za desk|škráb|škrab|skrab|scratch)",
                re.I,
            ),
            re.compile(r"(?:look at|glance at).{0,16}(?:the )?scratch(?:es)?", re.I),
            re.compile(r"inspect the stone panel", re.I),
        ),
    ),
    (
        "cellar.panel_force",
        (
            # Tool-named pry stays on panel_dex via cellar_open_intent; bare pry = strength.
            re.compile(r"(?:vynutit|force|push|pry|tlač|tlac|zatlač|zatlac|vahou).{0,32}(?:panel|desku|kamenn|stone)", re.I),
            re.compile(r"(?:zkus[ií]m|zkus|zkusit).{0,24}(?:otevř|otevr|vypáč|vypac).{0,24}(?:panel|desku)", re.I),
            re.compile(r"force open the stone panel", re.I),
        ),
    ),
    (
        "cellar.panel_dex",
        (
            re.compile(r"(?:mechanism|pojist|pin|jemn|release).{0,32}(?:panel|desku|mechanism|pin)", re.I),
            re.compile(
                r"(?:vypáč|vypac|pry).{0,32}(?:dýk|dyk|dagger|knife|blade|páčidl|pacidl|crowbar)",
                re.I,
            ),
            re.compile(r"(?:opatrn|šikovn|sikovn|prsty).{0,32}(?:panel|desku|mechanism)", re.I),
            re.compile(r"work the panel mechanism", re.I),
        ),
    ),
    (
        "cellar.panel_mage_hand",
        (
            re.compile(r"open the panel with mage hand", re.I),
            re.compile(
                r"(?:mage\s*hand|spectral\s*hand|kouzeln[áa]?\s*ruk[oua]|m[aá]gov\w*\s*ruk\w*).{0,40}"
                r"(?:panel|desku|stone|kamenn)",
                re.I,
            ),
            re.compile(
                r"(?:panel|desku|stone|kamenn).{0,40}"
                r"(?:mage\s*hand|spectral\s*hand|kouzeln[áa]?\s*ruk[oua])",
                re.I,
            ),
        ),
    ),
    (
        "cellar.panel_guidance",
        (
            re.compile(r"open the panel with guidance", re.I),
            re.compile(
                r"(?:guidance|veden[ií]).{0,40}(?:panel|desku|stone|kamenn)",
                re.I,
            ),
            re.compile(
                r"(?:panel|desku|stone|kamenn).{0,40}(?:guidance|veden[ií])",
                re.I,
            ),
        ),
    ),
    (
        "cellar.panel_thieves_tools",
        (
            re.compile(r"pick the panel with thieves['’]? tools", re.I),
            re.compile(r"(?:vypáč|vypac|pry|pick).{0,48}thieves['’]?\s*tools", re.I),
            re.compile(
                r"(?:thieves['’]?\s*tools|lockpick|pakl[ií][cč]|zlod[eě]jsk).{0,40}"
                r"(?:panel|desku|stone|kamenn)",
                re.I,
            ),
            re.compile(
                r"(?:panel|desku|stone|kamenn).{0,40}"
                r"(?:thieves['’]?\s*tools|lockpick|pakl[ií][cč]|zlod[eě]jsk)",
                re.I,
            ),
        ),
    ),
    (
        "cellar.panel_recall",
        (
            re.compile(r"(?:stopy|track|recall|vzpom).{0,40}(?:panel|otevř|otevr|open)", re.I),
            re.compile(r"(?:podle stop|ze stop).{0,40}(?:panel|desku|otevř|otevr)", re.I),
            re.compile(r"use the tracks to open the panel", re.I),
            re.compile(
                r"(?:use|follow|trace).{0,24}(?:the\s+)?tracks?\b",
                re.I,
            ),
            re.compile(
                r"(?:použij|pouzij|sleduj|následuj|nasleduj).{0,24}stop\w*\b",
                re.I,
            ),
            re.compile(r"jdi\s+po\s+stop\w*\b", re.I),
        ),
    ),
    (
        "corridor.inspect_tracks",
        (
            re.compile(r"(?:prohl[eé]d|inspect|examine|study).{0,24}(?:foot|track|stop|stopy)", re.I),
            re.compile(r"inspect the wet footprints", re.I),
        ),
    ),
    (
        "corridor.inspect_brass_token",
        (
            re.compile(r"inspect the brass token in the silt", re.I),
            re.compile(r"study the brass token in the silt", re.I),
            re.compile(r"Prozkoumat mosazný žeton v bahně", re.I),
            re.compile(
                r"(?:prohl[eé]d|prozkoum|inspect|examine|study).{0,24}"
                r"(?:brass|token|moon|žeton|zeton|měsíc|mesic|mosaz|silt|bahno)",
                re.I,
            ),
        ),
    ),
    (
        "corridor.ask_mara_brass_token",
        (
            re.compile(r"ask Mara about the brass token", re.I),
            re.compile(r"Zeptat se Mary na mosazný žeton", re.I),
            re.compile(
                r"(?:ask|zeptat|zeptej).{0,24}(?:Mara|Mař|Mary).{0,40}"
                r"(?:brass|token|moon|žeton|zeton|měsíc|mesic|mosaz)",
                re.I,
            ),
        ),
    ),
    (
        "corridor.follow_brass_token_to_market",
        (
            re.compile(r"Follow the broken-moon mark toward the Market", re.I),
            re.compile(r"Reach the Goblin Market via the Shrine", re.I),
            re.compile(r"Sledovat pečeť zlomeného měsíce k Tržišti", re.I),
            re.compile(r"Dojít na Gobliní trh přes Svatyni", re.I),
            re.compile(
                r"(?:follow|sleduj|sledovat).{0,40}"
                r"(?:broken.?moon|brass|token|moon|pečeť|pecet|zlomen).{0,40}"
                r"(?:market|trh|tržišt|nib|shrine|svatyn)",
                re.I,
            ),
        ),
    ),
    (
        "market.press_brass_moon_token",
        (
            re.compile(r"confront Nib with the broken-moon brass token", re.I),
            re.compile(
                r"(?:confront|press|ukáž|ukaz|konfront|předlož|predloz|present|show|d[eé]j).{0,40}"
                r"(?:Nib|him|ho|něj|překupník\w*|prekupnik\w*).{0,40}"
                r"(?:broken.?moon|brass|token|moon|žeton|zeton|mosaz)",
                re.I,
            ),
            re.compile(
                r"(?:broken.?moon|žeton|zeton|mosaz).{0,40}"
                r"(?:nib|překupník|prekupnik|něj)",
                re.I,
            ),
            re.compile(
                r"(?:brass\s+token|token.{0,20}brass).{0,40}"
                r"(?:nib|překupník|prekupnik|něj)",
                re.I,
            ),
        ),
    ),
    (
        "corridor.face_stalker_light",
        (
            re.compile(r"reveal the waterway stalker with light", re.I),
            re.compile(
                r"(?:reveal|light|světlo|svetlo|světlem|svetlem|posvít|posvit|osvětl|osvetl).{0,48}"
                r"(?:stalker|pronásledovatel|pronasledovatel|waterway|flooded|"
                r"vod[aěuyí]?|vody|číh|cih|lurk|hid)",
                re.I,
            ),
            re.compile(
                r"(?:stalker|pronásledovatel|pronasledovatel).{0,40}(?:light|světlo|svetlo)",
                re.I,
            ),
        ),
    ),
    (
        "corridor.face_stalker",
        (
            re.compile(r"listen for the waterway stalker", re.I),
            re.compile(
                r"(?:poslouch|listen|face|naslouchej|čel|cel).{0,32}"
                r"(?:stalker|pronásledovatel|pronasledovatel|disturbance|stopě|stope)",
                re.I,
            ),
            re.compile(r"face the waterway stalker", re.I),
        ),
    ),
    (
        "corridor.follow_stalker_trail",
        (
            re.compile(r"travel to The Shrine of the Forgotten", re.I),
            re.compile(
                r"(?:follow|sleduj).{0,32}(?:stalker|trail|stop).{0,40}(?:shrine|svatyn)",
                re.I,
            ),
        ),
    ),
    (
        "corridor.listen_water",
        (
            re.compile(r"listen to the water\b", re.I),
            re.compile(r"(?:poslouch|listen).{0,24}(?:water|vodu)(?!way stalker)", re.I),
        ),
    ),
    (
        "corridor.follow_waterway",
        (
            re.compile(r"travel to The Underground River", re.I),
            re.compile(
                r"(?:follow|sleduj|jdi).{0,32}(?:waterway|vodní|vodni|current|proud).{0,40}"
                r"(?:river|řek|rek)",
                re.I,
            ),
        ),
    ),
    (
        "river.travel_crypt",
        (
            re.compile(r"travel to The Forgotten Crypt", re.I),
            re.compile(
                r"(?:take|use|vezmi|použij|pouzij).{0,24}(?:ferry|secured|zajist|crossing|přechod|prechod).{0,40}"
                r"(?:crypt|krypt)",
                re.I,
            ),
        ),
    ),
    (
        "market.confront_ledger",
        (
            re.compile(r"confront nib with the bandit ledger", re.I),
            re.compile(r"press nib with the (?:bandit |shrine goods )?ledger", re.I),
            re.compile(
                r"(?:show|press|force|předlož|predloz|ukaz|konfrontuj|"
                r"donut|donutím|donutim|přinut|prinut|přinutím|prinutim)."
                r"{0,40}nib.{0,48}(?:ledger|doklad|bandit|shrine goods)",
                re.I,
            ),
            re.compile(
                r"(?:tell|explain).{0,32}nib.{0,48}(?:bandit camp|shrine goods|stolen shrine)",
                re.I,
            ),
        ),
    ),
    (
        "market.ledger_demand_gold",
        (
            re.compile(r"demand 5 gp compensation from nib for the ledger", re.I),
            re.compile(r"(?:demand|požad|pozad).{0,24}(?:5 gp|5 zlat).{0,24}nib", re.I),
        ),
    ),
    (
        "market.ledger_potion_discount",
        (
            re.compile(r"negotiate a 5 gp healing potion discount with nib", re.I),
            re.compile(
                r"(?:negotiat|vyjednej).{0,32}(?:5 gp|sleva).{0,32}(?:potion|lektvar).{0,24}nib",
                re.I,
            ),
        ),
    ),
    (
        "market.inspect_stall",
        (
            # Stall wares only — bare "Nib" must not steal fence-board / packing-slip tips.
            re.compile(r"(?:prohl[eé]d|inspect).{0,24}(?:stall|stánek|stanek|wares|zbož)", re.I),
            re.compile(
                r"(?:podívat|podivat|look at).{0,24}(?:se\s+)?(?:na |at )?"
                r"(?:nib\w*.{0,16})?(?:stall|stánek|stanek)",
                re.I,
            ),
            re.compile(r"inspect nib's stall", re.I),
        ),
    ),
    (
        "river.inspect_chain",
        (
            re.compile(r"(?:prohl[eé]d|inspect).{0,32}(?:chain|řetěz|retez|ferry|převoz)", re.I),
            re.compile(r"inspect the broken ferry chain", re.I),
        ),
    ),
    (
        "river.secure_chain",
        (
            re.compile(r"(?:zajist|secure|lash|tie).{0,32}(?:chain|řetěz|retez|ferry)", re.I),
            re.compile(r"secure the ferry chain", re.I),
        ),
    ),
    (
        "river.secure_chain_guidance",
        (
            re.compile(r"secure the ferry chain with guidance", re.I),
            re.compile(
                r"(?:zajist|secure|lash|tie).{0,40}(?:chain|řetěz|retez|ferry).{0,24}"
                r"(?:guidance|veden[ií])",
                re.I,
            ),
            re.compile(
                r"(?:guidance|veden[ií]).{0,40}(?:zajist|secure|lash|tie|chain|řetěz|retez|ferry)",
                re.I,
            ),
        ),
    ),
    (
        "river.balance_chain_guidance",
        (
            re.compile(r"carefully balance along the ferry chain with guidance", re.I),
            re.compile(
                r"(?:balance|balanc|opatrn).{0,40}(?:chain|řetěz|retez|ferry).{0,24}"
                r"(?:guidance|veden[ií])",
                re.I,
            ),
            re.compile(
                r"(?:guidance|veden[ií]).{0,40}(?:balance|balanc|acrobatic|chain|řetěz|retez|ferry)",
                re.I,
            ),
        ),
    ),
    (
        "river.balance_chain",
        (
            re.compile(r"carefully balance along the ferry chain", re.I),
            re.compile(
                r"(?:balance|balanc|walk the chain|opatrn|přejd|prejd|cross)."
                r"{0,40}(?:chain|řetěz|retez|ferry|stone|stones|kamen|kluzk|slick|wet)",
                re.I,
            ),
            re.compile(r"(?:acrobatic|přehoup|prehoup).{0,32}(?:chain|ferry|řek|rek)", re.I),
            re.compile(
                r"(?:walk|creep|slip|přejd|prejd).{0,24}(?:along|across|po).{0,24}"
                r"(?:chain|ferry|stone|stones|kamen|kluzk|slick|wet)",
                re.I,
            ),
        ),
    ),
    (
        "river.use_echo_shard",
        (
            re.compile(r"use the Echo shard to part the water", re.I),
            re.compile(
                r"(?:use|použij|pouzij|použít|pouzit|press|resonate|přilož|priloz).{0,32}"
                r"(?:echo\s+)?(?:shard|střep|strep).{0,40}"
                r"(?:water|river|part|vod)",
                re.I,
            ),
            re.compile(
                r"(?:střep\s+ozvěny|strep\s+ozveny|útržek\s+echa|utrzek\s+echa).{0,40}"
                r"(?:water|vod|part|řek|rek)",
                re.I,
            ),
            re.compile(
                r"(?:part|rozhrň|rozhrn).{0,24}(?:water|vod).{0,32}"
                r"(?:echo\s+)?(?:shard|střep|strep)",
                re.I,
            ),
        ),
    ),
    (
        "corridor.ask_mara_tracks",
        (
            re.compile(r"ask Mara about the wet footprints", re.I),
            re.compile(
                r"(?:ask|zeptej|zmíň|zmin).{0,24}(?:mara|her|ní|ni).{0,40}"
                r"(?:footprint|track|wet|stop|stopy)",
                re.I,
            ),
        ),
    ),
    (
        "corridor.follow_tracks_to_shrine",
        (
            re.compile(r"Follow the wet tracks to the shrine", re.I),
            re.compile(
                r"(?:follow|sleduj|jdi).{0,24}(?:track|footprint|stop|stopy).{0,40}"
                r"(?:shrine|svatyn)",
                re.I,
            ),
        ),
    ),
    (
        "corridor.inspect_answering_echo",
        (
            re.compile(r"inspect the answering chain scrapes", re.I),
            re.compile(r"study the answering chain scrapes", re.I),
            re.compile(
                r"(?:inspect|study|listen|prohl|poslou|zkoum).{0,32}"
                r"(?:answering|scrap|chain|řetěz|retez|skříp|skrip|ozvěn|ozven)",
                re.I,
            ),
        ),
    ),
    (
        "vault.inspect_shrine_tag",
        (
            re.compile(r"inspect the rusted key ring", re.I),
            re.compile(r"study the shrine tag", re.I),
            re.compile(
                r"(?:inspect|study|read|prohl|zkoum|přeč|prec).{0,32}"
                r"(?:key\s*ring|keyring|shrine\s*tag|tag|klíč|klic|štítek|stitok)",
                re.I,
            ),
        ),
    ),
    (
        "pit.inspect_scribe_chalk_rim",
        (
            re.compile(r"inspect the chalk scrapes on the pit rim", re.I),
            re.compile(r"Study the chalk scrapes on the rim", re.I),
            re.compile(
                r"(?:inspect|study|prohl|zkoum).{0,32}"
                r"(?:chalk|kříd|krid|rim|okraj)",
                re.I,
            ),
        ),
    ),
    (
        "pit.inspect_answering_chains",
        (
            re.compile(r"inspect the answering chains from the vault", re.I),
            re.compile(r"Study the answering chains", re.I),
            re.compile(
                r"(?:inspect|study|listen|prohl|poslou|zkoum).{0,32}"
                r"(?:answering|chain|řetěz|retez|skříp|skrip)",
                re.I,
            ),
        ),
    ),
    (
        "pit.inspect_toll_carving",
        (
            re.compile(r"inspect the toll carving on the wall", re.I),
            re.compile(r"Study the toll carving on the wall", re.I),
            re.compile(
                r"(?:prohl[eé]d|inspect|examine|study|read|čti|cti).{0,40}"
                r"(?:toll|carving|carved|wall|inscription|mýt|myt|rytin|nápis|napis)",
                re.I,
            ),
        ),
    ),
    (
        "pit.ask_caldus_after_toll",
        (
            re.compile(r"Ask Caldus about the Warden's tolls", re.I),
            re.compile(
                r"(?:ask|travel|take|bring|zept|jdi|odnes).{0,40}"
                r"(?:caldus|shrine|svatyn).{0,40}(?:toll|chorus|carving|mýt|myt)",
                re.I,
            ),
        ),
    ),
    (
        "pit.return_vault_after_toll_lore",
        (
            re.compile(r"Return to the Vault for unfinished prep", re.I),
            re.compile(
                r"(?:return|vrať|vrat).{0,40}(?:vault|komnat).{0,40}(?:prep|příprav|priprav)",
                re.I,
            ),
        ),
    ),
    (
        "pit.return_vault_chalk_prep",
        (
            re.compile(r"Return to the Vault for unread chalk", re.I),
            re.compile(
                r"(?:return|vra[tť]).{0,32}(?:vault|komnat|chalk|kříd|krid)",
                re.I,
            ),
        ),
    ),
    (
        "crypt.take_shard_to_vault_bells",
        (
            re.compile(r"Take the Echo shard to the Vault bells", re.I),
            re.compile(
                r"(?:take|bring|carry|vezmi|odnes).{0,40}"
                r"(?:echo\s+shard|střep|strep).{0,40}(?:vault|bell|komnat|zvon)",
                re.I,
            ),
        ),
    ),
    (
        "vault.free_prisoner_tools",
        (
            re.compile(r"pick the prisoner's chains with thieves' tools", re.I),
            re.compile(
                r"(?:pick|unlock|odemk|vypáč|vypac).{0,40}"
                r"(?:chain|řetěz|retez|prisoner|captive).{0,40}"
                r"(?:thieves|tools|lockpick|zloděj|zlodej|paklíč|paklic)",
                re.I,
            ),
        ),
    ),
    (
        "vault.free_prisoner_mage_hand",
        (
            re.compile(r"free the prisoner with Mage Hand", re.I),
            re.compile(
                r"(?:mage\s+hand|kouzeln).{0,40}"
                r"(?:chain|řetěz|retez|prisoner|captive|free|osvob)",
                re.I,
            ),
        ),
    ),
    (
        "vault.free_prisoner_force_guidance",
        (
            re.compile(r"force the prisoner's chains with Guidance", re.I),
            re.compile(
                r"(?:force|vynut|wrench).{0,40}"
                r"(?:chain|řetěz|retez|prisoner).{0,40}"
                r"(?:guidance|veden)",
                re.I,
            ),
        ),
    ),
    (
        "vault.take_tag_to_caldus",
        (
            re.compile(r"Take the shrine tag charge to Caldus", re.I),
            re.compile(
                r"(?:take|bring|ask|vezmi|zeptej).{0,40}"
                r"(?:tag|charge|štítek|stitok).{0,40}(?:caldus|shrine|svatyn)",
                re.I,
            ),
        ),
    ),
    (
        "vault.return_tag_bell",
        (
            re.compile(r"Return the stolen bell with the shrine tag", re.I),
            re.compile(
                r"(?:return|vra[tť]).{0,32}(?:stolen|bell|zvon).{0,40}(?:tag|štítek|stitok)?",
                re.I,
            ),
        ),
    ),
    (
        "corridor.ask_mara_answering_chains",
        (
            re.compile(r"ask Mara about the answering chains", re.I),
            re.compile(
                r"(?:ask|zeptej|zmíň|zmin).{0,24}(?:mara|her|ní|ni).{0,40}"
                r"(?:answering|chain|scrap|řetěz|retez|skříp|skrip)",
                re.I,
            ),
        ),
    ),
    (
        "corridor.return_answering_chains",
        (
            re.compile(r"Return toward the answering vault chains", re.I),
            re.compile(
                r"(?:return|vra[tť]|jdi).{0,32}"
                r"(?:answering|vault|chain|řetěz|retez|komnat)",
                re.I,
            ),
        ),
    ),
    (
        "bandit.read_bounty",
        (
            re.compile(r"(?:prohl[eé]d|inspect|read).{0,24}(?:bounty|notice|plakát|plakat)", re.I),
            re.compile(r"inspect the bounty notice", re.I),
        ),
    ),
    (
        "market.press_camp_bounty",
        (
            re.compile(r"confront Nib with the camp bounty", re.I),
            re.compile(
                r"(?:confront|press|show|konfront|ukáž|ukaz).{0,32}"
                r"(?:nib|him|mu).{0,32}(?:bounty|odměn|odmen|notice|plakát|plakat)",
                re.I,
            ),
            re.compile(
                r"(?:bounty|odměn|odmen|notice).{0,32}(?:nib|market|trh)",
                re.I,
            ),
        ),
    ),
    (
        "bandit.follow_bounty_to_market",
        (
            re.compile(r"Follow the bounty lead to the Goblin Market", re.I),
            re.compile(
                r"(?:follow|take|bring).{0,24}(?:bounty|odměn|odmen).{0,40}"
                r"(?:market|trh|nib)",
                re.I,
            ),
        ),
    ),
    (
        "bandit.help_wounded",
        (
            # EN + CS imperative/first-person help/heal (not bare "give").
            re.compile(
                r"(?:help|heal|pomoz|pomohu|pomoci|vylec|vyléč|vylecim|vyléčím)."
                r"{0,40}(?:bandit|wounded|zraněn|zranen|lupič|lupi)",
                re.I,
            ),
            re.compile(r"help the bandit", re.I),
            # Potion gift — EN give/hand + CS dej/dám + lektvar/potion.
            re.compile(
                r"\b(?:give|hand|dej|dám|dam)\b.{0,24}\b(?:healing\s+)?(?:potion|lektvar)\b",
                re.I,
            ),
        ),
    ),
    (
        "bandit.refuse_wounded",
        (
            re.compile(
                r"(?:ignore|ignoruji|ignoruj|refuse|odmítnu|odmitnu|odmít|odmit|"
                r"walk past|leave him|nechám\s+ho|necham\s+ho|nech\s+ho)."
                r"{0,40}(?:wounded|bandit|him|ho|pomoc|zraněn|zranen)?",
                re.I,
            ),
            re.compile(r"ignore the wounded bandit", re.I),
        ),
    ),
    (
        "bandit.search_refuse_scrap",
        (
            re.compile(r"search the bloodstained scrap", re.I),
            # Natural CS/EN: pick up / zvednu / prohledám + bloody scrap / IOU / papír.
            re.compile(
                r"(?:search|inspect|look|check|pick\s*up|take|grab|"
                r"prohledej|prohléd|prohled|hledej|hledám|hledam|seber|zvedn|zved|vezmi|vem)."
                r"{0,48}(?:scrap|iou|úpis|upis|dluhopis|papír|papir|note|paper|"
                r"zakrvác|zakrvac|bloody|bloodstained|zraněn|zranen)",
                re.I,
            ),
            re.compile(
                r"(?:scrap|iou|úpis|upis|dluhopis|papír|papir|zakrvác|zakrvac|bloody|bloodstained)."
                r"{0,32}(?:search|inspect|pick|take|grab|prohled|seber|zved)",
                re.I,
            ),
        ),
    ),
    (
        "market.search_runner_cache",
        (
            re.compile(r"search the loose fence board behind nib(?:'s stall)?", re.I),
            re.compile(
                r"(?:search|look|check|prohledej|prohléd|prohled|hledej|hledám|hledam)."
                r"{0,56}(?:fence|board|plank|prkno|desk[aouye]|plot|skrýš|skrys)",
                re.I,
            ),
            re.compile(
                r"(?:behind|za).{0,24}nib.{0,40}(?:fence|board|prkno|desk[aouye]|plot)",
                re.I,
            ),
        ),
    ),
    (
        "market.press_runner_slip",
        (
            re.compile(r"show nib the runner'?s packing slip", re.I),
            re.compile(
                r"(?:show|press|ukaz|ukaž|ukáž|předlož|predloz).{0,40}(?:nib)?.{0,24}"
                r"(?:packing\s*slip|runner'?s?\s*(?:packing\s*)?slip|balic[ií]\s*lí?ste?k\w*|"
                r"balici\s*listek\w*|lí?ste?k\w*|listek\w*)",
                re.I,
            ),
            re.compile(
                r"(?:admit|přizn|prizn|donu\w*).{0,48}(?:green\s*hand|zelen).{0,40}"
                r"(?:slip|lí?ste?k\w*|listek\w*)",
                re.I,
            ),
        ),
    ),
    (
        "market.press_refuse_iou",
        (
            re.compile(r"press nib with the bloodstained iou", re.I),
            re.compile(
                r"(?:press|show|collect|confront|ukaz|vymáh|vymah|předlož|predloz)"
                r".{0,40}(?:nib)?.{0,24}"
                r"(?:iou|úpis|upis|bloodstained|zakrvác|zakrvac|dluhopis)",
                re.I,
            ),
            re.compile(
                r"(?:hush\s*gold|výkupné|vykupne).{0,40}(?:iou|úpis|upis|nib)",
                re.I,
            ),
        ),
    ),
    (
        "market.claim_pilgrim_favor",
        (
            re.compile(r"claim the shrine pilgrim favor", re.I),
            re.compile(r"ask nib for pilgrim charity", re.I),
            re.compile(
                r"(?:claim|ask|remind|collect|take|vyžádej|vyzadej|získej|ziskej|chci|"
                r"vezmu|vezmi|vem|beru).{0,48}"
                r"(?:pilgrim|poutnick|shrine favor|charity|milodar|charitu)",
                re.I,
            ),
            re.compile(
                r"(?:pilgrim|poutnick|milodar).{0,40}(?:nib|favor|charity|gold|zlato|obětin|obetin)",
                re.I,
            ),
            re.compile(r"vezmu si (?:poutnický )?milodar", re.I),
            re.compile(r"beru poutnický milodar", re.I),
        ),
    ),
    (
        "market.wash_pilgrim_coins",
        (
            re.compile(r"pay nib to wash the pilgrim coins", re.I),
            re.compile(r"wash the pilgrim-marked coins", re.I),
            re.compile(
                r"(?:wash|launder|clean|scrub|vyper|vyčist|vycist|očist|ocist|"
                r"smaž|smaz|smyj|smýt|smyt|smyju|"
                r"umyj|umýt|umyt|umyju|umýv|umyv|omyj|omyju).{0,40}"
                r"(?:pilgrim|altar|coin|minc|zlato|poutnick|marks|mark|stopy|značk\w*|znack\w*)",
                re.I,
            ),
            re.compile(r"scrub the (?:altar gold )?marks(?: off)?", re.I),
            re.compile(r"smyju (?:poutnické )?značky z mincí", re.I),
            re.compile(r"očistím (?:oltářní zlato|mince)", re.I),
            re.compile(r"umyju poutnické mince u niba", re.I),
            re.compile(r"wash the pilgrim coins at nib'?s stall", re.I),
        ),
    ),
    (
        "bandit.attack_captain",
        (
            re.compile(r"attack the bandit captain", re.I),
            re.compile(r"(?:attack|strike|fight|útok|zaútoč).{0,24}(?:bandit )?captain", re.I),
        ),
    ),
    (
        "bandit.return_with_ledger",
        (
            re.compile(
                r"(?:return|take|bring|vra[tť]|odnes).{0,40}(?:ledger|market|nib|doklad)",
                re.I,
            ),
            re.compile(r"travel to The Goblin Market", re.I),
        ),
    ),
    (
        "market.take_ledger_to_shrine",
        (
            re.compile(
                r"(?:take|bring|show|return|odnes|vra[tť]|předlož|predloz).{0,40}"
                r"(?:ledger|doklad).{0,40}(?:caldus|shrine|svatyn)",
                re.I,
            ),
            re.compile(r"travel to The Shrine of the Forgotten", re.I),
        ),
    ),
    (
        "corridor.ask_mara_pilgrims_fear",
        (
            re.compile(
                r"(?:ask|zept).{0,32}mara.{0,48}(?:pilgrim|poutník|poutnik).{0,40}"
                r"(?:fear|fright|dread|worry)",
                re.I,
            ),
            re.compile(
                r"(?:ask|zept).{0,40}(?:what|co).{0,32}(?:still\s+)?(?:fear|fright|frighten|dread|worry).{0,32}"
                r"(?:pilgrim|poutník|poutnik|ferry|shrine)",
                re.I,
            ),
            re.compile(r"ask\s+mara\s+what\s+pilgrims?\s+still\s+fear", re.I),
            re.compile(r"pilgrims?\s+still\s+fear.{0,32}(?:shrine|ferry|road)", re.I),
        ),
    ),
    (
        "market.post_brass_fence_read",
        (
            re.compile(
                r"\b(eavesdrop|overhear|listen|lean|watch|case).{0,48}"
                r"(?:nib|fence|board|stall).{0,40}(?:brass|chalk|runner|gossip|rumor)",
                re.I,
            ),
            re.compile(
                r"\b(case|watch).{0,32}(?:nib|fence).{0,32}(?:runner|angle|gossip)",
                re.I,
            ),
        ),
    ),
    (
        "river.post_brass_buyer_read",
        (
            re.compile(
                r"\b(search|scout|listen|watch|study).{0,40}"
                r"(?:river|ferry|chain|silt|bank).{0,40}(?:brass|buyer|runner|smuggl|gossip)",
                re.I,
            ),
            re.compile(
                r"\b(brass|buyer|runner|smuggl).{0,32}(?:river|ferry|chain|crossing)",
                re.I,
            ),
        ),
    ),
    (
        "crypt.revisit_claw_marks_after_echo",
        (
            re.compile(
                r"(?:claw|scratch).{0,32}(?:lid|after|echo|again)",
                re.I,
            ),
            re.compile(
                r"(?:study|inspect).{0,32}claw.{0,32}(?:echo|ward|after|lid)",
                re.I,
            ),
        ),
    ),
    (
        "corridor.talk_mara",
        (
            re.compile(
                r"(?:talk|speak|mluv|promluv|zept).{0,24}ma[rř]\w*"
                r"(?!.*(?:brass|mosaz|žeton|zeton|broken.?moon|zlomen))",
                re.I,
            ),
            re.compile(
                r"(?:zept|promluv|mluv|chci se).{0,24}mar[aoy].{0,40}"
                r"(?:nebezpeč|nebezpec|stopy|vod|stalker|pronásledovatel|pronasledovatel)"
                r"(?!.*(?:brass|mosaz|žeton|zeton|broken.?moon|zlomen))",
                re.I,
            ),
            re.compile(r"talk to mara", re.I),
            re.compile(
                r"(?:help|assist|pomůžu|pomuzu|pomoc).{0,32}mar[aoy].{0,48}"
                r"(?:wound|hurt|injur|zraněn|zranen|raněn|ranen)",
                re.I,
            ),
            re.compile(
                r"(?:jdu|jít|jit|půjdu|pujdu|vyrazím|vyrazim|najdu|go|head).{0,24}"
                r"(?:za |k |to )?ma[rř]\w*",
                re.I,
            ),
            re.compile(r"\bapproach\b.{0,32}\bma[rř]\w*", re.I),
            re.compile(
                r"(?:walk|stroll).{0,24}(?:up )?(?:to )?ma[rř]\w*",
                re.I,
            ),
            re.compile(
                r"(?:přistoup|pribliz|priblíž|přiblíž).{0,32}(?:k )?ma[rř]\w*",
                re.I,
            ),
            re.compile(
                r"(?:přistoup|pribliz|priblíž|přiblíž).{0,32}ma[rř]\w*.{0,40}(?:tiše|tise|quiet)",
                re.I,
            ),
            re.compile(
                r"(?:tiše|tise|quiet).{0,32}(?:přiblíž|pribliz|přistoup|approach|creep|sneak).{0,32}ma[rř]\w*",
                re.I,
            ),
            re.compile(r"\b(?:creep|sneak)\b.{0,48}\bma[rř]\w*", re.I),
        ),
    ),
    (
        "shrine.seal_waterway_gossip",
        (
            re.compile(
                r"(?:seal|burn|close).{0,48}(?:market\s+)?(?:gossip|rumou?r).{0,32}(?:chalk|scrap)",
                re.I,
            ),
            re.compile(
                r"caldus.{0,40}(?:seal|burn).{0,40}(?:gossip|rumou?r|chalk|scrap)",
                re.I,
            ),
            re.compile(r"wet brass chalk.{0,40}caldus", re.I),
        ),
    ),
    (
        "shrine.ask_silt_breach_threat",
        (
            re.compile(
                r"caldus\w*.{0,64}(?:kobold\w*|breach\w*|ferry\w*|claw\w*|threat\w*|danger\w*|silt\w*|"
                r"hrozb\w*|nebezpeč\w*|nebezpec\w*|probud\w*|přívoz\w*|privoz\w*|"
                r"řetěz\w*|retez\w*|drápk?\w*|drapk?\w*|průlom\w*|prulom\w*)",
                re.I,
            ),
            re.compile(r"ask caldus about the kobold threat", re.I),
        ),
    ),
    (
        "shrine.report_silt_breach_quelled",
        (
            re.compile(
                r"caldus\w*.{0,80}(?:quell\w*|quiet\w*|hush\w*|breach\w*|ferry\w*|kobold\w*|silt\w*|"
                r"tunnel\w*|report\w*|utich\w*|ztiš\w*|ztis\w*|utiš\w*|utis\w*|ohlás\w*|ohlas\w*|"
                r"hlás\w*|hlas\w*|bezpeč\w*|bezpec\w*|klid\w*|tich\w*|průlom\w*|prulom\w*|"
                r"přívoz\w*|privoz\w*|řetěz\w*|retez\w*|dráp\w*|drap\w*)",
                re.I,
            ),
            re.compile(
                r"(?:quell\w*|quiet\w*|hush\w*|breach\w*|ferry\w*|kobold\w*|silt\w*|tunnel\w*|"
                r"report\w*|utich\w*|ztiš\w*|ztis\w*|utiš\w*|utis\w*|ohlás\w*|ohlas\w*|hlás\w*|"
                r"hlas\w*|bezpeč\w*|bezpec\w*|klid\w*|tich\w*|průlom\w*|prulom\w*|přívoz\w*|"
                r"privoz\w*|řetěz\w*|retez\w*|dráp\w*|drap\w*).{0,80}caldus\w*",
                re.I,
            ),
            re.compile(r"tell caldus (?:how )?you quelled the ferry silt breach", re.I),
        ),
    ),
    (
        "corridor.mara_brief_silt_breach",
        (
            re.compile(r"mara.{0,48}(?:kobold|breach|ferry|claw|tunnel|silt)", re.I),
            re.compile(r"ask mara about the kobold claws", re.I),
        ),
    ),
    (
        "river.scout_silt_breach",
        (
            re.compile(
                r"(?:scout\w*|prozkoum\w*|prohlédn\w*|prohledn\w*|zkoum\w*|hled\w*)"
                r".{0,64}(?:breach\w*|ferry\w*|kobold\w*|silt\w*|tunnel\w*|chain\w*|"
                r"přívoz\w*|privoz\w*|řetěz\w*|retez\w*|tunel\w*)",
                re.I,
            ),
            re.compile(
                r"(?:listen\w*|hear\w*|naslouch\w*|poslouch\w*).{0,64}"
                r"(?:breach\w*|ferry\w*|kobold\w*|silt\w*|tunnel\w*|chain\w*|heartbeat\w*|srdc\w*)",
                re.I,
            ),
            re.compile(
                r"(?:breach\w*|ferry\w*|kobold\w*|silt\w*|tunnel\w*|chain\w*|heartbeat\w*).{0,64}"
                r"(?:listen\w*|hear\w*|naslouch\w*|poslouch\w*|srdc\w*)",
                re.I,
            ),
            re.compile(
                r"(?:arcane|arcana|arkan|resonance|čarov|carov).{0,48}"
                r"(?:breach|ferry|kobold|silt|tunnel|chain)",
                re.I,
            ),
            re.compile(
                r"(?:pull|wrench|brace|pry).{0,48}"
                r"(?:chain|ferry).{0,48}(?:breach|silt|scout)",
                re.I,
            ),
            re.compile(
                r"(?:prohlédn\w*|prohled\w*|prozkoum\w*|zkoum\w*|hled\w*|search\w*|inspect\w*).{0,64}"
                r"(?:breach\w*|ferry\w*|kobold\w*|silt\w*|tunnel\w*|chain\w*|"
                r"přívoz\w*|převoz\w*|privoz\w*|řetěz\w*|retez\w*|tunel\w*)",
                re.I,
            ),
        ),
    ),
    (
        "river.bargain_silt_breach",
        (
            re.compile(
                r"(?:negotiate\w*|bargain\w*|deal\w*|persuade\w*|vyjedn\w*|domluv\w*|dohodn\w*|"
                r"usmlouv\w*|přesvědč\w*|presvedc\w*|přemluv\w*|premluv\w*)"
                r".{0,64}(?:kobold\w*|breach\w*|silt\w*|tunnel\w*|ferry\w*|nest\w*|crossing\w*|"
                r"průlom\w*|tunel\w*|přívoz\w*|privoz\w*)",
                re.I,
            ),
            re.compile(
                r"(?:kobold\w*|breach\w*|silt\w*|tunnel\w*|ferry\w*|nest\w*|crossing\w*|"
                r"průlom\w*|tunel\w*|přívoz\w*|privoz\w*).{0,64}"
                r"(?:negotiate\w*|bargain\w*|deal\w*|persuade\w*|vyjedn\w*|domluv\w*|dohodn\w*|"
                r"usmlouv\w*|přesvědč\w*|presvedc\w*|přemluv\w*|premluv\w*)",
                re.I,
            ),
        ),
    ),
    (
        "river.pay_silt_breach",
        (
            re.compile(
                r"(?:pay|bribe|buy\s+off|count\s+out|zaplat\w*|vyplať\w*|vyplat\w*|podplať\w*|podplat\w*)"
                r".{0,64}(?:kobold|breach|silt|tunnel|ferry|nest|crossing|průlom|tunel|přívoz|privoz)",
                re.I,
            ),
            re.compile(
                r"(?:kobold|breach|silt|tunnel|ferry|nest|crossing|průlom|tunel|přívoz|privoz)"
                r".{0,64}(?:pay|bribe|buy\s+off|zaplat\w*|vyplať\w*|vyplat\w*|podplať\w*|podplat\w*)",
                re.I,
            ),
        ),
    ),
    (
        "river.hush_silt_breach",
        (
            re.compile(
                r"(?:hush\w*|quiet\w*|stealth\w*|hide\w*|sneak\w*|mute\w*|tiš\w*|tis\w*|"
                r"plíž\w*|pliz\w*|usp\w*|ztiš\w*|ztis\w*|utiš\w*|utis\w*)"
                r".{0,64}(?:kobold\w*|breach\w*|tunnel\w*|silt\w*|ferry\w*|průlom\w*|tunel\w*|"
                r"přívoz\w*|privoz\w*)",
                re.I,
            ),
            re.compile(
                r"(?:kobold\w*|breach\w*|tunnel\w*|silt\w*|ferry\w*|průlom\w*|tunel\w*|"
                r"přívoz\w*|privoz\w*).{0,64}"
                r"(?:hush\w*|quiet\w*|stealth\w*|hide\w*|sneak\w*|mute\w*|tiš\w*|tis\w*|"
                r"plíž\w*|pliz\w*|usp\w*|ztiš\w*|ztis\w*|utiš\w*|utis\w*)",
                re.I,
            ),
        ),
    ),
    (
        "river.ward_silt_breach",
        (
            re.compile(
                r"(?:bind\w*|ward\w*|seal\w*|commune\w*|lay\w*|hallow\w*|zavěs\w*|zaves\w*|"
                r"sváz\w*|svaz\w*|přiváž\w*|privaz\w*|zapečet\w*|zapecet\w*|ochran\w*)"
                r".{0,64}(?:echo\w*|ward\w*|ozvě\w*|ozve\w*|breach\w*|ferry\w*|kobold\w*|silt\w*|"
                r"tunnel\w*|průlom\w*|tunel\w*|přívoz\w*|privoz\w*)",
                re.I,
            ),
            re.compile(
                r"(?:echo\w*|ward\w*|ozvě\w*|ozve\w*|breach\w*|ferry\w*|kobold\w*|silt\w*|"
                r"tunnel\w*|průlom\w*|tunel\w*|přívoz\w*|privoz\w*).{0,64}"
                r"(?:bind\w*|ward\w*|seal\w*|commune\w*|lay\w*|hallow\w*|zavěs\w*|zaves\w*|"
                r"sváz\w*|svaz\w*|přiváž\w*|privaz\w*|zapečet\w*|zapecet\w*|ochran\w*)",
                re.I,
            ),
        ),
    ),
    (
        "river.fight_silt_breach",
        (
            re.compile(r"attack.{0,40}(?:kobold|breach|tunnel)", re.I),
            re.compile(r"fight.{0,40}(?:kobold|breach|tunnel)", re.I),
            re.compile(
                r"(?:bojuj\w*|zaútoč\w*|zautoc\w*|udeř\w*|uder\w*)"
                r".{0,40}(?:kobold|breach|tunnel|průlom|tunel)",
                re.I,
            ),
        ),
    ),
    (
        "river.quiet_ferry_watch",
        (
            re.compile(r"stand watch.{0,40}(?:ferry|crossing|chain|quiet)", re.I),
            re.compile(r"guard.{0,40}(?:ferry|crossing|chain)", re.I),
        ),
    ),
    (
        "market.sting_ferry_rumormonger",
        (
            re.compile(r"sting\w*.{0,64}(?:rumormonger\w*|rumor hawker|claw rumor)", re.I),
            re.compile(
                r"(?:confront\w*|expose\w*|catch\w*|unmask\w*|odhal\w*|chyt\w*|chyť\w*|"
                r"zastraš\w*|zastras\w*|prokáž\w*|prokaz\w*|dokáž\w*|dokaz\w*|přistih\w*|"
                r"pristih\w*|proplíž\w*|propliz\w*).{0,80}"
                r"(?:rumor\w*|gossip\w*|claw\w*|grease\w*|hawker\w*|fence\w*|nib\w*|"
                r"drb\w*|dráp\w*|drap\w*|přívoz\w*|privoz\w*|mast\w*|řetěz\w*|retez\w*|"
                r"plot\w*|šiř\w*|sir\w*|překup\w*|prekup\w*|pověst\w*|povest\w*|falešn\w*|falesn\w*)",
                re.I,
            ),
            re.compile(
                r"(?:rumor\w*|gossip\w*|claw\w*|grease\w*|hawker\w*|fence\w*|nib\w*|drb\w*|"
                r"dráp\w*|drap\w*|přívoz\w*|privoz\w*|mast\w*|řetěz\w*|retez\w*|plot\w*|"
                r"šiř\w*|sir\w*|překup\w*|prekup\w*|pověst\w*|povest\w*|falešn\w*|falesn\w*)"
                r".{0,80}(?:confront\w*|expose\w*|catch\w*|unmask\w*|odhal\w*|chyt\w*|chyť\w*|"
                r"zastraš\w*|zastras\w*|prokáž\w*|prokaz\w*|dokáž\w*|dokaz\w*|přistih\w*|"
                r"pristih\w*|proplíž\w*|propliz\w*)",
                re.I,
            ),
            re.compile(r"claw grease.{0,48}(?:rumor|hawker|fence|drb|plot)", re.I),
        ),
    ),
    (
        "market.search_waterway_fence_chalk",
        (
            re.compile(r"wet brass chalk", re.I),
            re.compile(r"(?:fence|board|prkno).{0,32}chalk", re.I),
            re.compile(r"pick the fence board for wet brass chalk", re.I),
        ),
    ),
    (
        "market.invent_brass_scheme",
        (
            re.compile(r"invent.{0,40}(?:scheme|brass|chalk|smuggl).{0,40}(?:nib|fence|board)", re.I),
            re.compile(r"invent.{0,48}next\s+move.{0,40}(?:smuggl|chalk|brass|fence)", re.I),
            re.compile(r"trace.{0,40}(?:brass|chalk).{0,32}(?:smuggl|runner).{0,24}(?:nib|fence)", re.I),
            re.compile(r"ferry\s+grease.{0,40}(?:brass|chalk|smuggl)", re.I),
        ),
    ),
    (
        "shrine.invent_brass_scheme",
        (
            re.compile(r"invent.{0,40}(?:scheme|brass|chalk|smuggl).{0,40}(?:nib|fence|board)", re.I),
            re.compile(r"invent.{0,48}next\s+move.{0,40}(?:smuggl|chalk|brass|fence)", re.I),
            re.compile(r"trace.{0,40}(?:brass|chalk).{0,32}(?:smuggl|runner).{0,24}(?:nib|fence)", re.I),
            re.compile(r"ferry\s+grease.{0,40}(?:brass|chalk|smuggl)", re.I),
        ),
    ),
    (
        "shrine.speak_caldus",
        (
            re.compile(
                r"(?:talk|speak|mluv|promluv|zept|tell).{0,40}caldus"
                r"(?!.*(?:bell|zvon|vault|krypt|ech|zelen|green hand|útržek|utrzek|fragment|"
                r"ledger|doklad|důkaz|dukaz|bandit|lupič|lupi|tábor|tabor|"
                r"stolen shrine|shrine goods|shrine brass|goods proof|ukraden|zbož|zbozi|svatyn|"
                r"warden|str[aá][zž]ce|strazce|pit|j[aá]m|report|ohl[aá]s|victory|fell|padl|"
                r"gossip|rumou?r|chalk|scrap|seal|burn))",
                re.I,
            ),
            re.compile(
                r"(?:jdu|jít|jit|půjdu|pujdu|vyrazím|vyrazim|go|head|přistoup|pribliz|priblíž|přiblíž|"
                r"approach|walk).{0,24}(?:za |k |to )?caldus",
                re.I,
            ),
            re.compile(r"^talk to caldus$", re.I),
        ),
    ),
    (
        "market.speak_nib",
        (
            re.compile(
                r"(?:talk|speak|mluv|promluv|zept).{0,40}nib"
                r"(?!.*(?:bell|zvon|ledger|doklad|slip|lístek|listek|fence|prkno|"
                r"pilgrim|poutnick|iou|úpis|upis))",
                re.I,
            ),
            re.compile(
                r"(?:jdu|jít|jit|půjdu|pujdu|vyrazím|vyrazim|go|head|přistoup|pribliz|priblíž|přiblíž|"
                r"approach|walk).{0,24}(?:za |k |to )?nib",
                re.I,
            ),
            re.compile(r"^talk to nib$", re.I),
        ),
    ),
)


_CELLAR_THIEVES_TOOLS_MENTION = re.compile(
    r"thieves['']?\s*tools|zlod[eě]jsk|pakl[ií][cč]",
    re.I,
)


def match_interaction_ids(
    text: str,
    allowed_ids: Iterable[str],
    *,
    interaction_rows: Iterable[dict[str, Any]] | None = None,
) -> list[tuple[str, float]]:
    from .scene_interaction_match import (
        match_named_spell_manipulate_interaction_ids,
        match_talk_interaction_ids,
        match_travel_interaction_ids,
        player_follows_broken_moon_mark_to_market,
        player_inspects_wet_tracks,
    )

    allowed = set(allowed_ids)
    folded = re.sub(r"\s+", " ", text.casefold()).strip()
    hits: list[tuple[str, float]] = []
    from app.engine.intent import utterance_has_refusal_cue

    refusing = utterance_has_refusal_cue(text)
    skip_on_refusal = {
        "shrine.altar_take",
        "bandit.help_wounded",
        "bandit.fallout_pay",
        "landing.pay_toll",
        "wharf.buy_hush",
    }
    for interaction_id, patterns in _ALIAS_ROWS:
        if interaction_id not in allowed:
            continue
        if refusing and interaction_id in skip_on_refusal:
            continue
        for pattern in patterns:
            if pattern.search(text) or pattern.search(folded):
                hits.append((interaction_id, 0.85))
                break
    if _CELLAR_THIEVES_TOOLS_MENTION.search(text) or _CELLAR_THIEVES_TOOLS_MENTION.search(folded):
        thieves = [row for row in hits if row[0] == "cellar.panel_thieves_tools"]
        if thieves and "cellar.panel_thieves_tools" in allowed:
            drops = {"cellar.panel_force", "cellar.panel_dex"}
            hits = thieves + [row for row in hits if row[0] not in drops and row[0] != "cellar.panel_thieves_tools"]
    if (
        "corridor.inspect_tracks" in allowed
        and player_inspects_wet_tracks(text)
        and not any(row[0] == "corridor.inspect_tracks" for row in hits)
    ):
        hits.append(("corridor.inspect_tracks", 0.85))
    if (
        "corridor.follow_brass_token_to_market" in allowed
        and player_follows_broken_moon_mark_to_market(text)
        and not any(row[0] == "corridor.follow_brass_token_to_market" for row in hits)
    ):
        hits.append(("corridor.follow_brass_token_to_market", 0.85))
    if interaction_rows:
        existing = {row[0] for row in hits}
        for iid, score in match_travel_interaction_ids(text, allowed, interaction_rows):
            if iid not in existing:
                hits.append((iid, score))
                existing.add(iid)
        for iid, score in match_talk_interaction_ids(text, allowed, interaction_rows):
            if iid not in existing:
                hits.append((iid, score))
                existing.add(iid)
        spell_hits = match_named_spell_manipulate_interaction_ids(text, allowed, interaction_rows)
        if spell_hits:
            drops = {"cellar.panel_force"}
            hits = [row for row in hits if row[0] not in drops]
            for iid, score in spell_hits:
                if iid not in existing:
                    hits.append((iid, score))
                    existing.add(iid)
    return hits
