import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { applyCzechDiacritics } from './i18n/csDiacritics';

export type Locale = 'en' | 'cs';

const STORAGE_KEY = 'app_locale';

function telegramLanguagePrefersCzech(): boolean {
  const code = window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code?.toLowerCase();
  if (code?.startsWith('cs') || code?.startsWith('sk')) return true;
  return false;
}

function browserLanguagePrefersCzech(): boolean {
  const lang = typeof navigator !== 'undefined' ? navigator.language?.toLowerCase() : '';
  return Boolean(lang?.startsWith('cs') || lang?.startsWith('sk'));
}

function localeFromQuery(): Locale | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
  if (raw === 'cs' || raw === 'en') return raw;
  return null;
}

export function readInitialLocale(): Locale {
  const fromQuery = localeFromQuery();
  if (fromQuery) return fromQuery;
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'cs' || saved === 'en') return saved;
  if (telegramLanguagePrefersCzech()) return 'cs';
  if (browserLanguagePrefersCzech()) return 'cs';
  return 'en';
}

const cs: Record<string, string> = {
  'Opening your adventure…': 'Otevírám tvé dobrodružství…',
  'Checking your session…': 'Kontroluji relaci…',
  'Signing you in…': 'Přihlašuji…',
  'Could not load your adventure data.': 'Nepodařilo se načíst data dobrodružství.',
  'Telegram sign-in failed.': 'Přihlášení přes Telegram se nepodařilo.',
  'A network error stopped sign-in. Check your connection and try again.': 'Síťová chyba zastavila přihlášení. Zkontroluj připojení a zkus to znovu.',
  'The server is temporarily unavailable. Try again in a moment.': 'Server je dočasně nedostupný. Zkus to za chvíli znovu.',
  'Your saved session expired. Sign in again.': 'Uložená relace vypršela. Přihlas se znovu.',
  'Telegram sign-in failed. Retry below or use a browser account.': 'Přihlášení přes Telegram selhalo. Zkus to níže znovu nebo použij účet v prohlížeči.',
  'Your account loaded but game data failed. Try again.': 'Účet se načetl, ale herní data selhala. Zkus to znovu.',
  'Telegram is the preferred sign-in inside the Mini App. You can retry or use a browser account below.': 'V Mini App je preferované přihlášení přes Telegram. Můžeš to zkusit znovu nebo použít účet v prohlížeči níže.',
  'Telegram sign-in is recommended here. You can also use a browser account and link Telegram in Settings.': 'Doporučujeme přihlášení přes Telegram. Můžeš také použít účet v prohlížeči a propojit Telegram v Nastavení.',
  'Retry Telegram sign-in': 'Zkusit znovu přihlášení přes Telegram',
  'Retry loading adventure data': 'Zkusit znovu načíst data dobrodružství',
  'Loading character creation…': 'Načítám tvorbu postavy…',
  'Loading the adventure…': 'Načítám dobrodružství…',
  'Loading character sheet…': 'Načítám kartu postavy…',
  'Loading the world map…': 'Načítám mapu světa…',
  'Loading quests…': 'Načítám úkoly…',
  'Loading journal…': 'Načítám kroniku…',
  'Loading tools…': 'Načítám nástroje…',
  'Loading privacy…': 'Načítám soukromí…',
  'Loading feedback…': 'Načítám zpětnou vazbu…',
  'Sign in with browser account': 'Přihlásit se účtem v prohlížeči',
  'Sign in with your username and password. Link Telegram later from Settings when you open the Mini App.': 'Přihlas se uživatelským jménem a heslem. Telegram propojíš později v Nastavení, až otevřeš Mini App.',
  'Sign-in method': 'Způsob přihlášení',
  'Signed in with Telegram': 'Přihlášeno přes Telegram',
  'Signed in with a browser account': 'Přihlášeno účtem v prohlížeči',
  'Browser account — link Telegram to unify access': 'Účet v prohlížeči — propoj Telegram pro jednotný přístup',
  'THE WHISPERING CELLAR': 'ŠEPTAJÍCÍ SKLEP',
  'Your story begins in Telegram': 'Tvůj příběh začíná v Telegramu',
  'Sign in to continue': 'Pro pokračování se přihlas',
  Username: 'Uživatelské jméno',
  Password: 'Heslo',
  'Sign in': 'Přihlásit se',
  'Create account': 'Vytvořit účet',
  'Open the Mini App from Telegram to confirm your identity.':
    'Pro potvrzení identity otevři Mini App v Telegramu.',
  'Telegram account linked. You can open the same heroes from Telegram or the browser.':
    'Účet Telegramu propojen. Stejné hrdiny otevřeš z Telegramu i z prohlížeče.',
  'Could not link Telegram.': 'Telegram se nepodařilo propojit.',
  'Could not sign in.': 'Přihlášení se nepodařilo.',
  'Link Telegram': 'Propojit Telegram',
  'Connect this browser account to your Telegram identity so both entry points share the same heroes.': 'Propoj účet v prohlížeči s Telegramem, aby oba vstupy sdílely stejné hrdiny.',
  'Linking…': 'Propojuji…',
  'Link Telegram now': 'Propojit Telegram teď',
  HP: 'ŽP',
  XP: 'ZK',
  vs: 'proti',
  'Hit points short': 'Životy',
  'Close help': 'Zavřít nápovědu',
  'Pick a spell': 'Vyber kouzlo',
  'Prepare spells': 'Připravit kouzla',
  'Choose': 'Vyber',
  'leveled spell(s) for your next adventure.': 'kouzel vyšší úrovně pro další výpravu.',
  'Always prepared': 'Vždy připravená',
  'Save prepared spells': 'Uložit připravená kouzla',
  'Shield is available only during an enemy attack reaction window.': 'Štít lze seslat pouze v reakčním okně při útoku nepřítele.',
  'Only Shield can be cast during this reaction window.': 'V tomto reakčním okně lze seslat pouze Štít.',
  Cantrip: 'Trik',
  Quests: 'Úkoly',
  'Filter journal': 'Filtrovat deník',
  'Jump to latest entry': 'Přejít na nejnovější záznam',
  ACCOUNT: 'ÚČET',
  'No spell selected': 'Žádné kouzlo',
  'Story turns use the free offline narrator. Credits apply only if you enable paid narration in Settings.': 'Tahy příběhu používají bezplatného offline vypravěče. V této closed betě placenou naraci v Nastavení zapnout nejde.',
  'Story turns use the free offline narrator. This closed beta build uses Lite only — paid narration cannot be enabled in Settings.':
    'Tahy příběhu používají bezplatného offline vypravěče. Tato closed beta používá jen Lite — placenou naraci v Nastavení zapnout nejde.',
  'Continue to revive': 'Přejít k obnovení',
  'Send': 'Odeslat',
  'Lite storyteller': 'Vypravěč Lite',
  'This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at the official SRD page. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License.': 'Tato hra využívá materiál z System Reference Document 5.1 („SRD 5.1“) od Wizards of the Coast LLC, dostupného na oficiální stránce SRD. SRD 5.1 je licencováno pod licencí Creative Commons Attribution 4.0 International.',
  'Open this app from Telegram to sign in.': 'Pro přihlášení otevři tuto aplikaci v Telegramu.',
  'Open this Mini App from your bot to sign in and continue your adventure.': 'Otevři tuto Mini App ze svého bota, přihlas se a pokračuj v dobrodružství.',
  'The reference library could not be loaded.': 'Knihovnu pravidel se nepodařilo načíst.',
  'Could not load the saved journal:': 'Nepodařilo se načíst uložený deník:',
  'Could not load the saved journal.': 'Nepodařilo se načíst uložený deník.',
  'Could not sign in or load your adventure.': 'Nepodařilo se přihlásit nebo načíst dobrodružství.',
  'Could not create the character.': 'Postavu se nepodařilo vytvořit.',
  'Could not create the ready-made hero.': 'Předpřipravenou postavu se nepodařilo vytvořit.',
  'The turn could not be completed.': 'Tah se nepodařilo dokončit.',
  'Could not save your language setting.': 'Jazyk se nepodařilo uložit. Zkus to znovu.',
  'Could not update campaign settings.': 'Nastavení kampaně se nepodařilo aktualizovat.',
  'Could not change the narrator tier.': 'Nepodařilo se změnit úroveň vypravěče.',
  'The energy for this narration mode ran out.': 'Došla energie pro tento režim vypravěče.',
  'Switch to Lite to keep playing with the free offline storyteller.': 'Přepni na Lite a pokračuj ve hře s bezplatným offline vypravěčem.',
  'Switch to Lite': 'Přepnout na Lite',
  'Could not rate the encounter.': 'Střet se nepodařilo vyhodnotit.',
  'Go to home': 'Přejít na úvod',
  'ADVENTURE COMPANION': 'PRŮVODCE DOBRODRUŽSTVÍM',
  'Choose or create an adventurer before beginning the story.': 'Než začneš příběh, vyber nebo vytvoř dobrodruha.',
  'Back to home': 'Zpět na úvod',
  'Main navigation': 'Hlavní navigace',
  Hub: 'Přehled',
  Overview: 'Přehled',
  Adventure: 'Hra',
  Character: 'Postava',
  SUGGESTED: 'DOPORUČENO',
  'Suggested actions': 'Doporučené akce',
  'More actions': 'Další akce',
  'Not enough gold': 'Nedostatek zlata',
  'GROW THE PARTY': 'ROZŠIŘ DRUŽINU',
  'Invite friends': 'Pozvi přátele',
  'Share Doupě Draka with friends — invite links help us grow the playtest.': 'Sdílej Doupě Draka s přáteli — pozvánky nám pomáhají s playtestem.',
  'Share invite link': 'Sdílet pozvánku',
  'Copy link': 'Kopírovat odkaz',
  'Invite link copied to clipboard.': 'Odkaz pozvánky zkopírován.',
  'Share sheet opened.': 'Sdílení otevřeno.',
  'Create another adventurer': 'Vytvořit dalšího dobrodruha',
  'Manage other heroes, invites, and references from the More tab.': 'Další hrdiny, pozvánky a referenci najdeš v záložce Více.',
  'Pick a ready-made hero or build your own — your adventure starts on the Play tab.': 'Vyber hotového hrdinu nebo si postav vlastního — hra začíná na záložce Hra.',
  'Pick a ready-made hero or build your own — after creation you land on Adventure to play Chapter One.':
    'Vyber hotového hrdinu nebo si postav vlastního — po vytvoření tě hra přenese do Hry a Kapitoly 1.',
  'Your first turn is on the Adventure tab — tap a chip or type what you try.':
    'První tah je na záložce Hra — klepni na čip nebo napiš, co zkusíš.',
  'Lite storyteller is free for every turn. Adventure tab: pick a scene action or describe what you do — Czech or English.':
    'Vypravěč Lite je zdarma na každý tah. Záložka Hra: zvol scénovou akci nebo napiš, co děláš — česky i anglicky.',
  'Adventure tab: pick a scene action or describe what you do — Czech or English.':
    'Záložka Hra: zvol scénovou akci nebo napiš, co děláš — česky i anglicky.',
  'Ask Rell the toll price before you commit — persuasion, gold, or steel can each clear the pier.':
    'Nejdřív se zeptej Rella na mýtné — přesvědčení, zlato i ocel mohou přístaviště otevřít.',
  'Trained Persuasion can talk Rell down — camp mercy and Echo rites may ease his DC.':
    'Vycvičené přesvědčování může Rella usadit — milosrdenství v táboře a ozvěnové rituály sníží DC.',
  'Deception can bluff past Rell once — intimidation and coin stay on the table.':
    'Lživost může Rella jednou obejít — zastrašení i zaplacení zůstávají možnosti.',
  'Intimidation can cow Rell once — persuasion or paying the toll still work.':
    'Zastrašení může Rella jednou zatlačit — přesvědčení i zaplacení mýtného pořád fungují.',
  'Echo Ward haunt': 'Ozvěnová strašidla',
  'Your adventure begins, {name}.': 'Tvoje dobrodružství začíná, {name}.',
  'Tap Explore to search the area. Each survey can reveal tracks, gold, or danger.':
    'Klepni na Prozkoumat a prohledej okolí. Každý průzkum může přinést stopy, zlato i nebezpečí.',
  'Explore searches the scene — tracks, loot, or a fight may follow. Scene chips handle travel, NPCs, and quests.':
    'Prozkoumání projde scénu — mohou vyjít stopy, kořist i boj. Scénové čipy řeší cestování, NPC a úkoly.',
  'Survey the cellar when you are ready — tracks, coin, or danger may answer. Travel chips open the way to Caldus at the shrine.':
    'Až budeš připraven, prozkoumej sklep — mohou se ukázat stopy, mince i nebezpečí. Cestovní čipy otevřou cestu ke Caldusovi ve svatyni.',
  'A sealed stone panel waits in this cellar — choose a class approach or inspect it, then use a travel chip to reach Caldus at the shrine.':
    'V tomhle sklepě čeká kamenná deska — zvol přístup své třídy nebo prozkoumej sklep, pak použij cestovní čip ke Caldusovi ve svatyni.',
  'Search the area for tracks, coin, or trouble':
    'Prohledej okolí — stopy, mince nebo nebezpečí',
  'Got it': 'Rozumím',
  'Explore tip': 'Tip k průzkumu okolí',
  'Combat tip': 'Tip k boji',
  'Tap Attack or a spell to act. When your main action is spent, tap End turn — the foe strikes back. Bonus actions like Second Wind use their own button.':
    'Klepnutím na Útok nebo kouzlo provedeš akci. Po hlavní akci protivník obvykle odpoví automaticky; po samotném pohybu nebo bonusové akci klepni na Konec tahu. Bonusové akce jako Druhý dech mají vlastní tlačítko.',
  'You begin in the Whispering Cellar on the Adventure screen — use chips or free text for your first action.':
    'Začínáš v Šeptajícím sklepě na záložce Hra — první akci zadej čipem nebo volným textem.',
  'GETTING STARTED': 'ZAČÍNÁME',
  'The corridor slopes toward Caldus at the Shrine of the Forgotten — use Travel or a scene chip when you are ready.':
    'Chodba svažuje ke Caldusovi ve Svatyni zapomenutých — až budeš připraven, zvol cestovní nebo scénový čip.',
  'Tap a chip or type what you do (Czech or English). Travel chips lead deeper — the shrine comes first.':
    'Klepni na čip nebo napiš, co děláš (čeština nebo angličtina). Cestovní čipy vedou hlouběji — první je cesta ke svatyni.',
  'Tap a chip or type your action — Czech or English. The rules decide what happens.':
    'Klepni na čip nebo napiš akci — čeština nebo angličtina. Pravidla rozhodnou výsledek.',
  'Use a chip below or describe your action in Czech or English.':
    'Použij čip níže nebo popiš akci česky nebo anglicky.',
  'A Fighter can use Strength to force the panel, but it may make noise.':
    'Bojovník může desku vypáčit silou, ale riskuje hluk.',
  'A Rogue can try thieves\' tools for a quiet opening.':
    'Tulák může zkusit otevřít desku potichu zlodějským nářadím.',
  'A Cleric can use Guidance to help with the mechanism.':
    'Klerik si může při uvolňování mechanismu pomoci kouzlem Vedení.',
  'A Wizard can try Mage Hand on the mechanism from a distance.':
    'Čaroděj může na mechanismus dosáhnout kouzlem Mágova ruka.',
  'A Wizard can cast Detect Magic on the Echo Ward — or study it with Arcana first.':
    'Čaroděj může na Ozvěnovou stráž seslat Detekci magie — nebo ji nejdřív prostudovat Mystikou.',
  'A Rogue with thieves\' tools can pick the glyph trap more safely than raw hands.':
    'Tulák se zlodějským nářadím může glyfovou past řešit bezpečněji než holýma rukama.',
  'A Cleric can bind the Echo Ward once the trap is handled — Guidance helps earlier checks.':
    'Klerik může Ozvěnovou stráž svázat, až je past vyřešená — Vedení pomůže u dřívějších hodů.',
  'Bind the echo with Religion': 'Svázat ozvěnu pomocí Náboženství',
  'Bind the echo with History': 'Svázat ozvěnu pomocí Historie',
  'Silence the echo with Arcana': 'Umlčet ozvěnu pomocí Mystiky',
  'Silence the echo with Intimidation': 'Umlčet ozvěnu pomocí Zastrašování',
  'A Fighter can silence the ward by steel if study and spells are not your path.':
    'Bojovník může stráž umlčet ocelí, když studium a kouzla nejsou tvá cesta.',
  'Study the Echo Ward before you touch it — Investigation or Arcana applies.':
    'Než se Ozvěnové stráže dotkneš, prostuduj ji — platí vyšetřování nebo mystika.',
  'Trained Stealth can slip past the sentries — talking to or fighting the captain remain options.':
    'Trénink v plížení ti může pomoct projet kolem stráží — s velitelem jde pořád mluvit nebo bojovat.',
  'Your soldier bearing maps the tent lanes — Stealth is softer here than a cold approach to the sentries.':
    'Vojenská hodnost ti ukáže přístup mezi stany — plížení je tu snazší než holý boj se strážemi.',
  'Elf Keen Senses train Perception — inspect or listen at the panel before forcing it.':
    'Elfí bystré smysly trénují Vnímání — prohlédni nebo poslouchej u desky dřív, než ji vynutíš.',
  'Elven Perception catches subtler water sounds — listen before you rush the stalker.':
    'Elfí vnímání zachytí jemnější zvuky ve vodě — poslouchej, než na stopovače spěcháš.',
  'Keen Senses steady track reads in the corridor dust — inspect the tracks before you travel on.':
    'Bystré smysly usnadní čtení stop v prachu chodby — prozkoumej stopy, než vyrazíš dál.',
  'Dwarven Stonecunning doubles History on stonework — bind the Echo Ward with History when you are ready.':
    'Trpasličí kamenoznalost zdvojnásobí Historii u kamenictví — až budeš připraven, svázej Ozvěnovou stráž Historií.',
  'Dwarven Resilience steadies you against poison — vault hazards can still test your constitution saves.':
    'Trpasličí odolnost ti pomáhá proti jedu — pasti v kryptě stejně prověří záchrany na Odolnost.',
  'Halfling Brave favors frightened saves — brace when the Bell Chorus tests Wisdom in the Pit.':
    'Hobití statečnost pomáhá proti strachu — připrav se, až Sbor zvonů v Jamě prověří Moudrost.',
  'Temple shelter reveals the thief\'s route — seek shelter of the faithful before you press the bell hunt.':
    'Útočiště chrámu odhalí stopu zloděje — požádej o útočiště víry dřív, než půjdeš po zvonu.',
  'Researcher training deciphers vault inscriptions — divine casters pair it with Guidance; wizards often cast Detect Magic before the Pit.':
    'Výzkumný trénink rozluští nápisy v kryptě — kněží ho často spojí s Vedení; čarodějové před Jamou často sesílají Odhalení magie.',
  'Your criminal contact confirmed Nib fenced the shrine bell — persuade him while bluff and threats stay unspent.':
    'Kontakt z podsvětí potvrdil, že Nib pašuje zvon — přesvědč ho, dokud blaf a výhrůžky nejsou utracené.',
  'Rustic hospitality earns Mara\'s warning — call on it before the waterway stalker closes in.':
    'Lidová pohostinnost ti vyslouží Marino varování — využij ji, než se vodní otravce přiblíží.',
  'Mara\'s bond softens the waterway stalker — listen, Light, or a careful approach land easier.':
    'Marino pouto zmírní útok vodního otravce — naslouchej, použij Světlo nebo postupuj opatrně.',
  'Your hermit discovery lights the ferry chain — share it before Athletics or Acrobatics crossings spend.':
    'Poustevnické zjevení osvětlí přívozní řetěz — sdílej je, než vyčerpáš Atletiku nebo Akrobacii.',
  'Hermit insight steadies the broken chain grip — Athletics and Acrobatics crossings run softer here.':
    'Poustevnický vhled stabilizuje úchop zlomeného řetězu — přechody Atletikou a Akrobacií jsou tu snazší.',
  'The contact\'s market rumor still corners Nib — use the next social chip before proof or spent paths close options.':
    'Trhové zvěsti od kontaktu Niba stále tlačí do kouta — použij další sociální čip, než důkaz nebo vyčerpané cesty zavřou možnosti.',
  'Light can reveal the waterway stalker with a steadier read — a raw listen or careful approach remain options.':
    'Světlo může vodního otravce odhalit jistěji — holé poslouchání nebo opatrný přístup pořád zůstávají možnosti.',
  'Trained Stealth can help you approach the waterway stalker carefully — Light or a straight listen remain options.':
    'Trénink v plížení pomůže k vodnímu otravci potichu — Světlo nebo přímé poslechnutí jsou pořád možnosti.',
  'Your trained Intimidation can talk past the captain — or sneak and fight remain options.':
    'Trénink v zastrašování může u velitele projít — plížení a boj pořád zůstávají možnosti.',
  'Your trained Deception can bluff the captain — sneak and steel stay on the table.':
    'Trénink v oklamání může velitele obalamutit — plížení i ocel zůstávají na stole.',
  'Your trained Persuasion can reason with the captain — other approaches still exist.':
    'Trénink v přesvědčování může velitele usmířit — ostatní přístupy pořád existují.',
  'Thieves\' tools lift the loose board cleanly — show the courier mark if you carry one to ease the DC.':
    'Zlodějské nářadí zvedne volnou desku čistě — máš-li poselskou značku, ukaž ji a usnadníš si hod.',
  'Thieves\' tools lift the loose board cleanly — fighters pry and clerics often cast Guidance first.':
    'Zlodějské nářadí zvedne volnou desku čistě — bojovníci páčí a klerici často nejdřív sesílají Vedení.',
  'A Fighter can pry the wet brass chalk free with Strength — thieves\' tools, Guidance, or Investigation remain options.':
    'Bojovník může mokrý mosazný křídu vypáčit silou — zlodějské nářadí, Vedení nebo vyšetřování zůstávají možnosti.',
  'Guidance steadies the fence-board search — thieves\' tools or a careful Investigation still work.':
    'Vedení stabilizuje hledání za plotem — zlodějské nářadí nebo pečlivé vyšetřování pořád fungují.',
  'Investigation finds the wet brass chalk — fighters pry, rogues use tools, divine casters often cast Guidance first.':
    'Vyšetřování najde mokrý mosazný kříd — bojovníci páčí, tuláci používají nářadí, kněží často nejdřív Vedení.',
  'Nib should honor your shrine proof for the bell — bluff and threats stay unspent if you prefer.':
    'Nib by měl uctít tvůj důkaz ze svatyně ohledně zvonu — blafování a výhrůžky zůstávají nevyčerpané, pokud chceš.',
  'Your trained Deception can bluff Nib for the bell — Persuasion, threats, or later proof remain options.':
    'Trénink v oklamání může Niba obalamutit kvůli zvonu — přesvědčování, výhrůžky nebo pozdější důkaz zůstávají možnosti.',
  'Your trained Intimidation can threaten Nib for the bell — persuasion, bluff, or proof stay on the table.':
    'Trénink v zastrašování může Niba vyděsit kvůli zvonu — přesvědčování, blaf a důkazy zůstávají na stole.',
  'Your trained Persuasion can reason with Nib for the bell — deception, threats, and proof paths still exist.':
    'Trénink v přesvědčování může s Nibem jednat o zvon — oklamání, výhrůžky a cesty důkazem pořád existují.',
  'Mage Hand can reach the glyph trap from safety — study the ward first if you want a read on the magic.':
    'Mágova ruka dosáhne na glyfovou past z bezpečné dálky — chceš-li nejdřív pochopit kouzla, prostuduj stráž.',
  'As a Fighter, force stuck panels and meet threats with steel — Strength and your blade matter here.':
    'Bojovník se může do zaseknuté desky opřít silou. Když ho hluk prozradí, má po ruce meč.',
  'As a Rogue, try stealth, careful searches, and thieves\' tools — Dexterity opens what force would break.':
    'Tulák umí postupovat tiše. Prohlédni si spáry a zkus zlodějské nářadí tam, kde by síla mohla mechanismus poškodit.',
  'As a Cleric, Guidance and sacred insight steady hard checks — Wisdom and your faith shape this cellar.':
    'Klerik spoléhá na moudrost a víru. Při obtížné zkoušce mu může pomoci kouzlo Vedení.',
  'As a Wizard, Mage Hand and cantrips reach what hands cannot — Intelligence and prepared spells matter here.':
    'Čaroděj se může spolehnout na důvtip a připravená kouzla. Mágova ruka dosáhne i tam, kam vlastní rukou nedosáhneš.',
  'Return to the Shrine of the Forgotten and report the Bell Warden\'s fall — the chapter coda waits there.':
    'Vrať se do Svatyně Zapomenutých a ohlas pád Zvonového strážce — coda kapitoly tam čeká.',
  'Return to the shrine to tell Caldus the Warden fell':
    'Vrať se do svatyně a řekni Caldusovi, že Strážce padl',
  'Reach level 3 before the Bell Warden':
    'Dosáhni 3. úrovně před Zvonovým strážcem',
  'Claim the crypt relic, clear the Bandit Camp, or press vault fights for experience — then enter the Pit at level 3.':
    'Získej kryptovou relikvii, vyčisti Tábor banditů nebo tlač boje ve Vaultu — pak vstup do Jámy na 3. úrovni.',
  'Survive the vault first descent and gather experience here — reach level 3 before the Bell Warden.':
    'Přežij první sestup do Vaultu a sbírej zkušenosti tady — dosáhni 3. úrovně před Zvonovým strážcem.',
  'Descend into the Vault of Echoes for the first descent and experience — reach level 3 before the Bell Warden.':
    'Sestup do Komnaty ozvěn pro první sestup a zkušenosti — dosáhni 3. úrovně před Zvonovým strážcem.',
  'Travel to the Vault of Echoes toward the crypt relic — grow to level 3 before the Bell Warden.':
    'Cestuj do Komnaty ozvěn za kryptovou relikvií — zesíl na 3. úroveň před Zvonovým strážcem.',
  'Travel to the Goblin Market toward the Bandit Camp — grow to level 3 before the Bell Warden.':
    'Cestuj na Gobliní trh směrem k Táboru banditů — zesíl na 3. úroveň před Zvonovým strážcem.',
  'Claim the crypt relic in the Forgotten Crypt — or press the Bandit Camp / vault fights — then the Pit at level 3.':
    'Získej kryptovou relikvii v Zapomenuté kryptě — nebo tlač Tábor banditů / boje ve Vaultu — pak Jáma na 3. úrovni.',
  'Claim the crypt relic here for experience — or press the Bandit Camp / vault fights — then the Pit at level 3.':
    'Získej kryptovou relikvii tady pro zkušenosti — nebo tlač Tábor banditů / boje ve Vaultu — pak Jáma na 3. úrovni.',
  'Press the Bandit Camp for experience and evidence — or vault fights — then the Pit at level 3.':
    'Prozkoumej Tábor banditů pro zkušenosti a důkazy — nebo boje ve Vaultu — pak Jáma na 3. úrovni.',
  'Clear the Bandit Camp for experience and evidence — or press vault fights — then the Pit at level 3.':
    'Vyčisti Tábor banditů pro zkušenosti a důkazy — nebo tlač boje ve Vaultu — pak Jáma na 3. úrovni.',
  'Press vault fights for experience — you already hold the crypt relic and bandit evidence — then the Pit at level 3.':
    'Tlač boje ve Vaultu pro zkušenosti — relikvii i banditské důkazy už máš — pak Jáma na 3. úrovni.',
  'Travel to the Sunken Corridor toward the Vault of Echoes — gather experience, then the Pit at level 3.':
    'Cestuj do Potopené chodby směrem ke Komnatě ozvěn — sbírej zkušenosti, pak Jáma na 3. úrovni.',
  'Travel to the Shrine of the Forgotten toward the Bandit Camp — grow to level 3 before the Bell Warden.':
    'Cestuj do Svatyně Zapomenutých směrem k Táboru banditů — zesíl na 3. úroveň před Zvonovým strážcem.',
  'Travel to the Shrine of the Forgotten toward the crypt relic — grow to level 3 before the Bell Warden.':
    'Cestuj do Svatyně Zapomenutých za kryptovou relikvií — zesíl na 3. úroveň před Zvonovým strážcem.',
  'Seek the crypt relic to grow stronger':
    'Hledej kryptovou relikvii, abys zesílil',
  'Seek the crypt relic via Vault of Echoes':
    'Hledej kryptovou relikvii přes Komnatu ozvěn',
  'Seek the crypt relic via Shrine of the Forgotten':
    'Hledej kryptovou relikvii přes Svatyni Zapomenutých',
  'Press the Bandit Camp for experience and evidence':
    'Prozkoumej Tábor banditů pro zkušenosti a důkazy',
  'Press the Bandit Camp via Goblin Market':
    'Prozkoumej Tábor banditů přes Gobliní trh',
  'Press the Bandit Camp via Shrine of the Forgotten':
    'Prozkoumej Tábor banditů přes Svatyni Zapomenutých',
  'Press the Bandit Camp via Vault of Echoes':
    'Prozkoumej Tábor loupežníků přes Komnatu ozvěn',
  'Scout the Pit rim (fight at level 3)':
    'Prozkoumej okraj Jámy (souboj od 3. úrovně)',
  'The Bell Warden\'s Pit lies below, but you need more experience (level 3) before that fight — crypt relic, bandit camp, or vault fights still harden you.':
    'Jáma Zvonového strážce leží níž, ale před soubojem potřebuješ víc zkušeností (3. úroveň) — kryptová relikvie, tábor banditů nebo boje ve Vaultu tě ještě zocelí.',
  'The Warden stirs, but you are not ready to face it (need level 3). Study the rim or leave for the crypt relic, bandit camp, or vault fights.':
    'Strážce se hýbe, ale nejsi připravený ho čelit (potřeba 3. úroveň). Prostuduj okraj nebo odejdi za kryptovou relikvií, táborem banditů či boji ve Vaultu.',
  'Stone panel': 'Kamenná deska',
  'Offering bowl': 'Obětní mísa',
  "Nib's stall": 'Nibův stánek',
  'Loose fence board behind the stall': 'Uvolněná prkna za stánkem',
  'Bounty notice': 'Oznámení o odměně',
  'Wounded bandit runner': 'Zraněný banditský běžec',
  "Captain's abandoned stash": 'Opuštěná kapitanova skrýš',
  'Wet tracks through the flooded corridor': 'Mokré stopy zatopenou chodbou',
  'Broken ferry chain': 'Přetržený přívozní řetěz',
  'Inspect the broken ferry chain': 'Prohlédnout přetržený přívozní řetěz',
  scratched: 'se škrábanci',
  full: 'plná',
  empty: 'prázdná',
  respected: 'uctěná',
  carved: 'vytesaná',
  studied: 'prozkoumaná',
  closed: 'zavřený',
  loose: 'uvolněná',
  pinned: 'přibitá',
  wounded: 'zraněný',
  hidden: 'skrytá',
  looted: 'vypleněná',
  logged: 'zaznamenané',
  silt: 'bahno',
  ominous: 'zlověstné',
  smeared: 'rozmazaná',
  ruined: 'zničená',
  'LAST STORY BEAT': 'POSLEDNÍ PŘÍBĚH',
  'Quest log': 'Deník úkolů',
  'All beats': 'Vše',
  'Story': 'Příběh',
  Combat: 'Boj',
  'Combat actions': 'Bojové akce',
  'First fight guide': 'Nápověda k prvnímu souboji',
  'First fight reaction guide': 'Nápověda k první reakci v souboji',
  'This is your first reaction window — the foe is striking. You get one Reaction each round; pick an option below or decline to take the hit.':
    'Poprvé ti nabízíme reakci — protivník útočí. V každém kole máš jednu Reakci; zvol možnost níže, nebo odmítni a přijmi zásah.',
  'Choose an action below, like calling your move at the table. The game resolves the roll and outcome; then the foe takes a turn. When the fight ends, your adventure continues in this same scene.':
    'Zvol akci níže, jako bys u stolu řekl, co děláš. Hra vyhodnotí hod i jeho důsledky a pak jedná protivník. Po boji pokračuješ v dobrodružství na tomto místě.',
  'The d6 landed on 1 during your survey, bringing a foe into this scene.':
    'Při průzkumu padla na šestistěnné kostce jednička — v téhle scéně se objevil nepřítel.',
  'As a Fighter, strike from Weapons and open Abilities for Second Wind when you are wounded.':
    'Jako Bojovník útoč ze záložky Zbraně a otevři Schopnosti pro Druhý dech, když jsi zraněný.',
  'As a Rogue, strike from Weapons and use Abilities for Hide when you need cover.':
    'Jako Zloděj útoč ze Zbraní a v Schopnostech použij Skrýt, když potřebuješ kryt.',
  'As a Rogue, strike from Weapons — Hide on Abilities unlocks at 2nd level.':
    'Jako Zloděj útoč ze Zbraní — Skrýt ve Schopnostech od 2. úrovně.',
  'As a Cleric, cast from Spells — Sacred Flame and other cantrips cost no slot.':
    'Jako Klerik čaruj z Kouzel — Posvátný plamen a jiné triky neberou žádný slot.',
  'As a Wizard, cast cantrips from Spells — Fire Bolt and similar tricks cost no slot.':
    'Jako Čaroděj házej triky z Kouzel — Ohnivá střela a podobné kouzla neberou slot.',
  'Combat abilities': 'Schopnosti',
  Items: 'Předměty',
  Tactics: 'Taktika',
  'Movement and defense': 'Pohyb a obrana',
  'Turn outcome': 'Výsledek',
  'Foe counter': 'Protiúder nepřítele',
  'What next': 'Co dál',
  'Structured turn facts are unavailable for this entry.': 'U tohoto staršího záznamu podrobnosti tahu chybí.',
  'Mechanical details (legacy)': 'Mechanické podrobnosti (starší záznam)',
  Battlefield: 'Bojiště',
  'Out of weapon reach.': 'Mimo dosah zbraně.',
  'Class features and modeled combat spells.': 'Schopnosti povolání a modelovaná bojová kouzla.',
  'Mechanical details': 'Mechanické podrobnosti',
  'Steel is drawn. The fight begins.': 'Zbraň je tasená. Souboj začíná.',
  'Unknown foe': 'Neznámý protivník',
  'Latest combat beat': 'Poslední bojový moment',
  'Your hero': 'Tvůj hrdina',
  'Channel a prepared spell.': 'Sesílej připravené kouzlo.',
  'No modeled combat spells are ready.': 'Žádné modelované bojové kouzlo není připraveno.',
  'Prepare known spells on your character sheet.': 'Připrav kouzla na listu postavy.',
  'Drink a potion from your pack.': 'Vypij lektvar z batohu.',
  'Drink a potion or sift muted brass dust from your pack.':
    'Vypij lektvar nebo použij ztlumený mosazný prach z batohu.',
  'Sift muted brass dust over your gear.': 'Použij ztlumený mosazný prach na své vybavení.',
  'No healing potion or muted brass dust in your inventory.':
    'V inventáři nemáš lektvar ani ztlumený mosazný prach.',
  'No healing potion in your inventory.': 'V inventáři nemáš lektvar.',
  'Loot or buy a healing potion first.': 'Nejdřív získej lektvar.',
  'Find muted brass dust first.': 'Nejdřív získej ztlumený mosazný prach.',
  'Until your next turn begins: visible attackers have disadvantage; Dexterity saves have advantage.': 'Do začátku dalšího tahu: viditelní útočníci mají nevýhodu a záchranné hody na Obratnost mají výhodu.',
  'Look for a chance to break away.': 'Hledej skulinu k úniku.',
  'Wait for the enemy to act.': 'Počkej, až protivník jedná.',
  'You are paralyzed and cannot act.': 'Jsi paralyzován a nemůžeš jednat.',
  'You are paralyzed this turn and cannot act.': 'Jsi paralyzovaný. Tento tah nemůžeš jednat.',
  'Action economy': 'Ekonomika akcí',
  'Main action': 'Hlavní akce',
  'Main choices': 'Hlavní volby',
  'Conditions': 'Stavy',
  'Action': 'Akce',
  'Bonus action': 'Bonusová akce',
  'Reaction': 'Reakce',
  'Cast Shield': 'Seslat Štít',
  'Decline reaction': 'Odmítnout reakci',
  'Reaction — choose Shield or decline.': 'Reakce — zvol Shield nebo odmítni.',
  'Reaction — Uncanny Dodge or decline.': 'Reakce — Neuvěřitelný úhyb nebo odmítni.',
  'Reaction — resolve before continuing.': 'Reakce — nejdřív ji vyřeš, pak pokračuj.',
  'Reaction: +5 AC until your next turn; spends a level 1+ slot and your reaction.':
    'Reakce: +5 k AC do začátku tvého příštího tahu; spotřebuje slot 1+ a reakci.',
  'Let the attack resolve without casting Shield.': 'Nech útok proběhnout bez kouzla Shield.',
  'Uncanny Dodge': 'Neuvěřitelný úhyb',
  'Reaction: halve the damage from this attack.': 'Reakce: sniž poškození z tohoto útoku na polovinu.',
  'Take the full hit without Uncanny Dodge.': 'Přijmi plný zásah bez Neuvěřitelného úhybu.',
  spent: 'spotřebováno',
  tamed: 'zneškodněná',
  bound: 'spoutaná',
  silenced: 'umlčená',
  mapped: 'zmapovaná',
  'You already used your action this turn.': 'V tomto kole jsi už použil hlavní akci.',
  'You already used your bonus action this turn.': 'V tomto kole jsi už použil bonusovou akci.',
  'You already used your reaction this round.': 'V tomto kole jsi už použil reakci.',
  'Disengage': 'Odpojit se',
  'Disengage (Cunning)': 'Odpojit se (Lestný tah)',
  'Action: move without provoking opportunity attacks this turn.':
    'Akce: pohyb do konce tahu nevyvolá útoky příležitosti.',
  'Bonus action: move without provoking opportunity attacks this turn.':
    'Bonusová akce: pohyb do konce tahu nevyvolá útoky příležitosti.',
  'Opportunity attack': 'Útok příležitosti',
  'Foe reaction spent': 'Protivník už reagoval',
  'No reactions': 'Bez reakce',
  'Combat hint: foe already used its reaction this round — retreat without an opportunity attack.':
    'Protivník už v tomto kole použil reakci — můžeš ustoupit bez útoku příležitosti.',
  'Combat hint: foe cannot take reactions until your next turn — step back is safe.':
    'Protivník do začátku tvého příštího tahu nemůže reagovat — ustoupení je bezpečné.',
  'Leaving melee reach may provoke an opportunity attack.':
    'Odstoupení z dosahu na blízko může vyvolat útok příležitosti.',
  'Healing Word uses your bonus action in combat.': 'Healing Word v boji spotřebuje bonusovou akci.',
  'Stealth (bonus action) to gain advantage for Sneak Attack.':
    'Plížení (bonusová akce) pro výhodu ke Kradmému útoku.',
  'End turn': 'Konec tahu',
  'Pass to the enemy when you are done acting.': 'Předej tah nepříteli, až skončíš.',
  Cast: 'Seslat',
  'the enemy': 'nepřítele',
  'Chronicle of your adventure — newest entries at the bottom.': 'Kronika dobrodružství — nejnovější záznamy dole.',
  'No entries match this filter yet.': 'Žádné záznamy v tomto filtru.',
  'Main quest and progress': 'Hlavní úkol a postup',
  'Open spell rules reference': 'Otevřít pravidla kouzel',
  'This class does not cast spells. Fighters and Rogues use weapons and skills instead.':
    'Tato třída nečaruje. Bojovníci a zloději bojují zbraněmi a dovednostmi.',
  'Your hero has no prepared spells yet. Level up or learn spells as your adventure unlocks them.':
    'Hrdina zatím nemá naučená kouzla. Získáš je postupem — při level-upu nebo v dobrodružství.',
  'Your hero has no prepared spells yet. Level up or learn spells through play when the engine grants them.':
    'Tvůj hrdina zatím nemá připravená kouzla. Zvyš úroveň nebo se během hry nauč kouzla, až je engine zpřístupní.',
  'Join me in Doupě Draka — a solo fantasy adventure in Telegram. Tap the link to start your own hero.':
    'Přidej se ke mně v Doupě Draka — solo fantasy v Telegramu. Odkaz otevře tvou vlastní hru.',
  'Opening Telegram share…': 'Otevírám sdílení v Telegramu…',
  'Copy this link manually:': 'Zkopíruj tento odkaz ručně:',
  'Quick generate': 'Rychle generovat',
  'Random build — adjust on the identity step before you play.': 'Náhodná sestava — uprav ji v kroku identita před hrou.',
  'SRD 5.1 abilities, skills, gear and spells where modeled.': 'Vlastnosti, dovednosti, výbava a kouzla dle SRD 5.1 tam, kde je engine modeluje.',
  'Random race and class — tweak the name, then play.': 'Náhodná rasa a třída — uprav jméno a hrej.',
  'Step-by-step wizard': 'Průvodce krok za krokem',
  'Abilities': 'Vlastnosti',
  'STEP 4 · YOUR ORIGIN': 'KROK 4 · TVŮJ PŮVOD',
  'Choose a background': 'Vyber původ',
  'STEP 5 · ABILITIES': 'KROK 5 · VLASTNOSTI',
  'Assign the standard array': 'Rozděl standardní pole hodnot',
  'Remaining': 'Zbývá',
  'STEP 6 · SKILLS': 'KROK 6 · DOVEDNOSTI',
  'Class skill proficiencies': 'Dovednosti povolání',
  'Background grants': 'Původ přidává',
  'STEP 7 · GEAR': 'KROK 7 · VÝBAVA',
  'Starting equipment': 'Počáteční výbava',
  'STEP 8 · SPELLS': 'KROK 8 · KOUZLA',
  'Cantrips and level-1 magic': 'Triky a kouzla 1. úrovně',
  'Only spells with modeled combat effects are fully playable.': 'Plně hratelná v boji jsou jen kouzla s modelem v enginu.',
  'Combat-modeled spells are ready for fights. Scene utility spells work in specific authored locations; catalogue-only spells are reference until support is added.':
    'Kouzla s bojovým modelem jsou připravená do střetů. Scénické utility fungují na konkrétních místech příběhu; katalogová kouzla jsou jen reference, dokud nepřibude podpora.',
  'Scene utility': 'Scénická utilita',
  'Scene utilities': 'Scénické utility',
  'Scene utility — uses a level {level} spell slot': 'Scénická utilita — spotřebuje slot úrovně {level}',
  'Scene utility — resolves in supported adventure locations.': 'Scénická utilita — vyřeší se na podporovaných místech dobrodružství.',
  'Level 1': 'Úroveň 1',
  'STEP 9 · IDENTITY': 'KROK 9 · IDENTITA',
  'Name and campaign tone': 'Jméno a nálada kampaně',
  'Hero motivation': 'Motivace hrdiny',
  'Choose a motivation or write your own. It stays on your hero sheet as part of the story.': 'Vyber motivaci, nebo napiš vlastní. Zůstane na kartě hrdiny jako součást příběhu.',
  'Protect someone who cannot protect themselves': 'Chránit někoho, kdo se sám neubrání',
  'Uncover the secret of my past': 'Odhalit tajemství své minulosti',
  'Find a missing loved one': 'Najít ztraceného blízkého člověka',
  'Win fame through great deeds': 'Získat slávu velkými činy',
  'Take revenge on the one who wronged me': 'Pomstít se tomu, kdo mi ublížil',
  'Get rich': 'Bohatství',
  'Story identity': 'Příběhová identita',
  'Alignment (narrative)': 'Přesvědčení (jen příběh)',
  'Ideal': 'Ideál',
  'Bond': 'Pouto',
  'Flaw': 'Slabina',
  'Backstory': 'Minulost',
  'STEP 10 · REVIEW': 'KROK 10 · SHRNUTÍ',
  'Background features are narrative-only until modeled in the engine.': 'Vlastnosti původu jsou zatím jen příběh — engine je zatím nevyhodnocuje.',
  'Background features unlock at specific chapter locations in play.': 'Vlastnosti původu se odemknou na konkrétních místech v kapitole.',
  'Background feature': 'Vlastnost původu',
  'Used this chapter': 'Použito v této kapitole',
  'Available here': 'Dostupné zde',
  'Travel to use': 'Cestuj na místo použití',
  'Usable at': 'Použitelné v',
  'Seek temple shelter': 'Požádat o útočiště chrámu',
  'Use criminal contact': 'Využít kontakt podsvětí',
  'Call on rustic hospitality': 'Spolehnout na lidovou pohostinnost',
  'Use researcher training': 'Použít výzkumníkův trénink',
  'Invoke military rank': 'Uplatnit vojenskou hodnost',
  'Share hermit discovery': 'Sdílet poustevnické zjevení',
  'Temple shelter at the Shrine reveals the thief\'s route.': 'Chrám na svatyni odhalí trasu zloděje.',
  'A contact at the Goblin Market confirms stolen goods and bells.': 'Kontakt na Gobliním trhu potvrdí kradené zboží a zvony.',
  'Common folk aid you in the Sunken Corridor.': 'Obyčejní lidé ti pomohou v Potopené chodbě.',
  'Scholarly training reveals lore in the Vault of Echoes.':
    'Vědecký výcvik odhalí znalosti v Komnatě ozvěn.',
  'Bandits recognize rank at the Bandit Camp.': 'Bandité uznají hodnost v banditském táboře.',
  'A personal revelation lights the Underground River.': 'Osobní zjevení osvětlí Podzemní řeku.',
  'Folk Hero': 'Lidový hrdina',
  'Soldier': 'Voják',
  'Sage': 'Mudrc',
  'Criminal': 'Zločinec',
  'Acolyte': 'Akolita',
  'Hermit': 'Poustevník',
  'Shelter of the Faithful': 'Útočiště věřících',
  'Criminal Contact': 'Kontakt podsvětí',
  'Rustic Hospitality': 'Venkovská pohostinnost',
  'Researcher': 'Výzkumník',
  'Military Rank': 'Vojenská hodnost',
  'Discovery': 'Objev',
  'Skill proficiencies': 'Ovládané dovednosti',
  'Combat basics': 'Základy boje',
  'Proficiency bonus': 'Bonus zdatnosti',
  'Speed': 'Rychlost',
  'ft.': 'stop',
  'Saving throw proficiencies': 'Zdatnost v záchranných hodech',
  'Initiative in combat uses your Dexterity modifier on the roll.': 'Iniciativa v boji používá tvůj modifikátor Obratnosti.',
  Adventurer: 'Dobrodruh',
  'New adventurer': 'Nový dobrodruh',
  Play: 'Hra',
  Hero: 'Hrdina',
  More: 'Více',
  MENU: 'MENU',
  'Story and action history': 'Příběh a historie',
  'Language, narrator and game': 'Jazyk, vypravěč a hra',
  'Rules & spells': 'Pravidla a kouzla',
  'SRD reference and encounter tools': 'SRD reference a nástroje střetu',
  'Campaign mood': 'Nálada kampaně',
  'Difficulty, tone and humor': 'Obtížnost, tón a humor',
  'Quick actions': 'Rychle akce',
  'What do you want to do?': 'Co chceš udělat?',
  Choice: 'Volba',
  'MAKE YOUR CHOICE': 'VYBER SI',
  Step: 'Krok',
  'Create character': 'Vytvořit postavu',
  Explore: 'Prozkoumat',
  'Search the area for tracks or loot': 'Hledej stopy nebo kořist',
  Talk: 'Mluvit',
  'Speak or persuade': 'Promluv nebo presvedc',
  Travel: 'Cestovat',
  'Pick the next location on the map': 'Vyber další místo na mapě',
  'Custom action': 'Vlastní akce',
  'Describe your own intent in words': 'Napiš vlastní záměr',
  Attack: 'Útok',
  'Attack ×2': 'Útok ×2',
  'Strike the enemy': 'Uder na nepřítele',
  Defend: 'Obrana',
  'Brace against the next hit': 'Chran se pred dalším hitrim',
  Flee: 'Útěk',
  'Try to break away': 'Pokusit se uniknout',
  'Cast spell': 'Seslat',
  'Use item': 'Předmět',
  'Pick a modeled spell or class feature.': 'Vyber modelované kouzlo nebo schopnost povolání.',
  'No modeled combat spells — class features may still be available.':
    'Žádná modelovaná bojová kouzla — schopnosti povolání mohou být dostupné.',
  'No spell slots remaining.': 'Došly ti sloty kouzel.',
  'No spells you can cast right now — try End turn or a bonus action.':
    'Teď nemůžeš seslat žádné kouzlo — zkus Ukončit tah nebo bonusovou akci.',
  'This spell takes too long to cast during combat.': 'Toto kouzlo se v boji sesílá příliš dlouho.',
  'No modeled combat spells right now — try Attack or a class feature when available.':
    'Teď nemáš modelovaná bojová kouzla — zkus Útok nebo schopnost povolání.',
  'No usable items in combat right now.': 'Teď nemáš v boji použitelné předměty.',
  'No class abilities ready this turn.': 'Tento tah nemáš připravené třídní schopnosti.',
  'Spine phase: Bell and vault': 'Fáze kampaně: zvon a krypta',
  'Spine phase: Return to Caldus': 'Fáze kampaně: návrat za Caldousem',
  'Spine phase: Green Hand war': 'Fáze kampaně: válka Zelené ruky',
  'Spine phase: Echo Ward': 'Fáze kampaně: Ozvěnová stráž',
  'Spine phase: Pilgrim epilogue': 'Fáze kampaně: pouťní epilog',
  'Spine phase: River ledger closed': 'Fáze kampaně: říční účetní kniha uzavřena',
  'Campaign phase: Bell and vault': 'Fáze kampaně: zvon a krypta',
  'Campaign phase: Whispering Cellar': 'Fáze kampaně: Šeptající sklep',
  'Campaign phase: Toward the shrine': 'Fáze kampaně: cesta ke svatyni',
  'Campaign phase: The stolen bell': 'Fáze kampaně: ukradený zvon',
  'Toward the shrine': 'Ke svatyni',
  'The stolen bell': 'Ukradený zvon',
  'Campaign phase: Return to Caldus': 'Fáze kampaně: návrat za Caldousem',
  'Campaign phase: Green Hand war': 'Fáze kampaně: válka Zelené ruky',
  'Campaign phase: Echo Ward': 'Fáze kampaně: Ozvěnová stráž',
  'Campaign phase: Pilgrim epilogue': 'Fáze kampaně: poutní epilog',
  'Campaign phase: River ledger closed': 'Fáze kampaně: říční účetní kniha uzavřena',
  'Ask Caldus about the Green Hand tolls': 'Zeptej se Calduse na mýtné Zelené ruky',
  'Face the Echo Ward': 'Čel Ozvěnové stráži',
  'Ask Caldus about the Echo Ward': 'Zeptej se Calduse na Ozvěnovou stráž',
  'Ask Caldus about the last Green Hand crate': 'Zeptej se Calduse na poslední bednu Zelené ruky',
  'Green Hand brass war closed': 'Válka o mosaz Zelené ruky skončila',
  'Close the Green Hand war with Caldus': 'Uzavři válku Zelené ruky s Caldusem',
  'Take the Green Hand toll quest': 'Přijmi úkol na mýtné Zelené ruky',
  'Find the Green Hand courier': 'Najdi kurýra Zelené ruky',
  'Read the Soft Ledger Cut': 'Pročti Výřez měkké účetní knihy',
  'Bring brass proof to Caldus': 'Přines Caldusovi mosazný důkaz',
  'Show Caldus the brass manifests': 'Ukázat Caldusovi mosazné manifesty',
  'Ask about remaining Green Hand brass': 'Zeptej se na zbývající mosaz Zelené ruky',
  'Ask Caldus about the market brass rumor': 'Zeptej se Calduse na tržní mosazné klepy',
  'Ask about Bandit Camp Green Hand heat': 'Zeptej se na napětí Zelené ruky v Táboře banditů',
  'Ask about river Green Hand brass': 'Zeptej se na říční mosaz Zelené ruky',
  'Bring crate seals to Caldus': 'Přines Caldusovi pečetě z beden',
  'Bring river seals to Caldus': 'Přines Caldusovi říční pečetě',
  'Carry the pilgrim hush-sign': 'Nes poutnický znak ticha',
  'Give the pilgrim hush-sign at the ledger': 'Předat poutnický znak ticha u účetní knihy',
  'Present the Echo warning charm to Caldus': 'Předložit Caldusovi varovný amulet ozvěny',
  'Claim your level training': 'Vyzvedni si výcvik nové úrovně',
  "Collect the Soft Ledger hush at Nib's stall": 'Vyzvedni ticho měkké účetní knihy u Nibova stánku',
  'Choose spells for your spellbook': 'Vyber kouzla do své kouzelné knihy',
  'Choose two more Expertise skills': 'Vyber dvě další odbornosti',
  'Prepare for the Bell Warden': 'Připrav se na Strážce zvonu',
  'Silence the false tolls': 'Utiš falešné mýtné',
  "End Vex's brass racket": 'Ukonči Vexův mosazný kšeft',
  'Find the Broken Moon Wharf': 'Najdi Molo zlomeného měsíce',
  'Close the last Green Hand crate': 'Uzavři poslední bednu Zelené ruky',
  'Face the Bandit Camp fallout': 'Vyřeš dohru v Táboře banditů',
  'Settle the Bandit Camp brass heat': 'Uklidni mosazné napětí v Táboře banditů',
  'Find river brass scavengers': 'Najdi říční sběrače mosazi',
  'Clear the river brass silt': 'Vyčisti říční mosazný nános',
  'End the Green Hand campaign': 'Ukonči tažení Zelené ruky',
  'Walk the pilgrim river epilogue': 'Projdi pouťní říční epilog',
  'In the Sunken Corridor, ask Mara about the deeper pulse — she names the silt-heart where Green Hand brass still washes.':
    'V Potopené chodbě se zeptej Mary na hlubší tep — pojmenuje bahenní srdce tam, kde se pořád smývá mosaz Zelené ruky.',
  'Answer the silt-heart pulse': 'Odpověz na tep bahenního srdce',
  'The silt-heart foams for steel — listen, or attack what rises from the echo-touched mud.':
    'Bahenní srdce pění ocelí — poslouchej, nebo zaútoč na to, co stoupá z bahna zasaženého ozvěnou.',
  'Listen at the ferry stones — bound warning memory or your Echo charm may calm the pulse.':
    'Poslouchej u kamenů přívozu — svázaná varovná vzpomínka nebo amulet ozvěny mohou tep uklidnit.',
  'Listen at the ferry stones — Stealth and muted brass dust can hush the pulse without steel.':
    'Poslouchej u kamenů přívozu — Nenápadnost a ztlumený mosazný prach mohou tep utišit bez oceli.',
  'Listen at the ferry stones — study how your Echo rite changed the black water.':
    'Poslouchej u kamenů přívozu — prostuduj, jak tvůj obřad ozvěny změnil černou vodu.',
  'You caught the rhythm under the ferry stones — answer the echo-touched remnant with memory, your Echo charm, or steel.':
    'Zachytil jsi rytmus pod kameny přívozu — odpověz zbytku zasaženému ozvěnou vzpomínkou, amuletem ozvěny, nebo ocelí.',
  'You caught the rhythm under the ferry stones — answer the echo-touched remnant with a quiet crossing or muted brass dust.':
    'Zachytil jsi rytmus pod kameny přívozu — odpověz zbytku zasaženému ozvěnou tichým přechodem, nebo ztlumeným mosazným prachem.',
  'You caught the rhythm under the ferry stones — listen again to name what the crypt steel changed, or strike what rises from the mud.':
    'Zachytil jsi rytmus pod kameny přívozu — znovu poslouchej, abys pojmenoval, co změnila kryptová ocel, nebo udeř na to, co stoupá z bahna.',
  'You caught the rhythm under the ferry stones — listen again and study how your Echo rite changed the black water.':
    'Zachytil jsi rytmus pod kameny přívozu — znovu poslouchej a prostuduj, jak tvůj obřad ozvěny změnil černou vodu.',
  'The pulse doubled when your first listen slipped — answer with bound memory at the ferry stones, or steel before the remnant climbs.':
    'Tep se zdvojnásobil, když ti první naslouchání ujelo — odpověz svázanou vzpomínkou u kamenů přívozu, nebo ocelí, než zbytek vyleze.',
  'The pulse doubled when your first listen slipped — try the quiet crossing again, or spend muted brass dust before the remnant climbs.':
    'Tep se zdvojnásobil, když ti první naslouchání ujelo — zkus znovu tichý přechod, nebo utrať ztlumený mosazný prach, než zbytek vyleze.',
  'The pulse doubled when your first listen slipped — listen again to name what the crypt steel changed, or strike before the remnant climbs.':
    'Tep se zdvojnásobil, když ti první naslouchání ujelo — znovu poslouchej, abys pojmenoval, co změnila kryptová ocel, nebo udeř, než zbytek vyleze.',
  'The pulse doubled when your first listen slipped — listen again, or strike before the remnant climbs.':
    'Tep se zdvojnásobil, když ti první naslouchání ujelo — znovu poslouchej, nebo udeř, než zbytek vyleze.',
  'Silt-heart pulse': 'Tep bahenního srdce',
  'River silt still turns': 'Říční bahno se pořád hýbe',
  'The Echo Ward is answered — in the Sunken Corridor, ask Mara about the deeper pulse where Green Hand brass still washes.':
    'Ozvěnová stráž je zodpovězena — v Potopené chodbě se zeptej Mary na hlubší tep tam, kde se pořád smývá mosaz Zelené ruky.',
  'Silt-heart scavengers': 'Sběrači bahenního srdce',
  'Mara named the pulse under the ferry stones — at the Underground River bargain once, pay scavengers off, recover seals for Caldus, or fight.':
    'Mara pojmenovala tep pod kameny přívozu — u Podzemní řeky jednou smlouvej, vyplať sběrače, získej pečetě pro Calduse, nebo bojuj.',
  ' Scavengers smell the steel that ended your Echo Ward.':
    ' Sběrači cítí ocel, která ukončila tvou Ozvěnovou stráž.',
  'Silt-heart answered': 'Bahenní srdce zodpovězeno',
  'Steel ended the echo-touched remnant — the river foamed once, then still; market gossip still tastes of wet brass.':
    'Ocel ukončila zbytek zasažený ozvěnou — řeka jednou zpěnila a pak ztichla; tržní klepy pořád chutnají mokrou mosazí.',
  'The Underground River matched your Echo rite — the named pulse under the ferry stones is still.':
    'Podzemní řeka odpověděla na tvůj obřad ozvěny — pojmenovaný tep pod kameny přívozu utichl.',
  'Bound warning memory sealed the silt-heart — Caldus hears pilgrim bell hum at the ferry stones again.':
    'Svázaná varovná vzpomínka uzavřela bahenní srdce — Caldus u kamenů přívozu znovu slyší poutnický zvon.',
  'Crypt silence bought the crossing — the silt-heart matched your muted ward without waking kobold claws.':
    'Kryptové ticho koupilo přechod — bahenní srdce sladilo tvou ztlumenou stráž, aniž by probudilo koboldí drápy.',
  "The silt-heart went quiet under your muted steps — Nib's Soft Ledger cut cooled, and his stall should shave a little heat off honest potions.":
    'Bahenní srdce ztichlo pod tvými ztlumenými kroky — Nibův výřez měkké účetní knihy vychladl a jeho stánek by měl z poctivých lektvarů sebrat trochu napětí.',
  ' Bound crypt memory should soften words at the scavenger crate.':
    ' Svázaná kryptová vzpomínka by měla změkčit slova u bedny sběračů.',
  ' Crypt silence makes talk harder — coin, seals, or steel may still move them.':
    ' Kryptové ticho ztěžuje řeč — mince, pečeti, nebo ocel je pořád mohou pohnout.',
  'The crate is gone but the silt-heart churns — listen once to name the pulse, then bound warning memory or your Echo charm may calm it.':
    'Bedna je pryč, ale bahenní srdce se zmítá — jednou poslouchej a pojmenuj tep; pak ho může uklidnit svázaná varovná vzpomínka nebo amulet ozvěny.',
  'The crate is gone but the silt-heart churns — listen to name the rhythm; then Stealth and muted brass dust can hush it without steel.':
    'Bedna je pryč, ale bahenní srdce se zmítá — poslouchej a pojmenuj rytmus; pak ho Nenápadnost a ztlumený mosazný prach mohou utišit bez oceli.',
  'The crate is gone but brass foam gathers — listen to name the surge, or attack the echo-touched remnant rising from the mud.':
    'Bedna je pryč, ale sbírá se mosazná pěna — poslouchej a pojmenuj příval, nebo zaútoč na zbytek zasažený ozvěnou, který stoupá z bahna.',
  'The crate is gone but the named pulse still turns — listen at the Underground River and study how your Echo rite changed the water.':
    'Bedna je pryč, ale pojmenovaný tep se pořád točí — poslouchej u Podzemní řeky a prostuduj, jak tvůj obřad ozvěny změnil vodu.',
  'You caught the rhythm under the ferry stones — answer the echo-touched remnant with memory, a hushed step, or steel.':
    'Zachytil jsi rytmus pod kameny přívozu — odpověz zbytku zasaženému ozvěnou vzpomínkou, tichým krokem, nebo ocelí.',
  'The silt-heart doubled when your first listen slipped — at the ferry stones answer with bound memory, muted brass, or steel before the remnant climbs.':
    'Bahenní srdce se zdvojnásobilo, když ti první naslouchání ujelo — u kamenů přívozu odpověz svázanou vzpomínkou, ztlumenou mosazí, nebo ocelí, než zbytek vyleze.',
  'The silt-heart doubled when your first listen slipped — try the quiet crossing again, or spend muted brass dust before the remnant climbs.':
    'Bahenní srdce se zdvojnásobilo, když ti první naslouchání ujelo — zkus znovu tichý přechod, nebo utrať ztlumený mosazný prach, než zbytek vyleze.',
  'The silt-heart doubled when your first listen slipped — listen again to name what the crypt steel changed, or strike before the remnant climbs.':
    'Bahenní srdce se zdvojnásobilo, když ti první naslouchání ujelo — znovu poslouchej, abys pojmenoval, co změnila kryptová ocel, nebo udeř, než zbytek vyleze.',
  'The silt-heart doubled when your first listen slipped — listen again, or strike before the remnant climbs.':
    'Bahenní srdce se zdvojnásobilo, když ti první naslouchání ujelo — znovu poslouchej, nebo udeř, než zbytek vyleze.',
  'Tell Caldus the silt-heart stilled': 'Řekni Caldusovi, že bahenní srdce utichlo',
  'Tell Caldus the silt-heart stilled via Sunken Corridor':
    'Řekni Caldusovi, že bahenní srdce utichlo — přes Potopenou chodbu',
  'Return to the Shrine of the Forgotten — Caldus closes the river ledger and names how your Echo rite still echoes in the mud.':
    'Vrať se do Svatyně zapomenutých — Caldus uzavře říční účetní knihu a pojmenuje, jak tvůj obřad ozvěny pořád doznívá v bahně.',
  'Walk the pilgrim watch': 'Projdi poutnickou hlídku',
  'Pilgrim watch': 'Poutnická hlídka',
  'In the Sunken Corridor, walk Caldus\'s pilgrim watch — Survival reads wet chalk and runner gossip before the fence rumor hardens at the Goblin Market.':
    'V Potopené chodbě projdi Caldusovu poutnickou hlídku — Přežití čte mokrou křídu a klepy běžců, než se tržní fáma u Gobliního trhu zatvrdí.',
  'Survival reads wet chalk and runner gossip — story XP and scrap gold; bind-path heroes may still ask Mara about the pier.':
    'Přežití čte mokrou křídu a klepy běžců — získáš příběhové ZK a pár zlatých; hrdinové, kteří svázali ozvěnu, se stále mohou Mary zeptat na molo.',
  'Mara names the low chalk ferry approach — softer Athletics on the river chain.':
    'Mara pojmenuje nízkou křídovou cestu k přívozu — Atletika u říčního řetězu bude snazší.',
  'Class skill (Religion / Insight / Persuasion / Arcana) names pilgrim fear — success sets campaign recall and eases post-coda river scout DC by 1.':
    'Dovednost povolání (Náboženství / Vhled / Přesvědčování / Arkána) pojmenuje poutnický strach — úspěch uloží vzpomínku kampaně a sníží ST průzkumu řeky po kodě o 1.',
  'Marks the tunnel mouth on your river scout.':
    'Označí ústí tunelu pro průzkum řeky.',
  'Meet the brass scavengers in the silt crate.':
    'U bahnité bedny se setkáš se sběrači mosazi.',
  'The wet trail leads to the shrine doors.':
    'Mokrá stopa vede ke dveřím svatyně.',
  "Follow Mara's warning downstream to the broken ferry.":
    'Sleduj Mařino varování po proudu k rozbitému přívozu.',
  'Cross to the Forgotten Crypt from the river tunnel.':
    'Z říčního tunelu přejdeš do Zapomenuté krypty.',
  'Mara names the silt-heart under the ferry stones and points toward the Underground River.':
    'Mara pojmenuje bahenní srdce pod kameny přívozu a ukáže k Podzemní řece.',
  'DEX save DC 13; failure deals 1d4 and rattles you once.':
    'Záchranný hod na Obratnost, ST 13; neúspěch způsobí 1k4 zranění a jednou tě otřese.',
  "Caldus closed the river ledger — walk a quiet watch in the Sunken Corridor before Nib's fence rumor hardens at market.":
    'Caldus uzavřel říční účetní knihu — projdi tichou hlídku v Potopené chodbě, než se Nibova plotová fáma na trhu zatvrdí.',
  'Hear the market fence line': 'Vyslechni tržní plotovou linii',
  'The Green Hand river is closed — at the Goblin Market, talk to Nib about what pilgrims and runners whisper now that shrine brass stopped moving through the silt.':
    'Řeka Zelené ruky je uzavřená — na Gobliním trhu promluv s Nibem o tom, co šeptají poutníci a běžci teď, když chrámová mosaz přestala putovat bahnem.',
  'River ledger closed': 'Říční účetní kniha uzavřena',
  "Shrine brass stopped moving through the silt — hear what Nib's fence whispers now that smugglers lost the river.":
    'Chrámová mosaz přestala putovat bahnem — vyslechni, co šeptá Nibův plot teď, když pašeráci přišli o řeku.',
  'Recover Nib\'s wet brass chalk': 'Získej Nibovu mokrou mosaznou křídu',
  'Fence-board rumor': 'Fáma z prkna plotu',
  "Nib named the loose board behind his stall — search it for wet brass chalk before pilgrim gossip hardens into fence tax.":
    'Nib jmenoval uvolněné prkno za stánkem — prohledej ho kvůli mokré mosazné křídě, než se poutnické klepy zatvrdí v plotovou daň.',
  'Wet brass chalk': 'Mokrá mosazná křída',
  'You hold proof that Nib still sold post-war rumors — bring the wet brass chalk scrap to Caldus at the shrine before runners copy it.':
    'Máš důkaz, že Nib po válce pořád prodával fámy — dones útržek mokré mosazné křídy Caldusovi do svatyně, než ho běžci opíšou.',
  'At the Goblin Market, search the loose fence board behind Nib\'s stall — runners still copy rumors that shrine brass died in the silt. Landing method changes the DC; a real courier mark eases the board.':
    'Na Gobliním trhu prohledej uvolněné prkno za Nibovým stánkem — běžci pořád opisují fámy, že chrámová mosaz zemřela v bahně. Způsob přistání mění ST; skutečný kurýrský znak prkno uvolní.',
  'At the Goblin Market, search the loose fence board behind Nib\'s stall — runners still copy rumors that shrine brass died in the silt. Landing method changes the DC; a real courier mark eases the board. Rust on the chalk still smells of the steel that ended your Echo Ward.':
    'Na Gobliním trhu prohledej uvolněné prkno za Nibovým stánkem — běžci pořád opisují fámy, že chrámová mosaz zemřela v bahně. Způsob přistání mění ST; skutečný kurýrský znak prkno uvolní. Rez na křídě pořád voní ocelí, která ukončila tvou Ozvěnovou stráž.',
  'At the Goblin Market, search the loose fence board behind Nib\'s stall — runners still copy rumors that shrine brass died in the silt. Landing method changes the DC; a real courier mark eases the board. Crypt silence should let you lift the chalk without market steel.':
    'Na Gobliním trhu prohledej uvolněné prkno za Nibovým stánkem — běžci pořád opisují fámy, že chrámová mosaz zemřela v bahně. Způsob přistání mění ST; skutečný kurýrský znak prkno uvolní. Kryptové ticho by ti mělo umožnit zvednout křídu bez tržní oceli.',
  'Return to the Shrine of the Forgotten with the wet brass chalk scrap — Caldus must burn the rumor line before pilgrims pay fence tax again.':
    'Vrať se do Svatyně zapomenutých s útržkem mokré mosazné křídy — Caldus musí spálit řádek fámy, než poutníci znovu zaplatí plotovou daň.',
  'Scout the ferry silt breach': 'Prozkoumej bahenní průlom u přívozu',
  'Persuasion check; success earns 7 gp and quiets the crossing, failure leaves pay, hush, or steel.':
    'Hod na Přesvědčování; úspěch vynese 7 zl a utiší přechod, neúspěch nechá volbu zaplatit, utišit, nebo bojovat.',
  'Costs 14 gp; paying quiets the tunnel and completes the breach.':
    'Stojí 14 zl; zaplacení utiší tunel a uzavře průlom.',
  'Costs 8 gp; paying quiets the tunnel and completes the breach.':
    'Stojí 8 zl; zaplacení utiší tunel a uzavře průlom.',
  'Costs 20 gp; paying quiets the tunnel and completes the breach.':
    'Stojí 20 zl; zaplacení utiší tunel a uzavře průlom.',
  'Starts a real kobold fight; victory clears the breach, while defeat or retreat leaves it active.':
    'Začne skutečný boj s koboldy; vítězství průlom vyčistí, porážka nebo ústup ho nechá aktivní.',
  'Travel to the Underground River — listen or search under the ferry chain for the kobold tunnel the burned chalk exposed.':
    'Dojdi k Podzemní řece — naslouchej nebo hledej pod přívozním řetězem koboldí tunel, který spálená křída odhalila.',
  'Travel to the Underground River — listen or search under the ferry chain for the kobold tunnel the burned chalk exposed. Bound Echo memory — listen for the silt heartbeat (Religion check, softer DC).':
    'Dojdi k Podzemní řece — naslouchej nebo hledej pod přívozním řetězem koboldí tunel, který spálená křída odhalila. Svázaná ozvěnová vzpomínka — naslouchej tepu bahna (hod Náboženství, měkčí ST).',
  'Travel to the Underground River — listen or search under the ferry chain for the kobold tunnel the burned chalk exposed. Crypt silence may let you scout without waking the nest.':
    'Dojdi k Podzemní řece — naslouchej nebo hledej pod přívozním řetězem koboldí tunel, který spálená křída odhalila. Kryptové ticho ti může umožnit průzkum, aniž bys probudil hnízdo.',
  'Reach the ferry crossing via Sunken Corridor': 'Dojdi k přívoznímu přechodu přes Potopenou chodbu',
  'Ask Mara about the ferry claws': 'Zeptej se Mary na přívozní drápy',
  'Bargain with the tunnel kobolds': 'Smlouvej s koboldy v tunelu',
  'Pay off the tunnel kobolds': 'Vyplať koboldy v tunelu',
  'Fight the tunnel kobolds': 'Bojuj s koboldy v tunelu',
  'Hush the silt tunnel': 'Utiš bahenní tunel',
  'Ward the silt tunnel': 'Chraň bahenní tunel',
  'Ask Caldus about the ferry threat': 'Zeptej se Calduse na přívozní hrozbu',
  'Burning the gossip chalk stirred claws under the ferry stones — ask Caldus at the shrine what woke in the silt.':
    'Spálení klepové křídy pohnulo drápy pod kameny přívozu — zeptej se Calduse ve svatyni, co se v bahně probudilo.',
  'Quell the ferry silt breach': 'Utiš bahenní průlom u přívozu',
  'Under the ferry chain, deal with the kobolds: bargain, pay them off, hush the tunnel with stealth, or fight — Mara and pilgrim watch change the odds.':
    'Pod přívozním řetězem vyřeš koboldy: smlouvej, vyplať je, utiš tunel nenápadností, nebo bojuj — Mara a poutnická hlídka mění šance.',
  'Under the ferry chain, deal with the kobolds: bargain, pay them off, or fight — Mara and pilgrim watch change the odds.':
    'Pod přívozním řetězem vyřeš koboldy: smlouvej, vyplať je, nebo bojuj — Mara a poutnická hlídka mění šance.',
  'Under the ferry chain, deal with the kobolds: pay them off, hush the tunnel with stealth, or fight — Mara and pilgrim watch change the odds.':
    'Pod přívozním řetězem vyřeš koboldy: vyplať je, utiš tunel nenápadností, nebo bojuj — Mara a poutnická hlídka mění šance.',
  'Under the ferry chain, deal with the kobolds: ward the mouth with bound echo memory, bargain, pay them off, hush the tunnel with stealth, or fight — Mara and pilgrim watch change the odds.':
    'Pod přívozním řetězem vyřeš koboldy: ochraň ústí svázanou ozvěnovou vzpomínkou, smlouvej, vyplať je, utiš tunel nenápadností, nebo bojuj — Mara a poutnická hlídka mění šance.',
  'Tell Caldus the ferry is quiet': 'Řekni Caldusovi, že přívoz ztichl',
  'Return to the Shrine of the Forgotten — report how you quelled the silt breach so pilgrims stop paying rumor tax for claws that already slept.':
    'Vrať se do Svatyně zapomenutých — ohlas, jak jsi bahenní průlom utišil, aby poutníci přestali platit daň z fám za drápy, které už usnuly.',
  'Tell Caldus the ferry is quiet via Sunken Corridor':
    'Řekni Caldusovi, že přívoz ztichl přes Potopenou chodbu',
  'Stand watch at the quiet ferry': 'Stůj hlídku u tichého přívozu',
  'At the Underground River, guard the crossing once — rogues read claw grease, fighters show steel, clerics bless pilgrims. On Normal, free text lets the narrator braid your class into what you invent.':
    'Na Podzemní řece jednou ohlídej přechod — zloději čtou mastnotu drápů, bojovníci ukážou ocel, kněží požehnají poutníkům. V režimu Normal volný text nechá vypravěče vplést tvou třídu do toho, co vymyslíš.',
  'At the Underground River, guard the crossing once — rogues read claw grease, fighters show steel, clerics bless pilgrims. Use a chip or describe your approach in free text; the engine resolves the class-shaped beat.':
    'Na Podzemní řece jednou ohlídej přechod — zloději čtou mastnotu drápů, bojovníci ukážou ocel, kněží požehnají poutníkům. Použij čip nebo popiš svůj přístup volným textem; engine vyřeší tah podle třídy.',
  'Quiet ferry watch': 'Hlídka u tichého přívozu',
  'Stand one honest watch at the Underground River — your class reads the stones differently. Normal free text lets the narrator braid what you invent.':
    'Stůj jednu poctivou hlídku u Podzemní řeky — tvá třída čte kameny jinak. Volný text v režimu Normal nechá vypravěče vplést to, co vymyslíš.',
  'Stand one honest watch at the Underground River — your class reads the stones differently. Use a chip or describe the approach in free text; the engine resolves the same beat.':
    'Stůj jednu poctivou hlídku u Podzemní řeky — tvá třída čte kameny jinak. Použij čip nebo popiš přístup volným textem; engine vyřeší stejný tah.',
  'Class-shaped guard beat — rogues read claw grease; chips and free text use the same engine resolution.':
    'Tah podle třídy — zloději čtou mastnotu drápů; čipy i volný text používají stejné vyhodnocení enginu.',
  'At the Goblin Market, confront the hawker still selling ferry claw rumors after Caldus sealed gossip — class skills apply; rogues at fifth rank read the grease scrape.':
    'Na Gobliním trhu postav se šiřiteli, který pořád prodává přívozní klepy o drápech, když Caldus klepy zapečetil — platí dovednosti třídy; zloději od páté úrovně čtou mastnou škrábanici.',
  'At the Goblin Market, sting the hawker selling fake claw fright — your ferry-watch grease read counts as real L5 expertise on Stealth or Deception.':
    'Na Gobliním trhu udeř na šiřitele falešného strachu z drápů — tvé čtení mastnoty z přívozní hlídky platí jako skutečná odbornost 5. úrovně na Nenápadnost nebo Klamání.',
  "At the Goblin Market or shrine, use the invent-scheme chip against the brass chalk smugglers — trace runners at Nib's fence or map a hush angle. Normal free text still resolves the same class skill check.":
    'Na Gobliním trhu nebo ve svatyni použij čip vymyslet plán proti pašerákům mosazné křídy — sleduj běžce u Nibova plotu, nebo zmapuj tichý úhel. Volný text v režimu Normal pořád vyřeší stejný hod dovednosti třídy.',
  "At the Goblin Market or shrine, use the invent-scheme chip against the brass chalk smugglers — trace runners at Nib's fence or map a hush angle. Free text resolves the same class skill check as the chip.":
    'Na Gobliním trhu nebo ve svatyni použij čip vymyslet plán proti pašerákům mosazné křídy — sleduj běžce u Nibova plotu, nebo zmapuj tichý úhel. Volný text vyřeší stejný hod dovednosti třídy jako čip.',
  "You mapped the runner cache behind Nib's fence — ask Mara what pilgrims still fear, search the river for brass buyers, or keep inventing schemes on Normal; travel chips stay honest.":
    'Zmapoval jsi skrýš běžců za Nibovým plotem — zeptej se Mary, čeho se poutníci pořád bojí, hledej na řece kupce mosazi, nebo dál vymýšlej plány v režimu Normal; cestovní čipy zůstávají poctivé.',
  "You mapped the runner cache behind Nib's fence — ask Mara what pilgrims still fear, search the river for brass buyers, or keep inventing schemes in free text; travel chips stay honest.":
    'Zmapoval jsi skrýš běžců za Nibovým plotem — zeptej se Mary, čeho se poutníci pořád bojí, hledej na řece kupce mosazi, nebo dál vymýšlej plány volným textem; cestovní čipy zůstávají poctivé.',
  "The brass smuggler arc is done — ask Mara what pilgrims still fear, search the river for leftover brass buyers, or scheme at Nib's fence in free text. Normal resolves skill checks; Lite uses prepared chips only.":
    'Oblouk pašeráků mosazi je hotový — zeptej se Mary, čeho se poutníci pořád bojí, hledej na řece zbylé kupce mosazi, nebo vymýšlej u Nibova plotu volným textem. Normal řeší hody dovedností; Lite používá jen připravené čipy.',
  "The brass smuggler arc is done — ask Mara what pilgrims still fear, search the river for leftover brass buyers, or scheme at Nib's fence in free text. Lite and Normal both resolve free text through the engine.":
    'Oblouk pašeráků mosazi je hotový — zeptej se Mary, čeho se poutníci pořád bojí, hledej na řece zbylé kupce mosazi, nebo vymýšlej u Nibova plotu volným textem. Lite i Normal řeší volný text přes engine.',
  "The brass smuggler arc is done — ask Mara what pilgrims still fear, search the river for leftover brass buyers, or case Nib's fence for leftover runner gossip in free text. Normal resolves skill checks; Lite uses prepared chips only.":
    'Oblouk pašeráků mosazi je hotový — zeptej se Mary, čeho se poutníci pořád bojí, hledej na řece zbylé kupce mosazi, nebo prohledej Nibův plot kvůli zbylým klepům běžců volným textem. Normal řeší hody dovedností; Lite používá jen připravené čipy.',
  "The brass smuggler arc is done — ask Mara what pilgrims still fear, search the river for leftover brass buyers, or case Nib's fence for leftover runner gossip in free text. Lite and Normal both resolve free text through the engine.":
    'Oblouk pašeráků mosazi je hotový — zeptej se Mary, čeho se poutníci pořád bojí, hledej na řece zbylé kupce mosazi, nebo prohledej Nibův plot kvůli zbylým klepům běžců volným textem. Lite i Normal řeší volný text přes engine.',
  "The brass smuggler arc is done — ask Mara what pilgrims still fear, or search the river for leftover brass buyers in free text. Normal resolves skill checks; Lite uses prepared chips only.":
    'Oblouk pašeráků mosazi je hotový — zeptej se Mary, čeho se poutníci pořád bojí, nebo hledej na řece zbylé kupce mosazi volným textem. Normal řeší hody dovedností; Lite používá jen připravené čipy.',
  "The brass smuggler arc is done — ask Mara what pilgrims still fear, or search the river for leftover brass buyers in free text. Lite and Normal both resolve free text through the engine.":
    'Oblouk pašeráků mosazi je hotový — zeptej se Mary, čeho se poutníci pořád bojí, nebo hledej na řece zbylé kupce mosazi volným textem. Lite i Normal řeší volný text přes engine.',
  "The brass smuggler arc is done — ask Mara what pilgrims still fear, or case Nib's fence for leftover runner gossip in free text. Normal resolves skill checks; Lite uses prepared chips only.":
    'Oblouk pašeráků mosazi je hotový — zeptej se Mary, čeho se poutníci pořád bojí, nebo prohledej Nibův plot kvůli zbylým klepům běžců volným textem. Normal řeší hody dovedností; Lite používá jen připravené čipy.',
  "The brass smuggler arc is done — ask Mara what pilgrims still fear, or case Nib's fence for leftover runner gossip in free text. Lite and Normal both resolve free text through the engine.":
    'Oblouk pašeráků mosazi je hotový — zeptej se Mary, čeho se poutníci pořád bojí, nebo prohledej Nibův plot kvůli zbylým klepům běžců volným textem. Lite i Normal řeší volný text přes engine.',
  "The brass smuggler arc is done — search the river for leftover brass buyers, or case Nib's fence for leftover runner gossip in free text. Normal resolves skill checks; Lite uses prepared chips only.":
    'Oblouk pašeráků mosazi je hotový — hledej na řece zbylé kupce mosazi, nebo prohledej Nibův plot kvůli zbylým klepům běžců volným textem. Normal řeší hody dovedností; Lite používá jen připravené čipy.',
  "The brass smuggler arc is done — search the river for leftover brass buyers, or case Nib's fence for leftover runner gossip in free text. Lite and Normal both resolve free text through the engine.":
    'Oblouk pašeráků mosazi je hotový — hledej na řece zbylé kupce mosazi, nebo prohledej Nibův plot kvůli zbylým klepům běžců volným textem. Lite i Normal řeší volný text přes engine.',
  "The brass smuggler arc is done — ask Mara what pilgrims still fear in free text. Normal resolves skill checks; Lite uses prepared chips only.":
    'Oblouk pašeráků mosazi je hotový — zeptej se Mary, čeho se poutníci pořád bojí, volným textem. Normal řeší hody dovedností; Lite používá jen připravené čipy.',
  "The brass smuggler arc is done — ask Mara what pilgrims still fear in free text. Lite and Normal both resolve free text through the engine.":
    'Oblouk pašeráků mosazi je hotový — zeptej se Mary, čeho se poutníci pořád bojí, volným textem. Lite i Normal řeší volný text přes engine.',
  "The brass smuggler arc is done — search the river for leftover brass buyers in free text. Normal resolves skill checks; Lite uses prepared chips only.":
    'Oblouk pašeráků mosazi je hotový — hledej na řece zbylé kupce mosazi volným textem. Normal řeší hody dovedností; Lite používá jen připravené čipy.',
  "The brass smuggler arc is done — search the river for leftover brass buyers in free text. Lite and Normal both resolve free text through the engine.":
    'Oblouk pašeráků mosazi je hotový — hledej na řece zbylé kupce mosazi volným textem. Lite i Normal řeší volný text přes engine.',
  "The brass smuggler arc is done — case Nib's fence for leftover runner gossip in free text. Normal resolves skill checks; Lite uses prepared chips only.":
    'Oblouk pašeráků mosazi je hotový — prohledej Nibův plot kvůli zbylým klepům běžců volným textem. Normal řeší hody dovedností; Lite používá jen připravené čipy.',
  "The brass smuggler arc is done — case Nib's fence for leftover runner gossip in free text. Lite and Normal both resolve free text through the engine.":
    'Oblouk pašeráků mosazi je hotový — prohledej Nibův plot kvůli zbylým klepům běžců volným textem. Lite i Normal řeší volný text přes engine.',
  'Leftover fear is named and the river showed no buyers. Travel chips stay honest; Normal free text still resolves skill checks; Lite stays on prepared chips.':
    'Zbylý strach je pojmenovaný a řeka neukázala žádné kupce. Cestovní čipy zůstávají poctivé; volný text v režimu Normal pořád řeší hody dovedností; Lite zůstává u připravených čipů.',
  'At the Shrine of the Forgotten, ask Caldus about the snapped ferry lantern. Then buy a lantern from Nib, or repair the hook with scrap at the river.':
    'Ve Svatyni zapomenutých se zeptej Calduse na zlomenou přívozní lucernu. Pak kup lucernu od Niba, nebo oprav hák šrotem u řeky.',
  "At the Underground River, hang Nib's ferry lantern on the snapped hook. Survival or Athletics can still repair scrap if the bought lamp is lost.":
    'U Podzemní řeky zavěs Nibovu přívozní lucernu na zlomený hák. Přežití nebo Atletika pořád umí opravit šrot, pokud se koupená lampa ztratí.',
  'Buy a ferry lantern from Nib at the Goblin Market, or repair the snapped hook with scrap at the Underground River. Refusing leaves pilgrims fearing empty chains.':
    'Kup přívozní lucernu od Niba na Gobliním trhu, nebo oprav zlomený hák šrotem u Podzemní řeky. Odmítnutí nechá poutníky bát se prázdných řetězů.',
  'The ferry lantern holds. Travel chips stay honest; Normal free text still resolves skill checks; Lite stays on prepared chips.':
    'Přívozní lucerna drží. Cestovní čipy zůstávají poctivé; volný text v režimu Normal pořád řeší hody dovedností; Lite zůstává u připravených čipů.',
  'The ferry lantern holds. Travel chips stay honest; Lite and Normal both resolve free text through the engine.':
    'Přívozní lucerna drží. Cestovní čipy zůstávají poctivé; Lite i Normal řeší volný text přes engine.',
  'Empty ferry chains still worry pilgrims after you left the lantern unlit. Travel chips stay honest; Normal free text still resolves skill checks; Lite stays on prepared chips.':
    'Prázdné přívozní řetězy pořád trápí poutníky, když jsi lucernu nechal nezapálenou. Cestovní čipy zůstávají poctivé; volný text v režimu Normal pořád řeší hody dovedností; Lite zůstává u připravených čipů.',
  'Empty ferry chains still worry pilgrims after you left the lantern unlit. Travel chips stay honest; Lite and Normal both resolve free text through the engine.':
    'Prázdné přívozní řetězy pořád trápí poutníky, když jsi lucernu nechal nezapálenou. Cestovní čipy zůstávají poctivé; Lite i Normal řeší volný text přes engine.',
  'Ferry breach closed': 'Přívozní průlom uzavřen',
  'The kobold nest sleeps under the chain — tell Caldus at the shrine how you quelled it so pilgrims stop buying claw rumors.':
    'Koboldí hnízdo spí pod řetězem — řekni Caldusovi ve svatyni, jak jsi ho utišil, aby poutníci přestali kupovat klepy o drápech.',
  "The ferry chain hides a kobold nest — bargain, pay, or fight; stealth hush is off the table after crypt steel, and Mara's chalk map softens the read.":
    'Přívozní řetěz skrývá koboldí hnízdo — smlouvej, plať, nebo bojuj; tiché utišení po kryptové oceli nepřipadá v úvahu a Mařina křídová mapa čtení změkčí.',
  "The ferry chain hides a kobold nest — pay, hush with stealth, or fight; crypt silence closed the bargain, and Mara's chalk map softens the read.":
    'Přívozní řetěz skrývá koboldí hnízdo — plať, utiš nenápadností, nebo bojuj; kryptové ticho smlouvání uzavřelo a Mařina křídová mapa čtení změkčí.',
  'Ferry threat stirring': 'Přívozní hrozba se hýbe',
  'Burning the gossip chalk woke claws under the ferry stones — ask Caldus what names itself in the silt.':
    'Spálení klepové křídy probudilo drápy pod kameny přívozu — zeptej se Calduse, co se v bahně pojmenovává.',
  'Silt breach under the ferry': 'Bahenní průlom pod přívozem',
  'Kobolds dug behind the rumor board — scout the tunnel at the Underground River before pilgrims cross blind.':
    'Koboldi kopali za fámovým prknem — prozkoumej tunel u Podzemní řeky, než poutníci přejdou naslepo.',
  'Quell the silt breach': 'Utiš bahenní průlom',
  "The ferry chain hides a kobold nest — bargain, pay, hush with stealth, or fight; Mara's chalk map softens the read.":
    'Přívozní řetěz skrývá koboldí hnízdo — smlouvej, plať, utiš nenápadností, nebo bojuj; Mařina křídová mapa čtení změkčí.',
  'You are already at the playable level cap.':
    'Už jsi na hratelném stropu úrovně.',
  'Listen to the silt-heart pulse': 'Poslouchej tep bahenního srdce',
  'Strike the silt-heart surge': 'Udeř do přívalu bahenního srdce',
  'After the Echo Ward, Caldus names what still stirs under the ferry — still the silt-heart, walk the pilgrim watch, and close the river ledger with him at the shrine.':
    'Po Ozvěnové stráži Caldus pojmenuje, co se ještě hýbe pod přívozem — pořád bahenní srdce. Projdi pouťní hlídku a uzavři s ním říční knihu ve svatyni.',
  'The returned bell hums wrong beneath the Forgotten Crypt. At the Shrine of the Forgotten, use Ask Caldus about the Echo Ward — magic and memory, not Green Hand coin.':
    'Vrácený zvon v Zapomenuté kryptě špatně bzučí. Ve Svatyni zapomenutých použij Zeptej se Calduse na Ozvěnovou stráž — jde o magii a paměť, ne o mince Zelené ruky.',
  'Caldus closed the Green Hand brass war — false tolls end at the river. Stay at the shrine until he names the Echo Ward in the Forgotten Crypt.':
    'Caldus uzavřel mosaznou válku Zelené ruky — falešné mýtné končí u řeky. Zůstaň ve svatyni, dokud nezmíní Ozvěnovou stráž v Kryptě zapomenutých.',
  'Caldus closed the Green Hand brass war and named you a quiet hand — bounty and pilgrim draught are yours. The returned bell still hums wrong; listen for him to name the Echo Ward.':
    'Caldus uzavřel mosaznou válku Zelené ruky a označil tě za klidnou ruku — odměna i poutnický nápoj jsou tvoje. Vrácený zvon stále zní špatně; poslouchej, až pojmenuje Ozvěnovou stráž.',
  'Caldus closed the Green Hand brass war after a steel-heavy road — false tolls are dead. Stay at the shrine until he names the Echo Ward beneath the crypt.':
    'Caldus uzavřel mosaznou válku Zelené ruky po cestě plné oceli — falešná mýta jsou mrtvá. Zůstaň ve svatyni, dokud nepojmenuje Ozvěnovou stráž pod kryptou.',
  'Caldus closed the Green Hand brass war on a mixed ledger — quiet deals and steel both show in shrine standing. Listen for what still hums wrong beneath the crypt.':
    'Caldus uzavřel mosaznou válku Zelené ruky se smíšenou účetní knihou — klidné dohody i ocel se odrážejí v postavení u svatyně. Poslouchej, co pod kryptou stále zní špatně.',
  'Caldus names the Echo Ward — ask him at the shrine, then descend to the Forgotten Crypt.':
    'Caldus pojmenoval Ozvěnovou stráž — zeptej se ho ve svatyni a pak sestup do Zapomenuté krypty.',
  'Caldus closed the Green Hand brass war — the shrine names a different threat in the crypt.':
    'Caldus uzavřel mosaznou válku Zelené ruky — svatyně teď v kryptě ukazuje na jinou hrozbu.',
  'Caldus closed the Green Hand brass war and named you a quiet hand — Nib softens, the shrine bounty is paid, and the pilgrim draught is in your pack.':
    'Caldus uzavřel mosaznou válku Zelené ruky a označil tě za klidnou ruku — Nib změkne, svatynní odměna je vyplacená a poutnický nápoj máš v batohu.',
  'Caldus closed the Green Hand brass war after a steel-heavy road — camp heat and market wariness linger, but the false tolls are dead.':
    'Caldus uzavřel mosaznou válku Zelené ruky po cestě plné oceli — táborové výpalné a nedůvěra trhu trvají, ale falešná mýta jsou mrtvá.',
  'Caldus closed the Green Hand brass war on a mixed ledger — quiet deals and steel both show in shrine standing and the bounty he paid.':
    'Caldus uzavřel mosaznou válku Zelené ruky se smíšenou účetní knihou — klidné dohody i ocel se odrážejí v postavení u svatyně a vyplacené odměně.',
  'Caldus closed the Green Hand brass war — false tolls and shrine-brass smuggling end at the river.':
    'Caldus uzavřel mosaznou válku Zelené ruky — falešná mýta a pašování svatynní mosazi končí u řeky.',
  'Rell folded at the Moonbroken Landing — the false toll went quiet without steel.':
    'Rell na Přístavišti zlomeného měsíce ustoupil — falešné mýto utichlo bez oceli.',
  'You paid Rell\'s Green Hand toll to buy a quiet passage at the Landing.':
    'Zaplatil jsi Rellovo mýto Zelené ruky a koupil si klidný průchod přístavištěm.',
  'You cut Rell\'s toll rope in a fight at the Moonbroken Landing.':
    'Při boji na Přístavišti zlomeného měsíce jsi přeťal Rellovo mýtné lano.',
  'A Green Hand courier named the Soft Ledger Cut at the Goblin Market.':
    'Kurýr Zelené ruky na Gobliním trhu pojmenoval Výřez měkké účetní knihy.',
  'You copied Vex\'s north brass manifests — Caldus can break the yard racket when you report at the shrine.':
    'Opsal jsi Vexovy severní mosazné manifesty — Caldus může při hlášení ve svatyni rozbít kšeft na dvoře.',
  'Vex\'s north brass yard went quiet — the ledger scrap named the Broken Moon Wharf.':
    'Vexův severní mosazný dvůr utichl — útržek účetní knihy pojmenoval Molo zlomeného měsíce.',
  'You lifted broken-moon crate seals at the pier — Caldus needs them before camp heat spikes.':
    'Na přístavišti jsi odhalil pečetě beden zlomeného měsíce — Caldus je potřebuje, než v táboře vzroste napětí.',
  'Sera\'s last Green Hand crate at the pier is settled.':
    'Serina poslední bedna Zelené ruky u přístaviště je vyřešená.',
  'River silt yielded shrine-marked seals — one Caldus report closes the last brass ledger.':
    'Říční nános vydal pečetě se znakem svatyně — jediné hlášení Caldusovi uzavře poslední mosaznou účetní knihu.',
  'The brass road ends at the river — Caldus at the shrine will judge how you walked it.':
    'Mosazná cesta končí u řeky — Caldus ve svatyni posoudí, jak jsi po ní kráčel.',
  'You swore to face the Echo Ward beneath the Forgotten Crypt.':
    'Přísahal jsi, že se postavíš Ozvěnové stráži pod Zapomenutou kryptou.',
  'The Echo Ward no longer hunts the returned bell\'s resonance.':
    'Ozvěnová stráž už nepronásleduje rezonanci vráceného zvonu.',
  'You bound the Echo Ward with mercy — pilgrims may still hear a warning in the brass hum.':
    'Svázal jsi Ozvěnovou stráž milosrdenstvím — poutníci stále mohou v mosazném hučení slyšet varování.',
  'You broke the Echo Ward haunt in steel — muted brass dust was all that warning left in your pack.':
    'Rozbil jsi přízrak Ozvěnové stráže ocelí — v batohu ti po tom varování zůstal jen ztlumený mosazný prach.',
  'You silenced the Echo Ward and erased its warning — muted brass dust is the lasting hush.':
    'Umlčel jsi Ozvěnovou stráž a vymazal její varování — ztlumený mosazný prach je trvalým tichem.',
  'Caldus sealed your Echo warning charm into a pilgrim blessing at the shrine.':
    'Caldus ve svatyni uzavřel tvůj ozvěnový varovný amulet do požehnání pro poutníky.',
  'The Soft Ledger opened a pilgrim side door for Caldus\'s hush-sign — a path, not a price cut.':
    'Výřez měkké účetní knihy otevřel poutnické postranní dveře pro Caldusův znak ticha — cestu, ne slevu.',
  'Mara named the quieter chalk ferry approach when Green Hand brass still whispers at the river.':
    'Mara pojmenovala tišší křídovou cestu k přívozu, když mosaz Zelené ruky stále šeptá u řeky.',
  'Your pilgrim warning chain is complete — shrine blessing, Soft Ledger hush, and Mara\'s ferry chalk still ride the river.':
    'Tvůj poutnický řetězec varování je úplný — požehnání svatyně, ticho Výřezu měkké účetní knihy a Mařina křídová mapa stále putují po řece.',
  'The Soft Ledger hush reached Nib\'s stall — the crossing now has a quieter market price.':
    'Ticho z Výřezu měkké účetní knihy dorazilo k Nibovu stánku — přechod teď má klidnější tržní cenu.',
  'Nib\'s fence line exposed the wet brass chalk still feeding pilgrim rumors.':
    'Nibova plotová linie odhalila mokrou mosaznou křídu, která stále živila poutnické fámy.',
  'You recovered the wet brass chalk as proof before the rumor could harden.':
    'Získal jsi mokrou mosaznou křídu jako důkaz, než mohla fáma zatvrdnout.',
  'Caldus burned the market gossip so pilgrims would stop paying rumor tax.':
    'Caldus spálil tržní fámy, aby poutníci přestali platit fámovou daň.',
  'The burned chalk revealed claws under the ferry stones.':
    'Spálená křída odhalila pod přívozními kameny drápy.',
  'You mapped the kobold tunnel beneath the ferry chain.':
    'Zmapoval jsi koboldí tunel pod přívozním řetězem.',
  'You warded the ferry mouth with bound Echo memory instead of feeding the claws coin or steel.':
    'Ochraňoval jsi ústí přívozu svázanou ozvěnovou vzpomínkou, místo abys drápům krmil mince nebo ocel.',
  'You hushed the ferry tunnel with stealth and left the kobolds no new story to sell.':
    'Utišil jsi přívozní tunel nenápadností a koboldům nezbyl nový příběh k prodeji.',
  'You paid the kobolds to leave the ferry silt alone.':
    'Zaplatil jsi koboldům, aby nechali přívozní bahno na pokoji.',
  'You fought the kobolds beneath the ferry chain and cleared the crossing by force.':
    'Bojoval jsi s koboldy pod přívozním řetězem a vyčistil přechod silou.',
  'The ferry silt breach is quiet and the crossing is safe to report.':
    'Bahenní průlom u přívozu je tichý a přechod je bezpečné nahlásit.',
  'Caldus sealed the ferry breach report in the pilgrim ledger.':
    'Caldus zapečetil hlášení o průlomu u přívozu v poutnické knize.',
  'You stood watch at the quiet ferry and read what the crossing still feared.':
    'Držel jsi hlídku u tichého přívozu a zjistil, čeho se přechod stále bojí.',
  'You exposed the hawker selling false claw rumors at the market.':
    'Odhalil jsi na trhu kramáře, který prodával falešné fámy o drápech.',
  'You invented a new move after the brass smuggler arc closed.':
    'Po uzavření mosazné pašerácké linie jsi vymyslel nový tah.',
  'Mara named what pilgrims still fear at the ferry.':
    'Mara pojmenovala, čeho se poutníci u přívozu stále bojí.',
  'You searched the river and mapped the leftover brass buyers.':
    'Prohledal jsi řeku a zmapoval zbývající kupce mosazi.',
  'You cased Nib\'s fence for the last runner gossip.':
    'Prozkoumal jsi Nibův plot kvůli posledním klepům běžců.',
  'Caldus told you about the snapped ferry lantern and the empty chains.':
    'Caldus ti řekl o prasklé přívozní lucerně a prázdných řetězech.',
  'You hung a lantern on the ferry hook and left pilgrims a visible crossing.':
    'Zavěsil jsi lucernu na přívozní hák a nechal poutníkům viditelný přechod.',
  'You left the ferry lantern unlit, keeping the crossing honest but unsettling.':
    'Nechal jsi přívozní lucernu zhasnutou — přechod zůstal poctivý, ale znepokojivý.',
  'Carry Caldus\'s pilgrim hush-sign to the Soft Ledger — the side door opens paths, not potion discounts.':
    'Dones Caldusův poutnický znak ticha do Výřezu měkké účetní knihy — postranní dveře otevírají cesty, ne slevy na lektvary.',
  'Present the Echo warning charm to Caldus — binding left pilgrims a hum that shrine mercy can still shape.':
    'Předej Caldusovi ozvěnový varovný amulet — spoutání zanechalo poutníkům hučení, které může milosrdenství svatyně ještě usměrnit.',
  'Steel settled the haunt — you already spent muted brass dust on a quiet crossing.':
    'Ocel vyřešila přízrak — ztlumený mosazný prach už jsi utratil za tichý přechod.',
  'Steel ended the crypt haunt — muted brass dust in your pack still buys one Stealth advantage.':
    'Ocel ukončila přízrak v kryptě — ztlumený mosazný prach v batohu ti ještě koupí jednu výhodu při Nenápadnosti.',
  'The crypt went mute and the dust is spent — bandit shadows already met your hushed steps.':
    'Krypta ztichla a prach je pryč — stíny banditů už potkaly tvé neslyšné kroky.',
  'The crypt warning is gone — use muted brass dust before the next Stealth beat that cannot echo.':
    'Varování krypty zmizelo — použij ztlumený mosazný prach před další nenápadnou scénou, která nesmí zaznít.',
  'The Echo Ward is bound — present the warning charm to Caldus at the shrine before the pilgrim road closes.':
    'Ozvěnová stráž je spoutaná — předej varovný amulet Caldusovi ve svatyni, než se poutnická cesta uzavře.',
  'Steel settled the Echo Ward — Caldus mourns the missing warning at the shrine bell.':
    'Ocel vyřešila Ozvěnovou stráž — Caldus u chrámového zvonu oplakává chybějící varování.',
  'Steel ended the Echo Ward — Caldus waits at the shrine while muted brass dust still buys one quiet crossing.':
    'Ocel ukončila Ozvěnovou stráž — Caldus čeká ve svatyni a ztlumený mosazný prach stále kupuje jeden tichý přechod.',
  'The Echo Ward went mute in the crypt — Caldus keeps a hollow quiet at the shrine that steel or binding would have spared.':
    'Ozvěnová stráž v kryptě umlkla — Caldus ve svatyni drží duté ticho, kterému mohla ocel nebo spoutání zabránit.',
  'The crypt ward is settled — talk to Caldus at the Shrine of the Forgotten about how the bell\'s echo changed.':
    'Kryptová stráž je vyřešená — promluv si s Caldusem ve Svatyni zapomenutých o tom, jak se změnila ozvěna zvonu.',
  'The Echo Ward waits in the Forgotten Crypt — study it, disarm the glyph, then choose bind or silence.':
    'Ozvěnová stráž čeká v Zapomenuté kryptě — prostuduj ji, zneškodni glyf a pak zvol spoutání nebo umlčení.',
  'The Echo Ward hums in the niche. Study it — Investigation or Arcana — before you touch the glyph trap.':
    'Ozvěnová stráž v nice bzučí. Prostuduj ji — Pátráním nebo Mystikou — než se dotkneš glyfové pasti.',
  'Study the Echo Ward in the niche — Investigation or Arcana before you touch the glyph trap.':
    'Prostuduj Ozvěnovou stráž ve výklenku — Pátrání nebo Mystika, než se dotkneš glyfové pasti.',
  "You know the ward's shape. Disarm the glyph trap — Dexterity, thieves' tools, or careful magic — or steel may answer instead.":
    'Znáš tvar stráže. Zneškodni glyfovou past — Obratností, zlodějským nářadím nebo opatrnou magií — jinak může odpovědět ocel.',
  "Disarm the glyph trap — Dexterity, thieves' tools, or careful magic. Failure may spawn the brass shadow.":
    'Zneškodni glyfovou past — Obratnost, zlodějské nářadí nebo opatrná magie. Neúspěch může vyvolat mosazný stín.',
  "Disarm the glyph trap — Dexterity, thieves' tools, or careful magic — or steel may answer instead.":
    'Zneškodni glyfovou past — Obratnost, zlodějské nářadí nebo opatrná magie — jinak může odpovědět ocel.',
  'The trap is handled. Bind the echo to keep the warning, silence it to erase the memory — or attack if you will not bargain with the haunt.':
    'Past je vyřešená. Spoutej ozvěnu a zachovej varování, nebo ji umlč a vymaž paměť — případně zaútoč, pokud s přízrakem nechceš smlouvat.',
  'The glyph flared and woke the brass shadow. Finish the fight, then bind the echo to keep the warning or silence it to erase the memory.':
    'Glyf vzplál a probudil mosazný stín. Dokonči boj a pak ozvěnu spoutej, aby varování zůstalo, nebo ji umlč a vymaž paměť.',
  'Zkouška (Dexterity) — tvůj pokus dopadne úspěšně.':
    'Zkouška (Obratnost) — tvůj pokus dopadne úspěšně.',
  'Zkouška (Dexterity) dopadne neúspěšně.':
    'Zkouška (Obratnost) dopadne neúspěšně.',
  'Bind the echo to preserve the warning, silence it to erase the memory — or attack if you will not bargain with the haunt.':
    'Spoutej ozvěnu a zachovej varování, umlč ji a vymaž paměť — nebo zaútoč, pokud s přízrakem nechceš smlouvat.',
  'Caldus needs the Warden’s fall in his own words before he names what still stirs at the Landing.':
    'Caldus potřebuje slyšet o pádu Strážce tvými slovy, než pojmenuje, co se ještě hýbe na přístavišti.',
  'The charge is accepted — Moonbroken Landing waits past the Goblin Market.':
    'Úkol je přijatý — za Gobliním trhem čeká Přístaviště zlomeného měsíce.',
  'Ask Caldus what moves stolen shrine metal now that the cellar is quiet.':
    'Zeptej se Calduse, kdo teď převáží ukradenou svatynní mosaz, když sklep ztichl.',
  'The toll scarred — steel or gold may be the only language Rell hears now.':
    'Mýto zanechalo jizvu — Rell možná teď slyší jen řeč oceli nebo zlata.',
  'The rope is quiet, but brass still moves through courier, ledger, and north yard.':
    'Lano je tiché, ale mosaz stále putuje přes kurýra, účetní knihu a severní dvůr.',
  'The courier’s tip opens the Soft Ledger Cut — the north route is on paper now.':
    'Kurýrův tip otevírá Výřez měkké účetní knihy — severní trasa je teď na papíře.',
  'Vex prices hush from how you silenced Rell — read the ledger before the North Brass Yard.':
    'Vex určuje cenu mlčení podle toho, jak jsi utišil Rella — pročti účetní knihu před Severním mosazným dvorem.',
  'Yard quiet is not war’s end — ledger scrap still names the Broken Moon pier.':
    'Ticho na dvoře není konec války — útržek účetní knihy stále jmenuje Molo zlomeného měsíce.',
  'Soft Ledger scrap points to Sera’s last shrine-brass crate under a broken moon.':
    'Útržek Výřezu měkké účetní knihy ukazuje na Serinu poslední bednu svatynní mosazi pod zlomeným měsícem.',
  'The pier crate is settled — bandit camp heat is the next brass knot.':
    'Bedna na přístavišti je vyřešená — další mosazný uzel je napětí v táboře banditů.',
  'Camp runners want their cut of the Green Hand brass that used to cross their tents.':
    'Táboroví běžci chtějí svůj díl mosazi Zelené ruky, která dřív procházela mezi jejich stany.',
  'The camp heat cooled — river silt still washes stolen shrine metal.':
    'Napětí v táboře opadlo — říční nános stále vyplavuje ukradenou svatynní mosaz.',
  'River silt is cleared — Caldus at the shrine closes the brass war with how you walked it.':
    'Říční nános je vyčištěný — Caldus ve svatyni uzavře mosaznou válku podle toho, jak jsi jí prošel.',
  'Return to Caldus — he settles lasting consequences from the brass road you chose.':
    'Vrať se ke Caldusovi — uzavře trvalé následky mosazné cesty, kterou sis zvolil.',
  'The Green Hand war is closed — Caldus names a different threat beneath the crypt.':
    'Válka Zelené ruky je uzavřená — Caldus pojmenovává jinou hrozbu pod kryptou.',
  'The returned bell hums wrong — accept Caldus’s Echo Ward charge before the crypt claims you.':
    'Vrácený zvon zní špatně — přijmi Caldusův úkol s Ozvěnovou stráží, než si tě krypta vezme.',
  'The haunt is settled — pilgrims and shrine mercy still echo how you bound or silenced it.':
    'Přízrak je vyřešený — poutníci a milosrdenství svatyně stále odrážejí, jak jsi ho spoutal nebo umlčel.',
  'Walk the ferry pilgrim watch and close the river ledger with Caldus at the shrine.':
    'Projdi poutnickou hlídku u přívozu a uzavři s Caldusem ve svatyni říční účetní knihu.',
  'Green Hand brass still washes the Underground River — bargain, pay, or fight the scavengers.':
    'Mosaz Zelené ruky stále protéká Podzemní řekou — smlouvej, zaplať, nebo bojuj se sběrači.',
  'Bandit runners want their cut of the Green Hand brass that used to cross their camp.':
    'Banditští běžci chtějí svůj díl mosazi Zelené ruky, která dřív procházela jejich táborem.',
  'The Broken Moon Wharf holds the last shrine-brass crate — negotiate with Sera or cut the pier fight short.':
    'Molo zlomeného měsíce ukrývá poslední bednu svatynní mosazi — vyjednávej se Serou, nebo rychle ukonči boj na přístavišti.',
  'Soft Ledger scrap names the Broken Moon Wharf — the pier is the next brass knot.':
    'Útržek Výřezu měkké účetní knihy jmenuje Molo zlomeného měsíce — přístaviště je další mosazný uzel.',
  'Fear opened the Moonbroken pier — show the courier mark at Soft Ledger before Green Hand fences forget the threat.':
    'Strach otevřel přístaviště zlomeného měsíce — ukaž kurýrský znak ve Výřezu měkké účetní knihy, než překupníci Zelené ruky zapomenou na hrozbu.',
  'A courier lie opened the pier — prove the mark at Soft Ledger before Vex tests whether the introduction was true.':
    'Kurýrská lež otevřela přístaviště — prokaž znak ve Výřezu měkké účetní knihy, než Vex ověří, zda bylo představení pravdivé.',
  'Echo Ward offer': 'Nabídka Ozvěnové stráže',
  'Pilgrim warning charm': 'Poutnický varovný amulet',
  'Echo Ward bind': 'Spoutání Ozvěnové stráže',
  'Echo Ward bind — shrine': 'Spoutání Ozvěnové stráže — svatyně',
  'Muted brass crossing': 'Tichý přechod s mosazí',
  'Echo Ward steel': 'Ocel proti Ozvěnové stráži',
  'Echo Ward steel — shrine': 'Ocel proti Ozvěnové stráži — svatyně',
  'Echo Ward silence': 'Umlčení Ozvěnové stráže',
  'Echo Ward silence — shrine': 'Umlčení Ozvěnové stráže — svatyně',
  'Echo Ward settled': 'Ozvěnová stráž vyřešena',
  'Brass chalk trail cased': 'Mosazná křídová stopa odhalena',
  'Caldus sealed the Echo warning charm into a pilgrim blessing — carry the hush-sign to the Soft Ledger for a side door, not a potion discount.':
    'Caldus uzavřel ozvěnový varovný amulet do požehnání pro poutníky — dones znak ticha do Výřezu měkké účetní knihy kvůli postranním dveřím, ne kvůli slevě na lektvary.',
  'You bound the Echo Ward with mercy — present the warning charm to Caldus at the shrine before the pilgrim road closes.':
    'Svázal jsi Ozvěnovou stráž milosrdenstvím — předej varovný amulet Caldusovi ve svatyni, než se poutnická cesta uzavře.',
  'You chose binding over silence — pilgrims may still hear a warning in the crypt brass unless you spend the charm at the shrine.':
    'Zvolil jsi spoutání místo umlčení — poutníci stále mohou v mosazi krypty slyšet varování, dokud amulet nepoužiješ ve svatyni.',
  'You broke the haunt in steel and spent the muted brass dust on one quiet crossing — market gossip still remembers the blade nick.':
    'Rozbil jsi přízrak ocelí a utratil ztlumený mosazný prach za jeden tichý přechod — tržní klepy si stále pamatují ránu čepelí.',
  'Steel ended the Echo Ward — the muted brass dust in your pack buys one Stealth advantage before the next watchful door.':
    'Ocel ukončila Ozvěnovou stráž — ztlumený mosazný prach v batohu ti koupí jednu výhodu při Nenápadnosti před další hlídanou branou.',
  'You gouged the haunt out in steel — pilgrims hear scavenger luck at market, not the warning hum bind would have left.':
    'Vyřezal jsi přízrak ocelí — poutníci na trhu slyší o štěstí sběračů, ne varovné hučení, které by zanechalo spoutání.',
  'You erased the crypt warning — muted brass dust carried the hush past bandit shadows when stealth had to stay mute.':
    'Vymazal jsi varování krypty — ztlumený mosazný prach přenesl ticho kolem banditských stínů, když Nenápadnost nesměla zaznít.',
  'The haunt went mute — use muted brass dust from your pack before the next Stealth check that must not echo.':
    'Přízrak umlkl — použij ztlumený mosazný prach z batohu před další zkouškou Nenápadnosti, která nesmí zaznít.',
  'Caldus heard you broke the Echo Ward in steel — return to the shrine altar, then spend muted brass dust before the next Stealth check that cannot echo.':
    'Caldus slyšel, že jsi Ozvěnovou stráž zlomil ocelí — vrať se k oltáři svatyně a pak před další zkouškou Nenápadnosti, která nesmí zaznít, použij ztlumený mosazný prach.',
  'Steel ended the haunt in the crypt — you already spent muted brass dust on a quiet crossing; Caldus feels the missing warning at the shrine bell.':
    'Ocel ukončila přízrak v kryptě — ztlumený mosazný prach jsi už utratil za tichý přechod; Caldus u svatynního zvonu cítí chybějící varování.',
  'Steel gouged the haunt out — Caldus mourns the warning at the altar while Nib smells scavenger luck at market.':
    'Ocel vyrvala přízrak ven — Caldus u oltáře oplakává varování, zatímco Nib na trhu cítí příležitost pro sběrače.',
  'You silenced the haunt — Caldus will not pretend the missing warning costs nothing. Use muted brass dust before stealth must stay mute.':
    'Umlčel jsi přízrak — Caldus nebude předstírat, že chybějící varování nic nestojí. Použij ztlumený mosazný prach, než bude nutné zůstat při plížení zcela potichu.',
  'You bound the haunt with mercy — Caldus sealed the warning charm, the Soft Ledger opened its pilgrim door, and Mara named the quieter ferry chalk.':
    'Spoutal jsi přízrak milosrdenstvím — Caldus zapečetil varovný amulet, Výřez měkké účetní knihy otevřel poutnické dveře a Mara pojmenovala tišší křídovou cestu k přívozu.',
  'Caldus blessed your warning charm at the shrine — carry the pilgrim hush-sign to the Soft Ledger on Play when brass rumors run hot.':
    'Caldus ve svatyni požehnal tvému varovnému talismanu — dones poutnický znak ticha do Výřezu měkké účetní knihy přes kartu Hra, až mosazné klepy zesílí.',
  'Binding left pilgrims a brass hum — at the Shrine of the Forgotten, present the Echo warning charm to Caldus on Play.':
    'Spoutání zanechalo poutníkům mosazné hučení — ve Svatyni zapomenutých předej Caldusovi ozvěnový varovný amulet přes kartu Hra.',
  'Caldus blessed your Echo warning charm, the Soft Ledger opened its pilgrim door, and Mara named the quieter ferry chalk — the river still echoes that mercy.':
    'Caldus požehnal tvému varovnému talismanu ozvěny, Výřez měkké účetní knihy otevřel poutnické dveře a Mara pojmenovala tišší křídovou cestu — řeka tu milost stále nese v ozvěně.',
  'Your shrine blessing still rides the Soft Ledger hush-mark — ask Mara in the Sunken Corridor about the pilgrim pier ferry tip.':
    'Svatynní požehnání stále putuje po značce mlčení z Výřezu měkké účetní knihy — v Potopené chodbě se zeptej Mary na tip k poutnickému přívozu.',
  'The Soft Ledger opened the pilgrim side door — ask Mara in the Sunken Corridor about the quieter ferry approach.':
    'Výřez měkké účetní knihy otevřel poutnické postranní dveře — v Potopené chodbě se zeptej Mary na tišší přístup k přívozu.',
  'Mara named the quieter ferry approach — ask her about the deeper pulse where Green Hand brass still washes.':
    'Mara pojmenovala tišší přístup k přívozu — zeptej se jí na hlubší tep tam, kde se pořád smývá mosaz Zelené ruky.',
  'Mara named the deeper silt-heart pulse where Green Hand brass still washes.':
    'Mara pojmenovala hlubší tep bahenního srdce tam, kde se pořád smývá mosaz Zelené ruky.',
  'You cleared the Green Hand brass from the river silt — the deeper silt-heart can answer now.':
    'Vyčistil jsi mosaz Zelené ruky z říčního bahna — hlubší bahenní srdce teď může odpovědět.',
  'You answered the silt-heart with bound Echo memory; its warning hum still rides the ferry stones.':
    'Odpověděl jsi bahennímu srdci svázanou ozvěnovou vzpomínkou; jeho varovné hučení stále putuje po kamenech přívozu.',
  'You quieted the silt-heart without steel; the muted crossing carries on.':
    'Utišil jsi bahenní srdce bez oceli; tichý přechod pokračuje.',
  'You ended the silt-heart remnant with steel; the river still remembers the noise.':
    'Ukončil jsi zbytek bahenního srdce ocelí; řeka si ten hluk stále pamatuje.',
  'The silt-heart is settled — the last Green Hand river pulse is quiet.':
    'Bahenní srdce je utišené — poslední říční tep Zelené ruky ztichl.',
  'The deeper pulse is named — clear the Green Hand brass silt at the Underground River.':
    'Hlubší tep je pojmenovaný — vyčisti mosazné bahno Zelené ruky u Podzemní řeky.',
  'The river brass is cleared — answer the silt-heart pulse at the Underground River.':
    'Říční mosaz je vyčištěná — odpověz tepu bahenního srdce u Podzemní řeky.',
  'The silt-heart is settled — return to Caldus at the shrine and close the river ledger.':
    'Bahenní srdce je utišené — vrať se ke Caldusovi do svatyně a uzavři říční účetní knihu.',
  'The silt-heart is settled — collect the Soft Ledger hush at Nib\'s stall before returning to the river ledger.':
    'Bahenní srdce je utišené — vyzvedni u Nibova stánku ticho z Výřezu měkké účetní knihy, než se vrátíš k říční účetní knize.',
  'Caldus closed the river ledger — walk the pilgrim watch in the Sunken Corridor before market rumors harden.':
    'Caldus uzavřel říční účetní knihu — projdi poutnickou hlídku v Potopené chodbě, než tržní fámy zatvrdnou.',
  'The pilgrim watch is complete — collect the Soft Ledger hush at Nib\'s stall before the market rumor beat.':
    'Poutnická hlídka je hotová — vyzvedni u Nibova stánku ticho z Výřezu měkké účetní knihy, než začne tržní fáze s fámami.',
  'The pilgrim watch is complete — hear what Nib and the runners whisper at the Goblin Market.':
    'Poutnická hlídka je hotová — vyslechni na Gobliním trhu, co šeptají Nib a běžci.',
  'The fence line points behind Nib\'s stall — recover the wet brass chalk before the rumor hardens.':
    'Plotová linie ukazuje za Nibův stánek — získej mokrou mosaznou křídu, než fáma zatvrdne.',
  'The wet brass chalk is proof — return to Caldus at the shrine and seal the market gossip.':
    'Mokrá mosazná křída je důkaz — vrať se ke Caldusovi do svatyně a zapečeť tržní fámy.',
  'Burning the gossip chalk stirred claws under the ferry stones — ask Caldus what woke in the silt.':
    'Spálení fámové křídy probudilo pod přívozními kameny drápy — zeptej se Calduse, co se v bahně probudilo.',
  'Caldus named the ferry threat — scout the silt breach under the chain at the Underground River.':
    'Caldus pojmenoval hrozbu u přívozu — prozkoumej bahenní průlom pod řetězem u Podzemní řeky.',
  'The kobold tunnel is exposed — quell the ferry silt breach before pilgrims cross.':
    'Koboldí tunel je odhalený — utiš bahenní průlom u přívozu, než poutníci přejdou.',
  'The ferry breach is quiet — report to Caldus at the shrine so pilgrims stop paying rumor tax.':
    'Průlom u přívozu je tichý — ohlas ho Caldusovi ve svatyni, aby poutníci přestali platit fámovou daň.',
  'Caldus sealed the breach report — stand watch at the quiet ferry in the Underground River.':
    'Caldus uzavřel hlášení o průlomu — drž hlídku u tichého přívozu v Podzemní řece.',
  'The ferry watch is logged — sting the hawker still selling claw rumors at the Goblin Market.':
    'Hlídka u přívozu je zapsaná — nachytej na Gobliním trhu kramáře, který pořád prodává fámy o drápech.',
  'The rumor hawker is exposed — invent your next move at the Goblin Market or shrine.':
    'Kramář s fámami je odhalený — vymysli další tah na Gobliním trhu nebo ve svatyni.',
  'The brass smuggler arc is closed — ask Mara what pilgrims still fear at the ferry.':
    'Mosazná pašerácká linie je uzavřená — zeptej se Mary, čeho se poutníci u přívozu stále bojí.',
  'Mara named the lingering fear — search the Underground River for leftover brass buyers.':
    'Mara pojmenovala přetrvávající strach — prohledej Podzemní řeku kvůli zbylým kupcům mosazi.',
  'The river buyers are mapped — case Nib\'s fence for leftover runner gossip.':
    'Říční kupci jsou zmapovaní — prozkoumej Nibův plot kvůli zbylým klepům běžců.',
  'The last runner gossip points to empty chains — ask Caldus about the snapped ferry lantern.':
    'Poslední klepy běžců ukazují na prázdné řetězy — zeptej se Calduse na prasklou lucernu u přívozu.',
  'Nib\'s ferry lantern is ready — hang it on the snapped hook at the Underground River.':
    'Nibova lucerna k přívozu je připravená — zavěs ji na prasklý hák u Podzemní řeky.',
  'The ferry lantern is still missing — buy one from Nib or repair the snapped hook with scrap at the river.':
    'Lucerna u přívozu stále chybí — kup ji od Niba, nebo u řeky oprav prasklý hák šrotem.',
  'The ferry lantern holds — the brass road is closed and the quiet crossing remains.':
    'Lucerna u přívozu drží — mosazná stezka je uzavřená a tichý přechod zůstává.',
  'The brass road is closed — empty ferry chains still worry pilgrims after you left the lantern unlit.':
    'Mosazná stezka je uzavřená — prázdné řetězy u přívozu poutníky stále zneklidňují, když jsi lucernu nerozsvítil.',
  'The crypt ward is answered — return to the Shrine of the Forgotten and talk to Caldus about how the bell\'s echo changed.':
    'Kryptová stráž je vyřešená — vrať se do Svatyně zapomenutých a promluv si s Caldusem o tom, jak se změnila ozvěna zvonu.',
  'You swore to face the Echo Ward — travel through the Sunken Corridor and Underground River to the Forgotten Crypt, then study the haunt, disarm its glyph, and bind or silence the echo (not another hush-gold beat).':
    'Slíbil jsi čelit Ozvěnové stráži — projdi Potopeným koridorem a Podzemní řekou ke Kryptě zapomenutých, prostuduj přízrak, zneškodni glyfovou past a sváž nebo umlč ozvěnu.',
  'Campaign spine': 'Postup kampaně',
  Target: 'Cíl',
  'Target is out of spell range.': 'Cíl je mimo dosah kouzla.',
  Dash: 'Sprint',
  'Preserve Life': 'Zachovat život',
  'Turn Undead': 'Obrátit nemrtvé',
  'Channel Divinity': 'Kanál božství',
  'Destroy Undead': 'Zničit nemrtvé',
  'Bonus action: Dash, Disengage, or Hide in combat.':
    'Bonusová akce: Sprint, Odpojit se nebo Schovat se v boji.',
  'Preserve Life (heal) or Turn Undead (undead foes).':
    'Zachovat život (léčení) nebo Obrátit nemrtvé (proti nemrtvým).',
  'Channel Divinity: weak undead fail their save and are destroyed.':
    'Kanál božství: slabí nemrtví neuspějí v záchraně a jsou zničeni.',
  'Channel Divinity: undead foes must resist or flee.':
    'Kanál božství: nemrtví musí uspět v záchraně nebo utečou.',
  'Channel Divinity: heal using your Life domain pool (5 × level HP).':
    'Kanál božství: léč se zásobou Domény života (5 × úroveň ŽP).',
  'Cunning Action: gain movement equal to your speed (bonus action).':
    'Lestný tah: získáš pohyb ve výši své rychlosti (bonusová akce).',
  'Cunning Action: Stealth to gain advantage for Sneak Attack.':
    'Lestný tah: Plížení ti dá výhodu pro Kradmý útok.',
  'Bonus action: Stealth to gain advantage for Sneak Attack.':
    'Bonusová akce: Plížení ti dá výhodu pro Kradmý útok.',
  'Sneak Attack ready': 'Sneak Attack připraven',
  'Sneak Attack spent': 'Sneak Attack spotřebován',
  'Sneak Attack': 'Kradmý útok',
  '{dice} extra on a hit with a finesse weapon — strike to apply.':
    '{dice} navíc při zásahu obratnostní zbraní — zaútoč pro uplatnění.',
  '{dice} when you attack with advantage or while hidden — Hide or gain advantage first.':
    '{dice} při útoku s výhodou nebo ve skrytu — nejdřív se schovej nebo získej výhodu.',
  'Extra damage from Sneak Attack already applied this turn.':
    'Extra poškození ze Sneak Attack už bylo v tomto tahu uplatněno.',
  'Buy healing potion': 'Koupit léčivý lektvar',
  'Sell healing potion': 'Prodat léčivý lektvar',
  'Buy & sell': 'Koupit a prodat',
  'Market trade': 'Obchod na trhu',
  'Trade healing potions with Nib at the Goblin Market.':
    'Obchoduj s léčivými lektvary u Niba na Gobliním trhu.',
  'Buy potions or sell gear you carry — Nib trades at the Goblin Market.':
    'Kup lektvary nebo prodej vybavení z batohu — Nib obchoduje na Gobliním trhu.',
  Buy: 'Koupit',
  Sell: 'Prodat',
  'Class abilities': 'Třídní schopnosti',
  'Abilities tab': 'Schopnosti',
  'Abilities tab (short)': 'Schop.',
  'Weapons (short)': 'Zbraně',
  'Spells (short)': 'Kouzla',
  'Items (short)': 'Předm.',
  Slots: 'Sloty',
  'Ready this turn': 'Připraveno tento tah',
  'Adventure gear — read the description above. No equip or use action on this item in chapter one.':
    'Dobrodružné vybavení — přečti popis výše. V první kapitole na tento předmět není akce vybavení ani použití.',
  'Ammunition for bows and crossbows. Loaded automatically when you attack with a ranged weapon.':
    'Střelivo pro luky a kuše. Při útoku střelnou zbraní se nabije automaticky.',
  'Modeled spells (not ready)': 'Modelovaná kouzla (nejsou připravená)',
  'No modeled spells are ready to cast right now (check slots or combat turn).':
    'Žádné modelované kouzlo teď nelze seslat (zkontroluj sloty nebo tah v boji).',
  'Not ready': 'Nepřipraveno',
  'Pick your starting spells — they appear in combat and on your character sheet.':
    'Vyber počáteční kouzla — objeví se v boji i na listu postavy.',
  'Choose a spell to cast': 'Vyber kouzlo k seslání',
  'Use potion': 'Použít lektvar',
  'Use muted brass dust': 'Použít ztlumený mosazný prach',
  'Wait for your turn in combat before sifting muted brass dust.':
    'Počkej v boji na svůj tah, než použiješ ztlumený mosazný prach.',
  'No muted brass dust in your pack.': 'V batohu nemáš ztlumený mosazný prach.',
  'Present to Caldus from the Play tab when you are at the shrine — not from the pack.':
    'Předej Caldusovi z karty Hra u svatyně — ne z batohu.',
  'Drink a healing potion': 'Vypij léčivý lektvar',
  'NEXT STEP': 'DALŠÍ KROK',
  'On the way to': 'Cestou k cíli',
  'Travel to the next stop': 'Vydej se na další zastávku',
  'Next stop': 'Další zastávka',
  'Available route': 'Dostupná cesta',
  'Toward the quest': 'Směr k úkolu',
  'Visited': 'Navštíveno',
  'Locked route': 'Zamčená cesta',
  'Locked routes': 'Zamčené cesty',
  'Map legend': 'Legenda mapy',
  'Campaign map': 'Mapa kampaně',
  'Current objective': 'Aktuální úkol',
  'Not started': 'Nezahajeno',
  'Head to': 'Směr',
  'You are at the right location.': 'Jsi na správném místě.',
  'Bell quest complete': 'Zvonkový úkol splněn',
  'The shrine bell is home and the Bell Warden is defeated.': 'Chrámový zvon je doma a Strážce zvonu padl.',
  'CHAPTER ONE': 'KAPITOLA JEDNA',
  'Combat & resources': 'Boj a zdroje',
  'Ability scores': 'Schopnosti',
  'Core attributes from your hero sheet. Modifiers apply to rolls in play.':
    'Základní atributy z listu postavy. Modifikátory platí u hodů ve hře.',
  Strength: 'Síla',
  Dexterity: 'Obratnost',
  Constitution: 'Odolnost',
  Intelligence: 'Inteligence',
  Wisdom: 'Moudrost',
  Charisma: 'Charisma',
  'Melee power and athletic feats.': 'Síla v boji zblízka a atletické výkony.',
  'Agility, reflexes, and finesse.': 'Obratnost, reflexy a jemnost.',
  'Endurance and health.': 'Výdrž a zdraví.',
  'Reasoning and arcane knowledge.': 'Uvažování a magické znalosti.',
  'Perception, insight, and willpower.': 'Vnímání, vhled a síla vůle.',
  'Force of personality and leadership.': 'Osobní vliv a vedení.',
  'Equipped items set your armor class and attack. Armor and shields follow SRD 5.1 rules.':
    'Vybavení určuje třídu brnění a útok. Zbroj a štít podle SRD 5.1.',
  'No weapon wielded.': 'Žádná zbraň v ruce.',
  'No armor worn (unarmored defense).': 'Bez zbroje (neobrněná obrana).',
  'Armor & shields': 'Zbroj a štít',
  'Armor class': 'Třída brnění (AC)',
  Armor: 'Zbroj',
  Shield: 'Štít',
  'Main hand': 'Hlavní ruka',
  'Worn armor': 'Nasazená zbroj',
  'Shield ready': 'Nasazený štít',
  'This armor is currently worn.': 'Tuto zbroj máš právě na sobě.',
  'This shield is currently equipped.': 'Tento štít máš právě vybavený.',
  'Unequip armor': 'Sundat zbroj',
  'Unequip shield': 'Sundat štít',
  'Sheathe weapon': 'Zasunout zbraň',
  'Dismantle': 'Rozebrat',
  'Fuse white shards': 'Složit bílé střepy',
  'Fuse green shards': 'Složit zelené střepy',
  'Imbue magic weapon': 'Očarovat magickou zbraň',
  'Resolve the incoming attack before using items.': 'Nejdřív vyřeš příchozí útok, než použiješ předmět.',
  'Resolve the incoming attack before changing equipment.':
    'Nejdřív vyřeš příchozí útok, než změníš výbavu.',
  'Wait for your turn in combat before changing equipment.':
    'Před změnou vybavení počkej na svůj tah v boji.',
  'You already used your action this turn; changing equipment must wait.':
    'Tuto akci už jsi v tomto tahu použil(a); změna vybavení musí počkat.',
  'Changing equipment uses your action this turn.':
    'Změna vybavení spotřebuje tvoji akci v tomto tahu.',
  'Light armor: base AC + full Dexterity modifier.': 'Lehká zbroj: základ AC + plný modifikátor Obratnosti.',
  'Medium armor: base AC + Dexterity modifier (max +2).': 'Střední zbroj: základ AC + Obratnost (max +2).',
  'Heavy armor: fixed base AC; no Dexterity bonus.': 'Těžká zbroj: pevné AC bez bonusu Obratnosti.',
  'Shield: +2 to armor class while equipped.': 'Štít: +2 k AC, dokud je vybaven.',
  'Chain mail': 'Kroužkové brnění',
  'Heavy armor. AC 16 when worn (Strength 13). No Dexterity bonus.':
    'Těžká zbroj. AC 16 (Síla 13). Bez bonusu Obratnosti.',
  'Medium armor. AC 14 + Dexterity modifier (max +2).': 'Střední zbroj. AC 14 + Obratnost (max +2).',
  'Studded leather': 'Kovaná kůže',
  'Light armor. AC 12 + full Dexterity modifier.': 'Lehká zbroj. AC 12 + plná Obratnost.',
  'Leather armor': 'Kožená zbroj',
  'Light armor. AC 11 + full Dexterity modifier.': 'Lehká zbroj. AC 11 + plná Obratnost.',
  'Travel gear': 'Cestovní výbava',
  'Adventuring clothes. No armor bonus.': 'Cestovní oblečení. Bez bonusu zbroje.',
  'Spells & abilities': 'Kouzla a schopnosti',
  'Castable spells': 'Kouzla k seslání',
  'Spell descriptions': 'Popisy kouzel',
  'Story-only catalog': 'Jen katalog (příběh)',
  'Chapter navigation': 'Navigace kapitolou',
  'Class features': 'Schopnosti povolání',
  'Fighting Style': 'Bojový styl',
  'Defense (+1 AC in armor)': 'Obrana (+1 k OČ ve zbroji)',
  'Dueling (+2 melee damage)': 'Souboj (+2 poškození na blízko)',
  'Defense (+1 AC)': 'Obrana (+1 k OČ)',
  'Dueling (+2 damage)': 'Souboj (+2 poškození)',
  'Second Wind': 'Druhý dech',
  'Ready': 'Připraveno',
  'Spent until rest': 'Spotřebováno do odpočinku',
  'Expertise': 'Odbornost',
  'Expertise (pick 2)': 'Odbornost (vyber 2)',
  expertise: 'odbornost',
  'advantage or hidden': 'výhoda nebo skrytí',
  "Thieves' Cant": 'Zlodějský argot',
  'Narrative flavor — no engine shortcut': 'Jen narativ – bez zkratky v enginu',
  'Divine Domain': 'Božská doména',
  'Life Domain (MVP)': 'Doména života (MVP)',
  'Disciple of Life': 'Učedník života',
  '+2 + spell level whenever a modeled healing spell restores HP. Aid does not gain this bonus.':
    '+2 + úroveň kouzla, kdykoli modelované léčivé kouzlo obnoví životy. Pomoc tento bonus nedostane.',
  Spellbook: 'Grimoár',
  'Known spells': 'Známá kouzla',
  'spells known': 'známých kouzel',
  'ready': 'připravených',
  'Arcane Recovery': 'Mystická obnova',
  'Spent until long rest': 'Spotřebováno do dlouhého odpočinku',
  'Always available': 'Vždy k dispozici',
  'Extra Attack': 'Extra útok',
  'When you take the Attack action, you can strike twice.':
    'Když zvolíš akci Útok, můžeš udeřit dvakrát.',
  'Reaction: halve the damage of one attack that hits you.':
    'Reakce: sniž na polovinu poškození jednoho útoku, který tě zasáhne.',
  Evasion: 'Únik',
  'Dexterity save for half: no damage on a success, half on a failure.':
    'Záchrana Obratnosti na polovinu: při úspěchu žádné poškození, při neúspěchu polovina.',
  Indomitable: 'Nezlomnost',
  'A failed saving throw is rerolled automatically; the second result stands.':
    'Neúspěšný záchranný hod se automaticky opakuje; platí druhý výsledek.',
  'Preserve Life or Turn Undead. Two uses, restored on a short rest.':
    'Zachovat život nebo Obrátit nemrtvé. Dvě použití, obnova krátkým odpočinkem.',
  'Failed Turn Undead destroys undead of CR 1/2 or lower.':
    'Neúspěšné Obrácení nemrtvých zničí nemrtvé s nebezpečností 1/2 nebo nižší.',
  'Failed Turn Undead destroys undead of CR 1 or lower.':
    'Neúspěšné Obrácení nemrtvých zničí nemrtvé s nebezpečností 1 nebo nižší.',
  'Ready after short rest': 'Po krátkém odpočinku',
  'Take a short rest first': 'Nejdřív krátký odpočinek',
  Hide: 'Skrýt',
  'Stealth to gain advantage for Sneak Attack.':
    'Plížení pro výhodu ke Kradmému útoku.',
  'Bonus action: recover 1d10 + level HP (once per rest).':
    'Bonusová akce: obnoví 1k10 + úroveň ŽP (jednou za odpočinek).',
  'Disciple of Life bonus on modeled healing spells; Bless and Cure Wounds always prepared.':
    'Bonus Učedníka života na modelovaná léčivá kouzla; Požehnání a Léčení ran vždy připraveny.',
  'Bless and Cure Wounds are already prepared. Choose four other 1st-level spells.':
    'Požehnání a Léčení ran už máš připravené. Vyber čtyři další kouzla 1. úrovně.',
  Progress: 'Postup',
  'Experience toward next level': 'Zkušenosti k další úrovni',
  'Chapter 1 level cap reached': 'Dosažen strop úrovně kapitoly 1',
  'Levels above 3 are locked until Extra Attack and level-3 spells are modeled.':
    'Úrovně nad 3 jsou uzamčené, dokud nebudou modelované Extra Attack a kouzla 3. úrovně.',
  Known: 'Známé',
  Prepared: 'Připravené',
  'No description in the reference yet.': 'V přehledu pravidel zatím chybí popis.',
  Weapon: 'Zbraň',
  Consumable: 'Spotřební',
  Gear: 'Vybavení',
  'This weapon is currently wielded.': 'Tuto zbraň máš právě v ruce.',
  'This item cannot be wielded as a weapon.': 'Tento předmět nelze použít jako zbraň.',
  'Already wielded': 'Už taseno',
  'Re-ready weapon': 'Znovu tasit',
  'My spellbook': 'Můj grimoár',
  'Rules help': 'Nápověda k pravidlům',
  'SRD reference': 'Přehled SRD',
  'Your spellbook, rules help, and planning utilities.': 'Tvůj grimoár, nápověda k pravidlům a plánovací nástroje.',
  'Search your spellbook…': 'Hledat v grimoáru…',
  'Search your spellbook': 'Hledat v grimoáru',
  'Casting time': 'Doba vyvolávání',
  Yes: 'Ano',
  No: 'Ne',
  '1 action': '1 akce',
  '1 bonus action': '1 bonusová akce',
  '1 reaction': '1 reakce',
  'Spells you can cast here work in adventure and combat. Cantrips never use a spell slot. Leveled spells spend a slot of that level or higher.':
    'Kouzla, která tu můžeš seslat, fungují v dobrodružství i v boji. Triky nikdy neberou slot. Kouzla s úrovní spotřebují slot té úrovně nebo vyšší.',
  'Cantrips never use a spell slot. Each leveled spell spends one slot at that level or higher when you cast it.':
    'Triky nikdy neberou slot. Každé kouzlo s úrovní při seslání spotřebuje jeden slot té úrovně nebo vyšší.',
  'Cantrip — no spell slot': 'Trik — bez slotu',
  'Uses a level {level} spell slot': 'Spotřebuje slot úrovně {level}',
  'Lv. {level}': 'Úr. {level}',
  'Lv. {level} ({left})': 'Úr. {level} ({left})',
  'Rulebook only — not castable yet': 'Jen v pravidlech — zatím nelze seslat',
  'Works in play': 'Funguje ve hře',
  'Not castable yet': 'Zatím nelze seslat',
  'Ready now': 'Připraveno',
  'Bonus action to cast': 'Seslání jako bonusová akce',
  'Reaction when you are hit': 'Reakce při zásahu',
  'In this game': 'V této hře',
  'Resolves in play — no spell slot.': 'Ve hře se vyřeší — bez slotu.',
  'Resolves in play — spends a spell slot when cast.': 'Ve hře se vyřeší — při seslání vezme slot.',
  'Rulebook only — casting does not change the game yet.':
    'Jen v pravidlech — seslání zatím hru nemění.',
  'What you can cast': 'Co můžeš seslat',
  'Spells marked “Works in play” follow the rules above — cantrips cost no slot; leveled spells spend slots when cast. “Not castable yet” entries are in the rulebook and on your sheet for reference; the game will not spend a slot or apply their effect until support is added.':
    'Kouzla „Funguje ve hře“ platí pravidla výše — triky neberou slot, kouzla s úrovní při seslání slot spotřebují. Položky „Zatím nelze seslat“ jsou v pravidlech a na listu jen pro přehled; hra nebere slot ani neaplikuje efekt, dokud nepřibude podpora.',
  'Only spells marked “Engine modeled” spend slots and change HP or combat through the game engine.':
    'Pouze kouzla označená „Modelováno enginem“ spotřebovávají sloty a mění HP nebo boj přes herní engine.',
  'Ready in combat': 'Připraveno v boji',
  'Ready in combat spells use slots and change fights through the game engine.':
    'Kouzla označená „Připraveno v boji“ spotřebují sloty a mění boj přes herní engine.',
  'You reached level {level}.': 'Nová úroveň {level}',
  'Share this beat': 'Sdílet tento zápis',
  'Prepared spells': 'Připravená kouzla',
  'Engine modeled': 'Modelováno enginem',
  'Engine extension': 'Rozšíření enginu',
  'Story only in play': 'Jen v příběhu',
  'Acid Splash': 'Kyselinový střík',
  'Chill Touch': 'Mrazivý dotek',
  'Dancing Lights': 'Tančící světla',
  'Fire Bolt': 'Ohnivá střela',
  Light: 'Světlo',
  'Mage Hand': 'Mágova ruka',
  Mending: 'Spravení',
  Message: 'Zpráva',
  'Minor Illusion': 'Drobná iluze',
  Prestidigitation: 'Kejkle',
  'Poison Spray': 'Jedovatý sprej',
  'Ray of Frost': 'Paprsek mrazu',
  'Shocking Grasp': 'Šokující úchop',
  'Burning Hands': 'Hořící ruce',
  'Faerie Fire': 'Vířící světlo',
  'Charm Person': 'Očarování osoby',
  'Mage Armor': 'Mágova zbroj',
  'Magic Missile': 'Magická střela',
  Sleep: 'Spánek',
  Thunderwave: 'Hromová vlna',
  'Spell · Shield': 'Magický štít',
  Guidance: 'Vedení',
  Resistance: 'Odolání',
  'Sacred Flame': 'Posvátný plamen',
  'Spare the Dying': 'Ušetření umírajícího',
  Thaumaturgy: 'Thaumaturgie',
  Bless: 'Požehnání',
  'Cure Wounds': 'Léčení ran',
  'Healing Word': 'Léčivé slovo',
  'Shield of Faith': 'Štít víry',
  'Guiding Bolt': 'Usměrňující blesk',
  'Inflict Wounds': 'Zraňující rány',
  '{adjustedXp} adjusted XP · {multiplier}× group multiplier':
    '{adjustedXp} upravených ZK · {multiplier}× násobitel skupiny',
  'chain mail': 'kroužková zbroj',
  'Catalog only': 'Jen katalog',
  'Ready to cast': 'Lze seslat',
  'No spells match that search.': 'Žádné kouzlo neodpovídá hledání.',
  'Open the Rules tab for ability checks, armor class, and combat basics.':
    'Záložka Pravidla vysvětluje schopnosti, obranné číslo a základy boje.',
  'Cast this spell': 'Seslat kouzlo',
  'Type in Doupě Draka': 'Typ ve hře',
  'Attack spell': 'Útočné kouzlo',
  Healing: 'Léčení',
  'Saving throw': 'Záchranný hod',
  Utility: 'Užitkové',
  'Not modeled': 'Bez modelu',
  Abjuration: 'Ochrana',
  Conjuration: 'Vyvolávání',
  Divination: 'Věštění',
  Enchantment: 'Očarování',
  Evocation: 'Energie',
  Illusion: 'Iluze',
  Necromancy: 'Nekromancie',
  Transmutation: 'Přeměna',
  'SRD description': 'Popis podle SRD',
  'Engine support': 'Podpora v enginu',
  'Modeled — slots and effects resolve in play.': 'Modelováno — sloty a efekty se řeší ve hře.',
  'Story only in play — no slot spent; no mechanical effect yet.':
    'Jen v příběhu — slot se nebere; mechanický efekt zatím ne.',
  'Catalog only — no slot spent; no mechanical effect yet.': 'Jen katalog — slot se nebere; mechanický efekt zatím ne.',
  'Slot cost': 'Spotřeba slotu',
  'Wait until the current action finishes.': 'Počkej, až se dokončí probíhající akce.',
  'Your hero has not learned or prepared this spell.': 'Hrdina toto kouzlo nezná ani nemá připravené.',
  'This spell is not castable yet — it is rulebook-only and does not change the game when you try to cast it.':
    'Kouzlo zatím nelze seslat — je jen v pravidlech a při pokusu o seslání hru nemění.',
  'This spell is in the SRD catalog only. The engine does not spend slots or apply its effect yet.':
    'Kouzlo je jen v katalogu SRD. Engine zatím nebere slot ani neaplikuje efekt.',
  'You have no spell slots available for this spell level.': 'Nemáš volný slot pro tuto úroveň kouzla.',
  'After a bonus-action spell, you may only cast a cantrip with your action this turn.':
    'Po kouzlu jako bonusovou akci můžeš hlavní akcí seslat jen trik.',
  'This spell needs an enemy target in combat.': 'V boji toto kouzlo potřebuje cíl — nepřítele.',
  'Name one NPC who is present here before casting Charm Person.': 'Před sesláním Očarování osoby pojmenuj přítomné NPC.',
  'How spells work here': 'Jak tu fungují kouzla',
  'Spell levels 1–9 cost spell slots. Cantrips (level 0) do not spend slots in this MVP.':
    'Kouzla 1.–9. úrovně spotřebují sloty. Triky (0. úroveň) v tomto MVP slot neberou.',
  'Known spells live on your character. Some classes prepare a daily list; others know a fixed spellbook.':
    'Známá kouzla jsou na postavě. Některé třídy si denně připravují seznam, jiné mají pevnou knihu kouzel.',
  'When you cast, the game rolls attacks or saves, spends a slot when needed, and updates HP and state. Story text never overrides those results.':
    'Při seslání hra hodí útok nebo záchranu, případně vezme slot a aktualizuje životy a stav. Příběh tyto výsledky nepřepíše.',
  'On your spell list, slot cost shows what you can cast today. “Not castable yet” spells are rulebook reference only — no slot is spent and no effect applies.':
    'Na listu kouzel ukazuje cena slotu, co dnes můžeš seslat. „Zatím nelze seslat“ jsou jen z pravidel — slot se nebere a efekt neplatí.',
  Targeting: 'Cílení',
  'Damage spells in combat need a target. The action is sent as “cast Fire Bolt at Goblin scout”. Healing and utility spells omit a target unless the scene requires one.':
    'Útočná kouzla v boji potřebují cíl. Akce jde jako „cast Fire Bolt at Goblin scout“. Léčení a užitková kouzla cíl vynechají, pokud scéna nevyžaduje jinak.',
  'Modeled vs catalog': 'Model vs katalog',
  '“Engine modeled” spells have deterministic effects in Doupě Draka. Spells marked “Story only in play” appear in the SRD and on your sheet but refuse casting without spending slots — same as typing them in the adventure composer.':
    'Kouzla „Modelováno enginem“ mají ve hře deterministický efekt. Kouzla „Jen v příběhu“ jsou v SRD i na listu, ale seslání odmítnou bez slotu — stejně jako v composeru na Hře.',
  '“Engine modeled” spells have deterministic effects in Doupě Draka. “Catalog only” spells appear in the SRD text but refuse casting without spending slots — same as typing them in the adventure composer.':
    'Kouzla „Modelováno enginem“ mají ve hře deterministický efekt. „Jen katalog“ jsou v SRD, ale seslání odmítnou bez slotu — stejně jako v composeru na Hře.',
  'Quick rules': 'Rychlá pravidla',
  'Armor Class (AC)': 'Obranné číslo (AC)',
  'How hard you are to hit. Attack rolls must meet or beat your AC.':
    'Jak těžko tě lze zasáhnout. Útočný hod musí dosáhnout nebo překročit tvé AC.',
  'Hit points (HP)': 'Životy (HP)',
  'Your health. At 0 HP you fall until revived at a safe hub.':
    'Tvoje zdraví. Při 0 HP padneš, dokud tě neobnovíš v bezpečném místě.',
  'Difficulty Class (DC)': 'Obtížnost (DC)',
  'The number a saving throw must meet. The engine sets DCs from spell rules.':
    'Číslo, které musí záchranný hod dosáhnout. Engine nastavuje DC podle pravidel kouzla.',
  'Ability modifier': 'Modifikátor schopnosti',
  'Each score gives a bonus or penalty: (score − 10) ÷ 2, rounded down.':
    'Každá hodnota dává bonus nebo postih: (hodnota − 10) ÷ 2, zaokrouhleno dolů.',
  'Daily pool for leveled spells. Cantrips ignore slots. Spent slots return on rest when the engine allows.':
    'Denní zásoba pro kouzla s úrovní. Triky slot neberou. Sloty se po odpočinku obnoví, pokud to engine umožní.',
  'Full SRD reference for study. Your spellbook tab shows only what your hero knows. Catalog entries may not be castable yet.':
    'Úplný přehled SRD ke studiu. Grimoár ukazuje jen to, co hrdina zná. Položky z katalogu nemusí jít zatím seslat.',
  'Story scenes only — vision rules are not enforced yet.': 'Zatím jen v příběhu — pravidla vidění se neuplatňují.',
  'Choose or create an adventurer to open a spellbook.': 'Vyber nebo vytvoř hrdinu, aby se otevřel grimoár.',
  'Wait for your turn in combat before drinking a potion.':
    'Na lektvar počkej na svůj tah v souboji.',
  'Wait for your turn in combat before changing weapons.':
    'Na výměnu zbraně počkej na svůj tah v souboji.',
  'You are already at full health.': 'Už máš plné zdraví.',
  'Aid is already bolstering you. No spell slot was spent.':
    'Aid už tě posiluje. Žádný slot se nečerpal.',
  'Mage Armor has no effect while you wear armor. No spell slot was spent.':
    'Mage Armor nemá účinek, když nosíš zbroj. Žádný slot se nečerpal.',
  'Mage Armor is already protecting you. No spell slot was spent.':
    'Mage Armor tě už chrání. Žádný slot se nečerpal.',
  'Spare the Dying only steadies a creature at 0 hit points. You are still standing, so nothing changes.':
    'Ušetření umírajícího pomáhá jen bytostem s 0 HP. Ty stojíš, takže se nic nemění.',
  Gold: 'Zlato',
  gp: 'zl',
  Inventory: 'Inventář',
  'Open inventory': 'Zobrazit inventář',
  'Choose or create an adventurer to track quests.': 'Pro sledování úkolů vyber nebo vytvoř dobrodružce.',
  'Home': 'Úvod',
  'Lv.': 'Úroveň',
  'LV.': 'UROV.',
  'Tools': 'Nástroje',
  'Campaign': 'Kampaň',
  'Settings': 'Nastavení',
  'Game sounds': 'Zvuky hry',
  'Short dice and combat cues when you roll or strike. Off automatically when reduced motion is on.':
    'Krátké zvuky při hodu kostkou a útoku. Vypnuto při zapnutém omezení pohybu v systému.',
  'Enable game sounds': 'Zapnout zvuky hry',
  'LEGAL': 'PRÁVNÍ',
  'YOUR DATA': 'Tvá data',
  'Privacy & data': 'Soukromí a data',
  'Privacy policy (draft)': 'Zásady ochrany soukromí (návrh)',
  'Draft — closed friends playtest only. Not legal advice.': 'Návrh — jen uzavřený playtest pro kamarády. Není právní poradenství.',
  'Last updated': 'Naposledy upraveno',
  'Could not load the privacy policy.': 'Zásady ochrany soukromí se nepodařilo načíst.',
  'Back to settings': 'Zpět do nastavení',
  'Playtest feedback': 'Zpětná vazba z playtestu',
  'Help us improve before friends play — short notes are enough.':
    'Pomoz nám před hrou s kamarády — stačí pár vět.',
  'Rate this session (1–5)': 'Ohodnoť session (1–5)',
  'What broke?': 'Co se rozbilo?',
  'What was fun?': 'Co bylo zábavné?',
  'What was confusing?': 'Co bylo matoucí?',
  'Send feedback': 'Odeslat zpětnou vazbu',
  'Feedback sent — thank you!': 'Zpětná vazba odeslána — díky!',
  'Report a bug on GitHub': 'Nahlásit chybu na GitHubu',
  'Could not send feedback.': 'Zpětnou vazbu se nepodařilo odeslat.',
  'Soft-lock, crash, wrong outcome…': 'Soft-lock, pád, špatný výsledek…',
  'Explored places': 'Prozkoumaná místa',
  'Open privacy policy (draft)': 'Otevřít zásady ochrany soukromí (návrh)',
  'Draft privacy notice for the closed friends playtest. You can delete saved heroes here; contact the operator for a full account wipe.':
    'Návrh oznámení o soukromí pro uzavřený playtest. Uložené hrdiny smažeš zde; na úplné smazání účtu kontaktuj provozovatele.',
  'Delete this hero and all saved progress for them? This cannot be undone.':
    'Smazat tohoto hrdinu a veškerý uložený postup? Tuto akci nelze vrátit.',
  'Delete active hero': 'Smazat aktivního hrdinu',
  'Type DELETE to remove every hero on this account': 'Napiš DELETE pro smazání všech hrdinů na tomto účtu',
  'Delete all heroes on this account': 'Smazat všechny hrdiny na tomto účtu',
  'Hero deleted.': 'Hrdina smazán.',
  'Heroes deleted': 'Hrdinové smazáni',
  'No heroes were stored on this account.': 'Na tomto účtu nebyli žádní hrdinové.',
  'Could not delete this hero.': 'Hrdinu se nepodařilo smazat.',
  'Could not delete game data.': 'Herní data se nepodařilo smazat.',
  'YOUR NEXT CHAPTER': 'TVÁ DALŠÍ KAPITOLA',
  'Welcome back,': 'Vítej zpět,',
  'An adventure awaits.': 'Dobrodružství čeká.',
  'You are in': 'Jsi v místě',
  'Your campaign is ready. What will you do next?': 'Tvoje kampaň je připravená. Co uděláš dál?',
  'The Whispering Cellar is waiting. What will you do next?': 'Šeptající sklep čeká. Co uděláš dál?',
  'Step into a world of danger, discovery and dice.': 'Vstup do světa nebezpečí, objevování a kostek.',
  'ADVENTURE MANA': 'DOBRODRUŽNÁ MANA',
  'NARRATOR CREDITS': 'KREDITY VYPRAVĚČE',
  'AVAILABLE NARRATOR CREDITS': 'DOSTUPNÉ KREDITY VYPRAVĚČE',
  'PAID NARRATION CREDITS': 'KREDITY ZA PLACENÉ VYPRÁVĚNÍ',
  'Narrator credits': 'Kredity vypravěče',
  'About narrator credits': 'O kreditech vypravěče',
  'Free offline storyteller (Lite)': 'Bezplatný offline vypravěč (Lite)',
  'Paid narration and purchases are disabled in this beta. Narrator credits are unused; spell slots only power spellcasting.': 'Placené vyprávění a nákupy jsou v této betě vypnuté. Kredity vypravěče se nepoužívají; kouzelné sloty slouží jen k sesílání kouzel.',
  'Lite is free. No narrator credits are charged in this beta.': 'Lite je zdarma. V této betě se kredity vypravěče neodečítají.',
  'Lite is free. These credits stay untouched in this beta.': 'Lite je zdarma. Tyto kredity se v této betě neodečítají.',
  'Credits are used only for paid narration. This beta uses free Lite, so the balance stays untouched.': 'Kredity se používají jen pro placené vyprávění. Tato beta používá bezplatné Lite, takže se zůstatek nemění.',
  'Spell slots are separate from narrator credits.': 'Kouzelné sloty jsou oddělené od kreditů vypravěče.',
  'No cost': 'Zdarma',
  'Narrator credits pay for changed turns at paid narration tiers. Lite turns, rests and no-op actions are free.': 'Vypravěč Lite popisuje změněné tahy zdarma. V této closed betě placené úrovně nejsou k dispozici.',
  'Spell slots power casting for spellcaster classes. They are separate from narrator credits, which pay only for story turns.': 'Kouzelné sloty pohánějí sesílání u sesílacích povolání. Jsou oddělené od kreditů vypravěče, které platí pouze za herní tahy.',
  'Each search uses one six-sided die: a 1 brings an enemy; other results may reveal clues, quiet, or 1–4 gold coins. After a fight or escape, your next search is safe. Rejected actions cost no narrator credits.': 'Každý průzkum hází jednou šestistrannou kostkou: při 1 se objeví nepřítel, jiný výsledek může odhalit stopy, klid nebo 1–4 zlaté mince. Po boji nebo útěku je další průzkum bezpečný. Odmítnuté akce nestojí kredity vypravěče.',
  'tier': 'úroveň',
  'YOUR ADVENTURERS': 'TVOJI DOBRODRUZI',
  Active: 'Aktivní',
  'Active:': 'Právě hraje:',
  'Chapter One begins in the Whispering Cellar — create a hero to enter the world.':
    'První kapitola začíná ve Šeptajícím sklepě — vytvoř hrdinu a vstoupíš do světa.',
  'Ready when you are': 'Až budeš připraven',
  'CURRENT ADVENTURER': 'AKTUÁLNÍ DOBRODRUH',
  'Level': 'Úroveň',
  'Continue adventure': 'Pokračovat v dobrodružství',
  'Return to the game': 'Zpět do hry',
  'Resume where you left off': 'Pokračuj tam, kde jsi skončil',
  'Location notes': 'Poznámky k místu',
  'Where you are and what you want': 'Kde jsi a co chceš',
  'From level 3': 'Od 3. úrovně',
  'Conversation': 'Rozhovor',
  'Conversation topics': 'Témata rozhovoru',
  'Local contacts': 'Místní kontakty',
  Scene: 'Scéna',
  Nearby: 'Poblíž',
  'What you see': 'Co vidíš',
  Threats: 'Hrozby',
  'Show scene': 'Zobrazit scénu',
  'Hide scene': 'Skrýt scénu',
  Inspect: 'Prozkoumat',
  Free: 'Osvobodit',
  Help: 'Pomoci',
  Search: 'Prohledat',
  Study: 'Prostudovat',
  Caretaker: 'Správce',
  Trader: 'Obchodník',
  Scavenger: 'Sběrač',
  'Toll collector': 'Výběrčí mýta',
  'Brass fence': 'Překupník mosazi',
  'Crate guard': 'Stráž bedny',
  'barring the pier': 'přehrázuje přístaviště',
  cut: 'přeťaté',
  guarded: 'hlídaná',
  released: 'uvolněná',
  'Rope of cracked shrine bells': 'Lano s prasklými svatynními zvony',
  'Last shrine-brass crate under a broken-moon mark': 'Poslední bedna se svatynní mosazí pod znakem zlomeného měsíce',
  'Inspect the false toll rope': 'Prohlédnout lano falešného mýta',
  'Ask Rell the toll price': 'Zeptat se Rella na cenu mýta',
  'Pay the Green Hand toll': 'Zaplatit mýto Zelené ruky',
  'Cut the false toll rope': 'Přeříznout lano falešného mýta',
  'Search the fence board for wet brass chalk': 'Prohledat prkno plotu kvůli mokré mosazné křídě',
  'Fence runners still flinch from the landing steel — the board is harder to lift.':
    'Plotoví běžci se stále lekají oceli z přístaviště — prkno jde zvednout hůř.',
  'The courier lie is still being tested — Nib\'s fence does not loosen for a bluff.':
    'Lež o kurýrovi se stále zkouší — Nibův plot se kvůli blufu neuvolní.',
  'Quiet landing trust loosens Nib\'s fence a notch.':
    'Klidná důvěra z přístaviště povolí Nibův plot o stupínek.',
  'The real courier mark eases the fence runners.':
    'Skutečný kurýrský znak uklidní běžce u plotu.',
  'You still carry Rell\'s courier mark — show it at the fence board to ease the search.':
    'Pořád neseš Rellův kurýrský znak — ukaž ho u prkna plotu a hledání bude snazší.',
  'Wet brass chalk still waits behind Nib\'s loose fence board — search it before pilgrims copy the rumor.':
    'Mokrá mosazná křída pořád čeká za Nibovým uvolněným prknem — prohledej ho, než poutníci tu fámu opíšou.',
  'Talk Rell down from the false toll': 'Přemluvit Rella, ať pustí falešné mýto',
  "Rell's false toll bars the pier. Asking the price spends no gold. A social attempt is one try — words, coin, or steel after that.":
    'Rellovo falešné mýto blokuje přístaviště. Zeptat se na cenu nestojí zlato. Společenský pokus je jen jeden — potom slova, mince, nebo ocel.',
  'Wet footprints': 'Mokré stopy',
  Cookfire: 'Ohniště',
  'Hanging bells': 'Visící zvony',
  'Chained prisoner': 'Spoutaný zajatec',
  'Cracked sarcophagus': 'Prasklý sarkofág',
  'Bell Warden': 'Strážce zvonu',
  open: 'otevřená',
  sealed: 'zapečetěná',
  secured: 'zajištěný',
  broken: 'přetržený',
  chained: 'spoutaný',
  claimed: 'vyzvednutý',
  warded: 'ochráněný',
  hostile: 'nepřátelský',
  fresh: 'čerstvé',
  lit: 'hořící',
  still: 'nehybné',
  'Try instead': 'Zkus raději',
  'Completed: {label}': 'Splněno: {label}',
  'Caldus keeps the Shrine of the Forgotten — he knows about the stolen bell.':
    'Caldus střeží Svatyni zapomenutých — ví o ukradeném zvonu.',
  'Caldus waits by the cracked altar, listening for news of the stolen shrine bell.':
    'Caldus čeká u popraskaného oltáře a naslouchá zprávám o ukradeném chrámovém zvonu.',
  'Nib runs a stall at the Goblin Market.': 'Nib má stánek na Gobliním trhu.',
  'Forcing the panel may alert nearby threats on your next explore.':
    'Násilné otevření desky může při příštím průzkumu přilákat blízká nebezpečí.',
  'Rushing the wet stone may cost footing.':
    'Spěch po mokré dlažbě může stát pevný postoj.',
  'A loud approach may wake the captain.':
    'Hlasitý přístup může vzbudit kapitána.',
  'Loud noise may wake what sleeps below.':
    'Hlasitý zvuk může vzbudit to, co spí dole.',
  'Black water whispers past echoing stone.':
    'Černá voda šeptá kolem ozvěnovitého kamene.',
  'Black water still whispers past the stone, but the corridor feels like a road already walked — the shrine light ahead no longer holds the chapter\'s question.':
    'Černá voda stále šeptá kolem kamene, ale chodba už působí jako prošlá cesta — světlo svatyně vpředu už nedrží otázku kapitoly.',
  'Wet stone remembers hurried boots. The shrine light ahead waits for brass that already changed hands.':
    'Mokrý kámen pamatuje spěšné boty. Světlo svatyně vpředu čeká na mosaz, která už změnila majitele.',
  'Fresh draft from the cellar panel cools the flooded passage; wet footprints still trail toward the shrine light ahead.':
    'Čerstvý průvan z panelu sklepa chladí zaplavenou chodbu; mokré stopy stále vedou ke světlu svatyně vpředu.',
  'Hanging bells hang quieter now. The spiral pit remembers the Warden\'s fall, and every echo comes back thinner.':
    'Visící zvony teď zní tišeji. Spirálová jáma pamatuje pád Strážce a každá ozvěna se vrací tenčí.',
  'Broken bells hang from rusted chains. Empty shackles mark where the captive scribe slipped free — the pit rim still waits below.':
    'Rozbité zvony visí na zrezivělých řetězech. Prázdná pouta značí, kde písař unikl — okraj jámy stále čeká dole.',
  'Broken bells hang from rusted chains. A distant scrape answers from the prisoner you left — the Warden\'s pit still waits below.':
    'Rozbité zvony visí na zrezivělých řetězech. Vzdálené škrábání odpovídá z vězně, kterého jsi nechal — jáma Strážce stále čeká dole.',
  'Damp stone amplifies every footstep; the unlocked descent hums like a held breath.':
    'Vlhký kámen zesiluje každý krok; odemčený sestup hučí jako zadržený dech.',
  'Collapsed biers and cracked skulls keep their quiet. The burial rite\'s wrongness feels finished — only dust answers now.':
    'Zřícené márnice a popraskané lebky drží ticho. Křivda pohřebního rituálu působí uzavřeně — teď odpovídá jen prach.',
  'Collapsed biers lean toward the vault route. Cold draft from the unlocked echo chamber stirs bone dust across the floor.':
    'Zřícené márnice se naklánějí k cestě do komnaty. Studený průvan z odemčené ozvěnové síně víří kostní prach po podlaze.',
  'Collapsed biers frame an empty niche. The echo shard already rides in your pack — only dust answers from the cracked sarcophagus.':
    'Zřícené márnice rámují prázdný výklenek. Úlomek ozvěny už máš v batohu — z popraskaného sarkofágu odpovídá jen prach.',
  'The cracked sarcophagus stands open on a humming niche. An echo shard glows behind brittle wards — study them before you take it.':
    'Popraskaný sarkofág stojí otevřený nad hučícím výklenkem. Úlomek ozvěny září za křehkými ochranami — nejdřív je prostuduj, než ho vezmeš.',
  'The cracked sarcophagus stands open on a humming niche. Wards already lashed once — a shadow rose here, and the echo shard still waits behind brittle magic.':
    'Popraskaný sarkofág stojí otevřený nad hučícím výklenkem. Ochrany už jednou šlehly — tady vstal stín a úlomek ozvěny stále čeká za křehkou magií.',
  'The cracked sarcophagus niche is empty — the echo shard is already in your pack.':
    'Výklenek popraskaného sarkofágu je prázdný — úlomek ozvěny už máš v batohu.',
  'An echo shard glows behind brittle wards in the open sarcophagus — study them before taking it.':
    'Úlomek ozvěny září za křehkými ochranami v otevřeném sarkofágu — nejdřív je prostuduj, než ho vezmeš.',
  'Wards on the open niche already lashed once and raised a shadow — the echo shard still waits.':
    'Ochrany na otevřeném výklenku už jednou šlehly a vyvolaly stín — úlomek ozvěny stále čeká.',
  ' The open sarcophagus still hums with wards — study the echo shard carefully before claiming it.':
    ' Otevřený sarkofág stále hučí ochranami — pečlivě prostuduj úlomek ozvěny, než si ho vezmeš.',
  " The open niche is still warded — study the relic again after the shadow's lash, or press on toward the vault.":
    ' Otevřený výklenek je stále chráněný — po šlehu stínu znovu prostuduj relikvii, nebo pokračuj k trezoru.',
  'Black water still tugs at your boots, but the current no longer pulls toward an unanswered shrine theft.':
    'Černá voda ti stále tahá za boty, ale proud už netáhne k nezodpovězené krádeži zvonu.',
  'The underground current slides past mossy stone — the shrine bell\'s trail has already left this waterway behind.':
    'Podzemní proud klouže kolem mechovitého kamene — stopa chrámového zvonu už tuhle vodní cestu opustila.',
  'Wet footprints trail toward the shrine light ahead.':
    'Mokré stopy vedou ke světlu svatyně vpředu.',
  'Cookfire smoke hangs under the cave lip.':
    'Kouř z ohniště visí pod okrajem jeskyně.',
  'A wounded runner watches from the shadows.':
    'Zraněný běžec sleduje ze stínů.',
  'Hanging bells shiver above a cold spiral pit.':
    'Visící zvony se chvějí nad studenou spirálovou jámou.',
  'Echoes answer every footfall twice.':
    'Ozvěny odpovídají každému kroku dvakrát.',
  'Fresh tracks cross the wet stone toward the shrine light ahead.':
    'Čerstvé stopy křižují mokrý kámen ke světlu svatyně vpředu.',
  'Cookfire smoke hangs under the cave lip; a ledger scrap flutters by a crate.':
    'Kouř z ohniště visí pod okrajem jeskyně; u bedny vlaje útržek ledgeru.',
  'You broke away from the fight — surveying again so soon will not find a new threat.':
    'Unikl jsi z boje — prohledávat znovu tak brzy žádnou novou hrozbu neodhalí.',
  'The fight just ended — surveying again so soon will not find a new threat.':
    'Souboj právě skončil — prohledávat znovu tak brzy žádnou novou hrozbu neodhalí.',
  'Surveying again so soon will not check for a new threat.':
    'Prohledávat znovu tak brzy neověří novou hrozbu.',
  'A heavy stone panel sits sealed in the wall — cold draft and faint scratches mark the crack.':
    'Těžká kamenná deska ve zdi je zapečetěná — studený průvan a slabé škrábance lemují spáru.',
  'A stone panel stands open along the cellar wall.':
    'Podél sklepní stěny stojí otevřená kamenná deska.',
  'Scratches ring a heavy stone panel set into the wall.':
    'Kolem těžké kamenné desky ve zdi se táhnou škrábance.',
  'Damp stone breathes cold air through the Whispering Cellar.':
    'Vlhké kameny Šeptajícího sklepa dýchají chladným vzduchem.',
  'Stall lanterns spit green sparks over mismatched charms.':
    'Lucerny nad stánky prskají zelenými jiskrami na nesourodé talismany.',
  'Choose a topic to speak in this place.': 'Vyber téma rozhovoru na tomto místě.',
  'No one here answers to that. Name an NPC (Caldus, Nib) or use a suggested conversation chip.':
    'Nikdo tady na to neodpoví. Klepni na téma rozhovoru.',
  'Your story starts with a hero': 'Tvůj příběh začíná hrdinou',
  'Choose a ready-made adventurer or create one of your own.': 'Vyber si předpřipraveného dobrodruha nebo vytvoř vlastního.',
  'Create your character': 'Vytvořit postavu',
  'YOUR ROSTER': 'TVOJI DOBRODRUZI',
  'Other adventurers': 'Další dobrodruzi',
  'QUICK START': 'RYCHLÝ START',
  'Meet your first hero': 'Poznej svého prvního hrdinu',
  'Build your own': 'Vytvořit vlastní',
  'A quiet moment is a good time to review your sheet, campaign mood or spell references.': 'V klidné chvíli si prohlédni postavu, náladu kampaně nebo kouzla.',
  'DANGER': 'NEBEZPEČÍ',
  'A chill stirs beneath the old stone. Your next move is yours.': 'Pod starým kamenem se mihne chlad. Další tah je na tobě.',
  'A hostile creature is in front of you. Fight or make a run for it.': 'Před tebou stojí nepřítel. Bojuj, nebo se pokus o útěk.',
  'The immediate danger has passed. Catch your breath or press on.': 'Bezprostřední nebezpečí pominulo. Naber dech, nebo pokračuj.',
  'Fresh tracks cross the dust and lead farther into the cellar.': 'Prach protínají čerstvé stopy vedoucí hlouběji do sklepa.',
  'Scratches mark a stone panel nearby. It may be worth a closer look.': 'Nedalekou kamennou desku pokrývají škrábance. Stála by za prozkoumání.',
  'The loose stones conceal a few coins. There may be more to find.': 'Pod uvolněnými kameny se skrývá několik mincí. Možná tu najdeš i něco dalšího.',
  'You find a few coins here. There may be more to uncover.': 'Našel jsi tu několik mincí. Možná objevíš i něco dalšího.',
  'Caldus welcomes the shrine bell back into the quiet shrine.': 'Caldus s povděkem přijímá chrámový zvon zpět do svatyně.',
  'For now, the passage is quiet. You have a moment to choose your next move.': 'Chodba je zatím klidná. Máš chvíli na rozmýšlenou.',
  'The cellar is quiet for now. Search, listen, or inspect what catches your eye.': 'Sklep je zatím klidný. Hledej, naslouchej nebo prozkoumej, co tě zaujme.',
  'This place is quiet for now. Search, listen, or travel onward.': 'Tady je zatím klid. Hledej, naslouchej nebo pokračuj dál.',
  'Fresh tracks lead onward from this place.': 'Čerstvé stopy vedou z tohoto místa dál.',
  'Something nearby bears marks worth a closer look.': 'Něco poblíž nese stopy, které stojí za prozkoumání.',
  'You have fallen. The cellar falls quiet around you.': 'Padl jsi. Kolem tebe se sklep ponořil do ticha.',
  'You have fallen. Revive at a safe hub to continue — this is a setback, not the end of the chapter.':
    'Padl jsi. Obnov se v bezpečném místě a pokračuj — je to nezdar, ne konec kapitoly.',
  'Open character sheet': 'Otevřít kartu postavy',
  'Current threat': 'Aktuální nepřítel',
  'CURRENT THREAT': 'AKTUÁLNÍ NEPŘÍTEL',
  'Enemy hit points': 'Životy nepřítele',
  'AC': 'OČ',
  'ZK': 'ZK',
  'Defense (AC)': 'Obrana (OČ)',
  'Experience (XP)': 'Zkušenosti (ZK)',
  'Hero vitals': 'Přehled hrdiny',
  'Applies in play': 'Platí ve hře',
  'Story only': 'Jen v příběhu',
  'The highest playable level is {max_level}.': 'Nejvyšší hratelná úroveň je {max_level}.',
  'Hit points': 'Životy',
  'Spell slots': 'Kouzlové sloty',
  'About Adventure Mana': 'O dobrodružné mane',
  'Adventure Mana pays for changed turns at paid narration tiers. Lite turns, rests and no-op actions are free.': 'Dobrodružná mana: v closed betě hraješ na Lite, změněné tahy jsou zdarma.',
  'Top-ups are not available yet': 'Dobití zatím není dostupné',
  'Dev checkout adds credits on this deployment only — not real Telegram Stars billing.':
    'Dev checkout přidá kredity jen na tomto nasazení — nejde o reálnou platbu Telegram Stars.',
  'Dev checkout applied — narrator credits added to your balance.':
    'Dev checkout proběhl — kredity vypravěče jsou na účtu.',
  Dev: 'Dev',
  'Buy narrator credits': 'Koupit kredity vypravěče',
  'Buy with Telegram Stars': 'Koupit přes Telegram Stars',
  'Narrator credits purchase': 'Nákup kreditů vypravěče',
  'Stars are only for narrator credits — never for gold, HP, or spell slots.':
    'Stars platí jen za kredity vypravěče — nikdy za zlato, ŽP ani kouzelné sloty.',
  'Payment cancelled.': 'Platba zrušena.',
  'Payment failed. Try again or contact /paysupport in the bot.':
    'Platba selhala. Zkus znovu nebo kontaktuj /paysupport v botovi.',
  'Credits added after Telegram confirms payment. Reopen Settings if balance looks stale.':
    'Kredity přibydou po potvrzení platby Telegramem. Když zůstatek nesedí, znovu otevři Nastavení.',
  'Purchasing…': 'Platím…',
  'Open Settings to buy credits': 'Otevři Nastavení pro nákup kreditů',
  'Open this purchase inside the Telegram Mini App.':
    'Nákup otevři uvnitř Telegram Mini App.',
  'Your spells': 'Tvoje kouzla',
  'Mana (historical)': 'Mana (historická)',
  'This legacy character resource does not power spells or Adventure Mana.': 'Tento historický zdroj postavy nepohání kouzla ani dobrodružnou manu.',
  'Level 2 spells': 'Kouzla 2. úrovně',
  'Level 3 spells': 'Kouzla 3. úrovně',
  'Level 4 spells': 'Kouzla 4. úrovně',
  'Level 5 spells': 'Kouzla 5. úrovně',
  'Level 6 spells': 'Kouzla 6. úrovně',
  'Level 7 spells': 'Kouzla 7. úrovně',
  'Level 8 spells': 'Kouzla 8. úrovně',
  'Level 9 spells': 'Kouzla 9. úrovně',
  'Rest unavailable during combat': 'Během boje nelze odpočívat',
  'LEVEL UP': 'POSTUP NA VYŠŠÍ ÚROVEŇ',
  'Ability Score Improvement (choose +2 or +1/+1)': 'Zlepšení vlastností (zvol +2 nebo +1/+1)',
  'CHOOSE YOUR GROWTH': 'ZVOL SI RŮST',
  'CHOOSE YOUR SPELLBOOK': 'ZVOL SI KOUZLA',
  'GROWTH APPLIED': 'RŮST DOKONČEN',
  'Growth applied': 'Růst dokončen',
  'Choose +2 for one ability, or +1 for two different abilities.':
    'Zvol +2 k jedné vlastnosti, nebo +1 ke dvěma různým.',
  'Choose two more proficient skills for Expertise.':
    'Vyber další dvě dovednosti, ve kterých jsi zběhlý, pro Odbornost.',
  'After this, choose how to use your two ability points.':
    'Potom zvol, jak použiješ své dva body vlastností.',
  'After this, choose two more Expertise skills.':
    'Potom vyber další dvě dovednosti pro Odbornost.',
  'Those skills double your proficiency bonus.':
    'U těchto dovedností se bonus odbornosti zdvojnásobí.',
  'Choose two different skills.':
    'Vyber dvě různé dovednosti.',
  'Choose two spells for your spellbook.':
    'Vyber dvě kouzla do svého grimoáru.',
  'Choose one spell for your spellbook.':
    'Vyber jedno kouzlo do svého grimoáru.',
  'Choose two different spells.':
    'Vyber dvě různá kouzla.',
  'Choose one spell.':
    'Vyber jedno kouzlo.',
  'New wizard spells': 'Nová kouzla čaroděje',
  'This spell has a modeled effect in the current alpha.':
    'Toto kouzlo má v této alphě skutečný herní účinek.',
  'Normal charges narrator credits only when paid narration is delivered. Rejected, no-op and fallback turns are free.':
    'Normal účtuje kredity jen za doručenou placenou naraci. Odmítnuté, beze změny a záložní tahy jsou zdarma.',
  'Apply spellbook choices': 'Potvrdit kouzla v grimoáru',
  'Apply expertise':
    'Použít odbornost',
  'Expertise (choose two more skills)':
    'Odbornost (zvol další dvě dovednosti)',
  'Expertise added: {list}.':
    'Přidaná odbornost: {list}.',
  'Growth style': 'Způsob růstu',
  'Focus one (+2)': 'Zaměř se na jednu (+2)',
  'Balance two (+1 each)': 'Rozvíjej dvě (+1 ke každé)',
  'Choose one ability.': 'Vyber jednu vlastnost.',
  'Choose two different abilities.': 'Vyber dvě různé vlastnosti.',
  'Modifier': 'Modifikátor',
  'Selected': 'Vybráno',
  'MAX': 'MAX',
  'Scores stop at 20. Your roll bonus changes when you reach the next even score.':
    'Vlastnost může mít nejvýše 20 bodů. Bonus k hodům se změní až po dosažení další sudé hodnoty.',
  'Melee force': 'Boj zblízka',
  'Agility and reflexes': 'Obratnost a reflexy',
  'Health and endurance': 'Zdraví a výdrž',
  Knowledge: 'Vědomosti',
  'Perception and will': 'Vnímání a vůle',
  'Social influence': 'Osobní vliv',
  'Apply growth': 'Potvrdit růst',
  'Saving choice…': 'Ukládám volbu…',
  '{ability}, score {score}, modifier {modifier}': '{ability}, hodnota {score}, modifikátor {modifier}',
  '{ability} increased from {before} ({beforeModifier}) to {after} ({afterModifier}).':
    '{ability} se zvýšila z {before} ({beforeModifier}) na {after} ({afterModifier}).',
  'Constitution increased maximum and current HP by {amount}.':
    'Odolnost zvýšila maximum i aktuální životy o {amount}.',
  'Defense changed from {before} to {after}.': 'Obrana se změnila z {before} na {after}.',
  'DEFEAT': 'PORÁŽKA',
  'HARDCORE — PERMANENT DEFEAT': 'HARDCORE — TRVALÁ PORÁŽKA',
  'Your story ends here': 'Tady tvůj příběh končí.',
  '{name} fought for {turns} turns before falling. In Hardcore mode, there is no return.':
    'Hrdina {name} padl po {turns} tazích. V režimu Hardcore není návratu.',
  'Final level: {level}': 'Konečná úroveň: {level}',
  'Gold carried: {gold} gp': 'Zlato u sebe: {gold} zl',
  'Chapter One: completed': 'Kapitola 1: dokončena',
  'Share death card': 'Sdílet kartu porážky',
  'Share run result': 'Sdílet výsledek výpravy',
  'Start a new hero': 'Začít s novým hrdinou',
  'You have been defeated': 'Byl jsi poražen',
  'You blacked out and woke at the last safe refuge.': 'Upadl jsi do tmy a probudil ses v posledním bezpečném úkrytu.',
  'Maximum HP increased by {amount}.': 'Maximální životy se zvýšily o {amount}.',
  'New abilities: {list}.': 'Nové schopnosti: {list}.',
  'How the new abilities work': 'Jak nové schopnosti fungují',
  'Not modeled in this alpha: {list}.': 'V této alfě bez modelu: {list}.',
  'Arcane Tradition': 'Tradice magie',
  'Coming later: {list}.': 'Připravuje se: {list}.',
  'Sprint': 'Sprint',
  'Action: gain {distance} more movement this turn.':
    'Akce: získáš dalších {distance} pohybu v tomto tahu.',
  'Spell slots: {summary}.': 'Kouzelné sloty: {summary}.',
  'New spells learned or prepared: {list}.': 'Nová naučená nebo připravená kouzla: {list}.',
  'New spells added to your spellbook: {list}.': 'Nová kouzla přidaná do tvé knihy kouzel: {list}.',
  'New spells prepared: {list}.': 'Nově připravená kouzla: {list}.',
  'New spells learned: {list}.': 'Nově naučená kouzla: {list}.',
  'Divine Intervention': 'Božský zásah',
  'Death Ward': 'Ochrana před smrtí',
  'The first drop to 0 HP leaves you at 1 HP, then the ward ends.': 'První pád na 0 životů tě nechá na 1 životě a ochrana skončí.',
  'Action: call for divine aid. Success restores you to full HP and turns a current undead foe.':
    'Akce: požádej o božskou pomoc. Úspěch tě vyléčí na plné životy a zažene současného nemrtvého protivníka.',
  'Action Surge': 'Příval akce',
  'Take one additional action this turn (once per short rest).':
    'Proveď jednu další akci v tomto tahu (jednou za krátký odpočinek).',
  'Cunning Action': 'Lestný tah',
  'Bonus action: Hide (combat)': 'Bonusová akce: Schovat se (v boji)',
  'Spent until short rest': 'Vyčerpáno do krátkého odpočinku',
  Share: 'Sdílet',
  'Earlier story': 'Dřívější děj',
  'Copied to clipboard': 'Zkopírováno do schránky',
  'Sharing is not available in this browser': 'Sdílení v tomto prohlížeči není k dispozici',
  'Opening share…': 'Otevírám sdílení…',
  'View item details': 'Zobrazit detail předmětu',
  'Healing potion': 'Léčivý lektvar',
  'Healing potion: drink to restore 2d4+2 HP (one use).': 'Léčivý lektvar: po vypití obnovíš 2d4+2 ŽP (jednorázově).',
  'Shortsword +1': 'Krátký meč +1',
  'Shortsword +1: +1 to attack rolls. 1d6 piercing damage (finesse).': 'Krátký meč +1: +1 k hodům na útok. 1d6 bodného poškození (obratnost).',
  Shortsword: 'Krátký meč',
  Scimitar: 'Šavle',
  'The bandit\'s one-handed blade. 1d6 slashing. Spare gear you can dismantle.':
    'Jednoruční čepel bandity. 1d6 sečného poškození. Volná výbava — můžeš ji rozebrat.',
  'Shortsword: One-handed blade. 1d6 piercing damage; martial characters fight with full proficiency.':
    'Krátký meč: jednoruční čepel, 1d6 bodného poškození; bojovníci ji ovládají s plnou zručností.',
  'One-handed blade. 1d6 piercing damage; martial characters fight with full proficiency.':
    'Jednoruční čepel, 1d6 bodného poškození; bojovníci ji ovládají s plnou zručností.',
  'Ranged weapon': 'Střelná zbraň',
  Longbow: 'Dlouhý luk',
  'Ranged weapon. Uses Dexterity for attack and damage.': 'Střelná zbraň. Útok i poškození z obratnosti.',
  Dagger: 'Dýka',
  'Light blade. 1d4 piercing; finesse and throwable.': 'Lehká čepel, 1d4 bodné, obratnost, hoditelná.',
  Mace: 'Palcát',
  'Simple bludgeon. 1d6 bludgeoning damage.': 'Jednoduchá tupá zbraň, 1d6 drtivého poškození.',
  'Shrine bell': 'Chrámový zvon',
  'A stolen shrine bell. Caldus at the Shrine of the Forgotten will reward its return.':
    'Ukradený chrámový zvon. Caldus ve Svatyni zapomenutých odmění jeho návrat.',
  'Muted brass dust': 'Ztlumený mosazný prach',
  'Use for advantage on your next Stealth check — one quiet crossing.':
    'Použij pro výhodu při příštím hodu na Nenápadnost — jedno tiché přejití.',
  'Spark residue': 'Jiskrový zbytek',
  'One spark residue and one green shard can imbue a weapon you already carry.':
    'Jeden jiskrový zbytek a jeden zelený střep mohou očarovat zbraň, kterou už neseš.',
  'Shrine goods ledger': 'Účetní kniha svatynního zboží',
  'Bandit proof of stolen shrine goods. Nib or Caldus can still use these pages.':
    'Banditský doklad o ukradeném svatynním zboží. Nib nebo Caldus s těmito stránkami ještě mohou pracovat.',
  'Green shard': 'Zelený střep',
  'Found in the captain\'s stash or crafted from spare gear. Five green shards fuse into a catalog item; one green shard and spark residue can imbue a weapon you already carry.':
    'Nalezený v kapitánově skrýši nebo vyrobený z náhradní výbavy. Pět zelených střepů složí katalogový předmět; jeden zelený střep a jiskrový zbytek mohou očarovat zbraň, kterou už neseš.',
  'Adventuring gear': 'Dobrodružná výbava',
  'Worn gear that shapes your look in the story. Armor class comes from class and stats.':
    'Oblečení, které formuje příběh. Třída obrany vychází z povolání a atributu.',
  'Equipment carried on the road. Details may unfold as the story progresses.':
    'Výbava na cestě. Detaily se mohou ukázat v příběhu.',
  'Shield or buckler. Extra protection when equipped.': 'Štít nebo pavéza — další ochrana, když je vybaven.',
  'Condition': 'Stav',
  'Invisible': 'Neviditelný',
  'Concentration': 'Koncentrace',
  'Mage Armor active': 'Mage Armor aktivní',
  'attack & save bonus': 'k útokům a záchranným hodům',
  'next save': 'k příštímu záchrannému hodu',
  'paralyzed': 'Paralýza',
  'dazed': 'Omámení',
  'The Silent Guardian': 'Tichý strážce',
  'The Bell Chorus': 'Sbor zvonů',
  'disadvantage_next_attack': 'Nevýhoda na další útok',
  'Foe within 5 ft — ranged attack at disadvantage': 'Nevýhoda: nepřítel je těsně u tebe.',
  'Heavy weapon — disadvantage for Small creatures': 'Těžká zbraň – nevýhoda pro malé postavy.',
  'Long range — disadvantage on attack': 'Dlouhý dostřel – útok s nevýhodou.',
  'Spell slots power casting for spellcaster classes. They are separate from Adventure Mana, which pays only for story turns.': 'Kouzelné sloty pohánějí sesílání u sesílačích povolání. Jsou oddělené od dobrodružné many, které platí pouze za herní tahy.',
  'None': 'Žádné',
  'Cast a spell': 'Seslat kouzlo',
  'Choose a known or prepared spell': 'Vyber naučené nebo připravené kouzlo',
  'Cantrips': 'Triky',
  'Leveled spells': 'Kouzla vyšší úrovně',
  'Level 1 spells': 'Kouzla 1. úrovně',
  'This spell has no modeled effect yet. It will not be sent and no spell slot will be spent.': 'Toto kouzlo zatím nemá herní efekt. Nebude odesláno a žádný slot se nespotřebuje.',
  'Spell rejected, effect not yet modeled': 'Kouzlo bylo odmítnuto, jeho efekt zatím není implementován',
  'Your wizard training does not include heavy armor.': 'Tvé čarodějné výcvik nezahrnuje těžkou zbroj.',
  'You are not proficient with shields.': 'Nejsi vyškolen na štíty.',
  'Adventure journal': 'Dobrodružný deník',
  'The cellar waits in silence. Describe what you try — explore, talk, attack, flee or rest.': 'Sklep mlčky čeká. Napiš, co zkusíš — průzkum, rozhovor, útok, útěk nebo odpočinek.',
  'This place waits in silence. Describe what you try — explore, talk, attack, flee or rest.': 'Toto místo čeká v tichu. Napiš, co zkusíš — průzkum, rozhovor, útok, útěk nebo odpočinek.',
  'The built-in offline storyteller is narrating this turn (Lite tier or fallback).':
    'Tento tah popisuje vestavěný vypravěč (Lite, zdarma).',
  'Open full journal': 'Otevřít celý deník',
  'This turn used the backup storyteller. No credits were charged.':
    'Tento tah popsal záložní vypravěč. Žádné kredity se neodečetly.',
  'Adventure style moved': 'Styl dobrodružství přesunut',
  'Difficulty, tone, and humor now live under Settings → Campaign mood and tone.':
    'Obtížnost, tón a humor teď najdeš v Nastavení → Styl dobrodružství.',
  'ADVENTURE STYLE': 'STYL DOBRODRUŽSTVÍ',
  'Difficulty, tone, and humor apply to this character only.':
    'Nastavení platí jen pro tuto postavu.',
  'Normal paid narration needs an external provider on the server. This build uses Lite (free offline storyteller) only.':
    'Placená úroveň Normal vyžaduje na serveru externího providera. Tato verze používá jen Lite (zdarma, vestavěný vypravěč).',
  'This closed beta build uses the Lite storyteller only. Paid narration tiers are not selectable.':
    'Tato closed beta používá jen vypravěče Lite. Placené úrovně vypravěče nejdou vybrat.',
  'Lite always uses the built-in offline storyteller for free. Paid narration tiers are not available in this closed beta build.':
    'Vypravěč Lite je vestavěný offline vypravěč zdarma. V této closed betě nejsou dostupné placené úrovně.',
  'Pro tier is disabled in this beta.': 'Úroveň Pro je v této betě vypnutá.',
  'The narrator is shaping the moment…': 'Vypravěč právě popisuje, co se děje…',
  'Look around': 'Rozhlédnout se',
  'Rest': 'Odpočinout si',
  'Short rest': 'Krátký odpočinek',
  'Long rest': 'Dlouhý odpočinek',
  'You are hurt — take a short rest here, or a long rest at a safe refuge.':
    'Jsi zraněný — dopřej si zde krátký odpočinek, nebo dlouhý odpočinek v bezpečném útočišti.',
  'You are hurt — take a long rest here to recover fully.':
    'Jsi zraněný — dopřej si zde dlouhý odpočinek a obnov se plně.',
  'You are hurt — retreat to the Cellar, shrine, or market before pressing on.':
    'Jsi zraněný — stáhni se do sklepa, svatyně nebo na trh, než půjdeš dál.',
  'Try to escape': 'Pokusit se o útěk',
  'Recover your strength': 'Naber sily',
  'Study the fresh tracks': 'Prozkoumat čerstvé stopy',
  'Study the wet footprints': 'Prozkoumat mokré stopy',
  'Study the brass token in the silt': 'Prozkoumat mosazný žeton v bahně',
  'Brass token stamped with a broken moon': 'Mosazný žeton s pečetí zlomeného měsíce',
  'Ask Mara about the brass token': 'Zeptat se Mary na mosazný žeton',
  'Follow the broken-moon mark toward the Market': 'Sledovat pečeť zlomeného měsíce k Tržišti',
  'Reach the Goblin Market via the Shrine': 'Dojít na Gobliní trh přes Svatyni',
  'Confront Nib with the broken-moon token': 'Konfrontovat Niba žetonem zlomeného měsíce',
  'Study the toll carving on the wall': 'Prozkoumat rytinu mýta na stěně',
  "Ask Caldus about the Warden's tolls": 'Zeptat se Calduse na mýto Strážce',
  'Ask Caldus about the vault shrine tag': 'Zeptat se Calduse na štítek z Komnaty',
  'Follow the vault tag charge to Nib': 'Sledovat štítek z Komnaty k Nibovi',
  'Return to the Vault for unfinished prep': 'Vrátit se do Komnaty kvůli nedokončené přípravě',
  'Catch your breath with Second Wind': 'Chyť druhý dech (Second Wind)',
  'Heal yourself with Cure Wounds': 'Vyléč se kouzlem Léčení ran',
  'Brace with Mage Armor': 'Zpevni se Mágovou zbrojí',
  'Bind your wounds (short rest)': 'Ošetři rány (krátký odpočinek)',
  'Study the claw marks on the lid': 'Prozkoumat škrábance na víku',
  'Cracked sarcophagus with claw-scarred lid': 'Popraskaný sarkofág s víkem poškrábaným zevnitř',
  'Study the wet tracks': 'Prozkoumat mokré stopy',
  'Survey the camp': 'Prozkoumat tábor',
  'Study the hanging bells': 'Prostudovat visící zvony',
  'Study the pit rim': 'Prozkoumat okraj jámy',
  'Pit rim': 'Okraj jámy',
  'Lingering on the rim may draw the Warden upward.':
    'Zůstávat na okraji může přivábit Strážce nahoru.',
  'Chalk scrapes mark a frantic route down the pit rim.':
    'Škrábance křídou značí zběsilou cestu po okraji jámy.',
  'Below, shackled bells rattle as the Warden stirs.':
    'Dole řinčí spoutané zvony, jak se Strážce hýbe.',
  'Chalk scrapes mark a frantic route down the pit rim — the freed vault scribe passed this way.':
    'Škrábance křídou značí zběsilou cestu po okraji jámy — tudy prošel osvobozený písař z komnaty.',
  'Study the current': 'Prozkoumat proud',
  'Mossy ford': 'Mechovitý brod',
  'A wrong step on the ford may dunk you into the black water.':
    'Špatný krok na brodu tě může ponořit do černé vody.',
  'Black water whispers past echoing stone; the current tugs at your boots.':
    'Černá voda šeptá kolem ozvěnovitého kamene; proud ti tahá za boty.',
  'Moss slick stones mark a ford toward the crypt.':
    'Kameny kluzké od mechu značí brod směrem ke kryptě.',
  'Study the collapsed biers': 'Prozkoumat zřícené márnice',
  'Collapsed bier': 'Zřícená márnice',
  'Disturbing the biers may choke the chamber with bone dust.':
    'Rušení márnic může zaplnit komnatu kostním prachem.',
  'Collapsed biers and cracked skulls remember a burial rite gone wrong.':
    'Zřícené márnice a popraskané lebky pamatují pohřební rituál, který se zvrtl.',
  'Collapsed biers lean toward the vault route.':
    'Zřícené márnice se naklánějí k cestě do komnaty.',
  'Cold draft from the unlocked echo chamber stirs bone dust across the floor.':
    'Studený průvan z odemčené ozvěnové síně víří kostní prach po podlaze.',
  'Inspect the stone panel': 'Prohlédnout kamennou desku',
  'Force open the stone panel': 'Otevřít desku silou',
  'Force the stone panel': 'Vynutit otevření kamenné desky',
  'Work the panel mechanism': 'Uvolnit mechanismus desky',
  'Open the panel with Mage Hand': 'Otevřít desku kouzlem Mágova ruka',
  'Open the panel with Guidance': 'Otevřít desku Vedením',
  "Pick the panel with thieves' tools": 'Vypáčit desku zlodějským nářadím',
  'Survey for the hidden tracks': 'Prohledat okolí a najít skryté stopy',
  'Your spent approaches are not the end — survey the cellar until you learn how the hidden tracks open the panel.':
    'Vyčerpané postupy nejsou konec — prozkoumej sklep, dokud nezjistíš, jak skryté stopy otevřou desku.',
  'Athletics DC 14. A miss spends this approach; forcing it may attract a threat on your next explore.':
    'Atletika SO 14. Neúspěch vyčerpá tento postup; hluk může při příštím průzkumu přilákat hrozbu.',
  'Dexterity DC 12. A miss spends this approach; success opens the panel quietly.':
    'Obratnost SO 12. Neúspěch vyčerpá tento postup; při úspěchu deska tiše povolí.',
  'Mage Hand grants advantage on Dexterity DC 12. A miss spends this approach; success is quiet.':
    'Mágova ruka dává výhodu při hodu na obratnost proti SO 12. Při úspěchu deska tiše povolí. Pokus nelze opakovat.',
  'Guidance adds 1d4 to Dexterity DC 12. A miss spends this approach; success is quiet.':
    'Vedení přidá 1k4 k Obratnosti SO 12. Neúspěch vyčerpá tento postup; úspěch zůstane tichý.',
  "Sleight of Hand DC 12 with thieves' tools. A miss spends this approach; success is quiet.":
    'Obratnost rukou proti SO 12 se zlodějským nářadím. Při úspěchu deska tiše povolí. Pokus nelze opakovat.',
  'Recall how the tracks line up — no roll required.':
    'Vzpomeň si, jak stopy zapadají — bez hodu.',
  'One try per approach. A miss spends this approach; noise may draw a threat. Survey to find a way in without a roll.':
    'Každý postup můžeš zkusit jednou. Neúspěch ho vyčerpá; hluk může přilákat hrozbu. Průzkum odhalí cestu bez hodu.',
  'One try per approach. A miss spends this approach; noise may draw a threat. The tracks show a way in without a roll.':
    'Každý postup můžeš zkusit jednou. Neúspěch ho vyčerpá; hluk může přilákat hrozbu. Stopy ukazují cestu bez hodu.',
  'Secure the ferry chain with Guidance': 'Zajistit přívozní řetěz Vedením',
  'Balance the ferry chain with Guidance': 'Přejít přívozní řetěz Vedením',
  'Reveal the stalker with Light': 'Odhalit pronásledovatele Světlem',
  "Follow the stalker's trail toward the shrine": 'Sledovat stopu otravce ke svatyni',
  'Light grants Perception advantage DC 13 — mark the shrine trail; failure rattles without spray damage.':
    'Světlo dává výhodu k Vnímání ST 13 — označí stopu ke svatyni; neúspěch tě vyleká bez postřikového poškození.',
  'Light grants Perception advantage DC 13 on the flooded stalker; listening for the stalker triggers a DEX save DC 13 (1d4 on failure).':
    'Světlo dává výhodu k Vnímání ST 13 proti zatopenému otravci; poslechnutí otravce vyvolá záchranný hod na Obratnost ST 13 (1k4 při neúspěchu).',
  'reveal the waterway stalker with Light': 'Odhalit vodního otravce Světlem',
  "Force the prisoner's chains": 'Vynutit vězňovy řetězy',
  'Broken chains hang where you wrenched the captive free — the vault still rings from that noise.':
    'Zlomené řetězy visí tam, kde jsi vězně vytrhl silou — trezor z toho hluku ještě zní.',
  "That noisy free left the Bell Warden's round-one reaction intact — press the pit carefully.":
    'To hlučné osvobození nechalo Strážci zvonů reakci v prvním kole — do jámy jdi opatrně.',
  "When you mention wrenching the chained scribe free, he nods — mercy still, but he warns the vault heard that yank, so the Warden keeps its first-strike reaction.":
    'Když zmíníš, že jsi písaře z řetězů vyrval silou, kývne — milosrdenství ano, ale varuje, že trezor ten tah slyšel, takže Strážce si nechá reakci na první úder.',
  "You wrenched the scribe free — they fled, but the vault noise means the Bell Warden still has its reaction in round one.":
    'Písaře jsi vyrval silou — uprchl, ale hluk trezoru znamená, že Strážce zvonů si v prvním kole reakci nechá.',
  'Use the tracks to open the panel': 'Použít stopy k otevření desky',
  'Take the hidden passage to the corridor': 'Vejít skrytým průchodem do chodby',
  'Use the hidden tracks': 'Použít skryté stopy',
  'The hidden tracks show how to open the stone panel without another roll. Use them, then take the passage to the Sunken Corridor.':
    'Skryté stopy ukazují, jak otevřít kamennou desku bez dalšího hodu. Použij je a pak projdi do Potopené chodby.',
  'Open the stone panel': 'Otevřít kamennou desku',
  'The stone panel is marked. Choose a remaining approach to open it; if every roll is spent, survey the cellar for hidden tracks.':
    'Kamenná deska je označená. Zvol zbývající způsob otevření; pokud vyčerpáš všechny hody, prozkoumej sklep a najdi skryté stopy.',
  'Search for more clues': 'Hledat další stopy',
  'Search the area': 'Prohledat okolí',
  'Travel to The Sunken Corridor': 'Cesta do Potopené chodby',
  'Travel to Sunken Corridor': 'Cesta do Potopené chodby',
  'The stone panel is still sealed. Open the hidden passage before entering the Sunken Corridor.':
    'Kamenná deska je stále zapečetěná. Otevři skrytý průchod, než vstoupíš do Potopené chodby.',
  'Travel to The Shrine of the Forgotten': 'Cesta ke Svatyni zapomenutých',
  'Travel to Shrine of the Forgotten': 'Cesta ke Svatyni zapomenutých',
  'Travel to The Goblin Market': 'Cesta na Gobliní trh',
  'Travel to Goblin Market': 'Cesta na Gobliní trh',
  'Travel to the Bandit Camp via the Goblin Market': 'Cesta do Tábora loupežníků přes Gobliní trh',
  'Travel to The Whispering Cellar': 'Cesta do Šeptajícího sklepa',
  'Travel to Whispering Cellar': 'Cesta do Šeptajícího sklepa',
  'Travel to The Forgotten Crypt': 'Cesta do Zapomenuté krypty',
  'Travel to Forgotten Crypt': 'Cesta do Zapomenuté krypty',
  'Travel to The Underground River': 'Cesta k Podzemní řece',
  'Travel to the Underground River': 'Vydat se k Podzemní řece',
  'Travel to Underground River': 'Cesta k Podzemní řece',
  'Travel to the Moonbroken Landing': 'Cesta do Přístaviště zlomeného měsíce',
  'Travel to The Moonbroken Landing': 'Cesta do Přístaviště zlomeného měsíce',
  'Travel toward Moonbroken Landing via Goblin Market': 'Cesta k Přístavišti zlomeného měsíce přes Gobliní trh',
  'Travel to Moonbroken Landing': 'Cesta do Přístaviště zlomeného měsíce',
  'Travel to the Soft Ledger Cut': 'Cesta do Výřezu měkké účetní knihy',
  'Travel to The Soft Ledger Cut': 'Cesta do Výřezu měkké účetní knihy',
  'Travel to Soft Ledger Cut': 'Cesta do Výřezu měkké účetní knihy',
  'Travel to the Broken Moon Wharf': 'Cesta na Molo zlomeného měsíce',
  'Travel to The Broken Moon Wharf': 'Cesta na Molo zlomeného měsíce',
  'Travel to the Broken Moon Wharf via Goblin Market': 'Cesta na Molo zlomeného měsíce přes Gobliní trh',
  'Carry the crate-seal proof to Caldus and close this pier lead at the shrine.':
    'Odnes důkaz z pečetí beden Caldusovi a uzavři tuto stopu mola ve svatyni.',
  'Return to the landing if you need the toll road or its market courier aftermath.':
    'Vrať se na přístaviště, pokud potřebuješ mýtnou cestu nebo její tržní následky.',
  "Return to Nib's market fence for the courier, ledger, or next route.":
    'Vrať se k Nibovu tržnímu plotu za kurýrem, účetní knihou nebo další cestou.',
  'Travel to Broken Moon Wharf': 'Cesta na Molo zlomeného měsíce',
  'Travel to the North Brass Yard': 'Cesta na Severní mosazný dvůr',
  'Travel to North Brass Yard': 'Cesta na Severní mosazný dvůr',
  'Travel to The North Brass Yard': 'Cesta na Severní mosazný dvůr',
  'The vault tag charge is accepted — ask Nib about the shrine bell at the Market.':
    'Poplatek na štítku trezoru je uznaný — zeptej se Niba na chrámový zvon na trhu.',
  "The green hand fence brand points at Nib's stalls — confront him there.":
    'Značka překupnického plotu Zelené ruky ukazuje na Nibovy stánky — konfrontuj ho tam.',
  'Reach the Broken Moon Wharf': 'Dojít na Molo zlomeného měsíce',
  'Follow Soft Ledger scrap to the last Green Hand pier crate.':
    'Sleduj útržek z Výřezu měkké účetní knihy k poslední bedně Zelené ruky na molu.',
  'Reach the Forgotten Crypt via the Sunken Corridor and Underground River.':
    'Dojdi do Zapomenuté krypty přes Potopenou chodbu a Podzemní řeku.',
  'Reach the silt crate via corridor or crypt routes.':
    'Dojdi k bedně v nánosu cestou přes chodbu nebo kryptu.',
  'Follow the Green Hand road past the market to silence false tolls.':
    'Sleduj cestu Zelené ruky za trhem a umlč falešná mýta.',
  "Reach Rell's false toll pier.": 'Dojdi k Rellovu molu s falešným mýtem.',
  'Follow the courier tip under the market stalls.':
    'Sleduj kurýrův tip pod tržními stánky.',
  'Reach the last Green Hand pier crate after Vex.':
    'Dojdi po Vexovi k poslední bedně Zelené ruky na molu.',
  'Settle how the Green Hand pier quiet echoes at the bandit tents.':
    'Urovnej, jak ticho z mola Zelené ruky dozní u banditských stanů.',
  'The river has no market gate — go to the shrine, then the Sunken Corridor, then the silt scavengers.':
    'Řeka nemá tržní bránu — jdi do svatyně, pak Potopenou chodbou ke sběračům v nánosu.',
  'Caldus already hears the outcome — visit for pilgrim tone and shrine rest.':
    'Caldus už výsledek slyší — navštiv ho kvůli poutnickému tónu a odpočinku ve svatyni.',
  "Nib's potion counter should honor the Soft Ledger hush you bought at the crossing.":
    'Nibův pult s lektvary by měl respektovat ticho z Výřezu měkké účetní knihy, které sis koupil u přechodu.',
  'Reach the Echo Ward haunt beyond the river tunnel.':
    'Dojdi k přízraku Ozvěnové stráže za říčním tunelem.',
  'Leave the spent crypt for the Underground River — return through the river tunnel to the Sunken Corridor, where Mara can name the deeper silt-heart pulse.':
    'Opusť vyhaslou kryptu a vydej se k Podzemní řece — říčním tunelem se vrať do Potopené chodby, kde Mara pojmenuje hlubší tep srdce nánosu.',
  'Return through the river tunnel to the Sunken Corridor and ask Mara about the deeper silt-heart pulse before you chase another river lead.':
    'Vrať se říčním tunelem do Potopené chodby a zeptej se Mary na hlubší tep srdce nánosu, než budeš hledat další říční stopu.',
  'Report how the silt breach slept — Caldus closes the claw rumor in the pilgrim ledger.':
    'Řekni, jak průlom v nánosu usnul — Caldus uzavře pověst o drápech v poutnické knize.',
  'Return to the ledger for the next Green Hand lead or report your proof at the shrine.':
    'Vrať se k účetní knize pro další stopu Zelené ruky, nebo podej důkaz ve svatyni.',
  'Read the soft-bound ledger': 'Přečíst měkkou vázanou účetní knihu',
  'Travel to The North Brass Yard. Negotiate with Vex, buy hush, investigate for Caldus, or fight — bandit mercy, altar heat, and toll path change DCs, prices, and ambush risk.':
    'Vydej se na Severní mosazný dvůr. Vyjednávej s Vexem, kup mlčení, vyšetřuj pro Calduse, nebo bojuj — milosrdenství banditů, úcta k oltáři a cesta přes mýto mění SO, ceny i riziko přepadení.',
  'Vex hides north brass manifests behind stacked bells at the yard. Negotiate with him, buy hush, investigate for Caldus, or fight — bandit mercy, altar heat, and toll path change DCs, prices, and ambush risk.':
    'Vex ukrývá severní mosazné manifesty za naskládanými zvony na dvoře. Vyjednávej s ním, kup mlčení, vyšetřuj pro Calduse, nebo bojuj — milosrdenství banditů, úcta k oltáři a cesta přes mýto mění SO, ceny i riziko přepadení.',
  "Vex's yard is quiet — return to Caldus or the Soft Ledger for the Broken Moon Wharf tip.":
    'Vexův dvůr ztichl — vrať se ke Caldusovi nebo do Výřezu měkké účetní knihy pro tip k molu zlomeného měsíce.',
  'You copied the broken-moon crate seals — report to Caldus at the Shrine of the Forgotten.':
    'Opsal jsi pečetě beden s rozlomeným měsícem — podej zprávu Caldusovi ve Svatyni zapomenutých.',
  'Travel to The Broken Moon Wharf. Negotiate with Sera, buy hush, investigate seals, or fight — how you ended Vex changes DCs, prices, and ambush risk.':
    'Vydej se na Molo zlomeného měsíce. Vyjednávej se Serou, kup mlčení, prozkoumej pečetě, nebo bojuj — způsob, jakým jsi skončil s Vexem, mění SO, ceny i riziko přepadení.',
  'The pier is quiet — return to the market or Bandit Camp; runners already whisper about missing brass.':
    'Molo ztichlo — vrať se na trh nebo do Tábora banditů; běžci už šeptají o chybějící mosazi.',
  "Travel to The Bandit Camp. Cut a deal, pay camp heat, or fight the captain's second — camp mercy and pier steel change DCs, prices, and ambush risk.":
    'Vydej se do Tábora banditů. Uzavři dohodu, zaplať táborové výpalné, nebo bojuj se zástupcem kapitána — milosrdenství tábora a ocel z mola mění SO, ceny i riziko přepadení.',
  'Camp heat is settled — scrap still names brass washing The Underground River.':
    'Táborové napětí je vyřešené — útržek stále ukazuje na mosaz, která se smývá v Podzemní řece.',
  'You recovered silt-stained seals — report to Caldus at the Shrine of the Forgotten.':
    'Získal jsi pečetě potřísněné nánosem — podej zprávu Caldusovi ve Svatyni zapomenutých.',
  'Travel to The Underground River. Bargain, buy scavengers off, recover seals for Caldus, or fight — ferry chain and pier steel change DCs, prices, and ambush risk.':
    'Vydej se k Podzemní řece. Smlouvej, vyplať sběrače, získej pečetě pro Calduse, nebo bojuj — přívozní řetěz a ocel z mola mění SO, ceny i riziko přepadení.',
  'Return to the Shrine of the Forgotten. Caldus settles lasting market and shrine consequences from quiet vs steel — then names the Echo Ward, not another brass ledger.':
    'Vrať se do Svatyně zapomenutých. Caldus uzavře trvalé následky tiché či ocelové cesty na trhu a ve svatyni — pak pojmenuje Ozvěnovou stráž, ne další mosaznou knihu.',
  'Travel to Bandit Camp': 'Cesta do Tábora loupežníků',
  'Travel to The Bandit Camp': 'Cesta do Tábora loupežníků',
  'Travel to The Goblin Market — healing potions should run 5 gp softer while the crossing hush rides your Soft Ledger mark.':
    'Vydej se na Gobliní trh — léčivé lektvary by měly stát o 5 zl méně, dokud na tobě spočívá ticho přechodu ze značky měkké účetní knihy.',
  "In the Sunken Corridor, ask Mara about the pilgrim pier — her chalk ferry tip softens the river chain when you cross again.":
    'V Potopené chodbě se zeptej Mary na poutní molo — její tip s křídou z přívozu ulehčí řetěz, až budeš znovu přecházet.',
  'Your road earned a rank — on Play, choose an ability score improvement before the next serious fight.':
    'Tvoje cesta ti vynesla hodnost — na obrazovce Hra zvol zvýšení vlastnosti, než přijde další vážný boj.',
  'Your rogue training deepened — on Play, pick two proficient skills that do not already double your proficiency bonus.':
    'Tvůj tulácký výcvik se prohloubil — na obrazovce Hra vyber dvě dovednosti, ve kterých jsi zběhlý a které ještě nemají dvojnásobný bonus odbornosti.',
  'Your wizard training opened a new page — on Play, choose two offered spells for your spellbook before taking another turn.':
    'Tvůj čarodějův výcvik otevřel novou stránku — na obrazovce Hra vyber dvě nabídnutá kouzla do knihy, než provedeš další tah.',
  'You traded the ledger to Nib — Caldus has no pages to study. Optional vault prep still waits in the Vault of Echoes.':
    'Vyměnil jsi účetní knihu s Nibem — Caldus nemá stránky ke studiu. V Komnatě ozvěn stále čeká nepovinná příprava.',
  'Travel to the Bandit Camp fallout': 'Cesta do Tábora loupežníků — dopady',
  'Cut a Green Hand brass deal': 'Uzavřít dohodu o mosazi Zelené ruky',
  'Pay camp heat gold': 'Zaplatit táborové výpalné',
  "Attack the captain's second": 'Zaútočit na zástupce kapitána',
  'Bargain with brass scavengers': 'Smlouvat se sběrači mosazi',
  'Buy scavengers off': 'Vyplatit sběrače',
  'Recover silt seals for Caldus': 'Získat pečetě z nánosu pro Calduse',
  'Attack the scavengers': 'Zaútočit na sběrače',
  'Take seals to Caldus': 'Odnést pečetě Caldusovi',
  'Set out for the Echo Ward (corridor)': 'Vyrazit k Ozvěnové stráži chodbou',
  'Take the river route toward the Echo Ward': 'Vydat se říční cestou k Ozvěnové stráži',
  'Cross to the Forgotten Crypt': 'Přejít do Zapomenuté krypty',
  'Follow the deeper pulse to the Underground River': 'Sledovat hlubší tep k Podzemní řece',
  'Show Caldus the river silt seals': 'Ukázat Caldusovi pečetě z říčního nánosu',
  'Show Caldus the broken-moon crate seals': 'Ukázat Caldusovi pečeti beden zlomeného měsíce',
  'Travel toward the Underground River': 'Směr k Podzemní řece',
  'Reach the Underground River via the shrine': 'K Podzemní řece přes svatyni',
  'Return to the Goblin Market': 'Zpět na Gobliní trh',
  'Seek the Green Hand courier': 'Najít kurýra Zelené ruky',
  'Press the Soft Ledger for the north brass route. How you silenced Rell changes what the pages give you.':
    'Prohledej Výřez měkké účetní knihy kvůli severní trase mosazi. To, jak jsi umlčel Rella, mění to, co stránky prozradí.',
  'From the shrine, descend into the Vault of Echoes — Caldus warned of danger. Survive the first descent and grow strong enough (at least level 3) before the Bell Warden.':
    'Ze svatyně sestup do Komnaty ozvěn — Caldus varoval před nebezpečím. Přežij první sestup a zesil alespoň na 3. úroveň před Zvonovým strážcem.',
  'After reporting the Warden, ask Caldus what still stirs — he names false tolls at the Moonbroken Landing.':
    'Po oznámení pádu Strážce se zeptej Calduse, co ještě neustalo — pojmenuje falešná mýta na Přístavišti zlomeného měsíce.',
  'Travel past the Goblin Market to the Moonbroken Landing. Persuade Rell, pay the toll, or cut the rope in a fight.':
    'Projdi za Gobliní trh na Přístaviště zlomeného měsíce. Přemluv Rella, zaplať mýto, nebo v boji přeřízni lano.',
  'After the toll, seek the Green Hand courier at the Goblin Market — the Soft Ledger Cut opens from their tip.':
    'Po mýtu hledej kurýra Zelené ruky na Gobliním trhu — jeho tip otevře Výřez měkké účetní knihy.',
  'Travel to The North Brass Yard. Negotiate, buy hush, investigate for Caldus, or fight — Chapter One debts change the yard.':
    'Cestuj do Severního mosazného dvora. Smlouvej, kup mlčení, pátrej pro Calduse, nebo bojuj — dluhy z první kapitoly mění poměry na dvoře.',
  'After Vex, Soft Ledger scrap names The Broken Moon Wharf — the last shrine-brass crate under a broken moon.':
    'Po Vexovi útržek z Výřezu měkké účetní knihy pojmenuje Přístaviště zlomeného měsíce — poslední bednu se svatynním mosazným kovem pod zlomeným měsícem.',
  'At the Broken Moon Wharf negotiate with Sera, buy hush, investigate seals for Caldus, or fight — your Vex path changes the pier.':
    'Na Přístavišti zlomeného měsíce smlouvej se Serou, kup mlčení, prozkoumej pečetě pro Calduse, nebo bojuj — tvoje cesta přes Vexe mění molo.',
  'After the pier goes quiet, camp runners want a cut of the Green Hand brass that used to move through their tents.':
    'Až molo ztichne, táboroví běžci chtějí podíl z mosazi Zelené ruky, která dřív procházela jejich stany.',
  "At the Bandit Camp cut a deal, pay camp heat, or fight the captain's second — Ch1 mercy and pier steel change the tents.":
    'V Táboře loupežníků uzavři dohodu, zaplať táborové výpalné, nebo bojuj s kapitánovým zástupcem — milost z první kapitoly a ocel z mola mění stany.',
  'After the camp settles, scrap names Green Hand brass still washing The Underground River.':
    'Po uklidnění tábora útržek pojmenuje mosaz Zelené ruky, která se stále valí Podzemní řekou.',
  'At the Underground River bargain, buy scavengers off, recover seals for Caldus, or fight — ferry chain and steel paths change the bank.':
    'U Podzemní řeky smlouvej, vyplať sběrače, získej pečetě pro Calduse, nebo bojuj — přívozní řetěz a ocelové cesty mění břeh.',
  'Return to the shrine. Caldus settles lasting consequences from how you walked the brass road — then names a different conflict.':
    'Vrať se do svatyně. Caldus uzavře trvalé následky tvé cesty po mosazné stezce — a pak pojmenuje jiný konflikt.',
  'Caldus closes the brass war with bounty, standing, and a pilgrim draught — not another smuggler ledger.':
    'Caldus uzavře mosaznou válku odměnou, postavením a poutnickým nápojem — ne další pašeráckou účetní knihou.',
  'After the Green Hand war closes, the returned bell hums wrong — accept the Echo Ward charge.':
    'Po uzavření války Zelené ruky vrácený zvon zní nesprávně — přijmi úkol Ozvěnové stráže.',
  'In the Forgotten Crypt study the ward, disarm its glyph, then bind or silence the echo — magic and morals, not hush gold.':
    'V Zapomenuté kryptě prostuduj stráž, zneškodni její glyf a pak ozvěnu spoutej nebo umlč — rozhoduje magie a svědomí, ne peníze za mlčení.',
  'Survey the Moonbroken Landing': 'Prozkoumat Přístaviště zlomeného měsíce',
  'Travel to the Moonbroken Landing past the Goblin Market. Persuade Rell, pay the toll gold, or cut the rope in a fight — Chapter One choices change how hard Rell is to move.':
    'Vydej se na Přístaviště zlomeného měsíce za Gobliním trhem. Přemluv Rella, zaplať mýto, nebo v boji přeřízni lano — volby z první kapitoly mění, jak těžké bude Rella pohnout.',
  'Return to the Goblin Market and seek the Green Hand courier — honest words, a frightened brand, a courier lie, coin, or steel each change the welcome.':
    'Vrať se na Gobliní trh a hledej kurýra Zelené ruky — upřímná slova, vystrašená značka, kurýrova lež, mince i ocel pokaždé změní přijetí.',
  'Travel to the Soft Ledger Cut under the market. Show the courier mark or read the pages — how you dealt with Rell changes whether Vex hears a named fence or tests a lie.':
    'Vydej se pod trhem do Výřezu měkké účetní knihy. Ukaž kurýrní značku nebo pročti stránky — to, jak ses vypořádal s Rellem, určí, zda Vex uslyší jméno překupníka, nebo prověří tvou lež.',
  'Return to the Soft Ledger Cut': 'Zpět do Výřezu měkké účetní knihy',
  'Return to the Goblin Market for the Broken Moon Wharf':
    'Zpět na Gobliní trh k cestě na Molo zlomeného měsíce',
  'Return to the Moonbroken Landing': 'Zpět na Přístaviště zlomeného měsíce',
  'Return toward the shrine via Goblin Market': 'Zpět ke svatyni přes Gobliní trh',
  'Return toward the shrine via Sunken Corridor': 'Zpět ke svatyni přes Potopenou chodbu',
  'Return toward the shrine via Underground River': 'Zpět ke svatyni přes Podzemní řeku',
  'Return toward the shrine via Vault of Echoes': 'Zpět ke svatyni přes Komnatu ozvěn',
  'Talk to Caldus': 'Promluvit s Caldusem',
  'Talk to Mara about the river crossing': 'Promluvit s Marou o přechodu řeky',
  'Talk to Caldus about the shrine bell': 'Promluvit s Caldusem o chrámovém zvonu',
  'Talk to Caldus about the bell': 'Promluvit s Caldusem o zvonu',
  'Talk to Nib': 'Promluvit s Nibem',
  'Ask Mara about the deeper pulse': 'Zeptat se Mary na hlubší tep',
  'Ask Mara about the silt-heart': 'Zeptat se Mary na bahenní srdce',
  'Ask Mara about the pilgrim pier': 'Zeptat se Mary na Poutní molo',
  'Show the bandit ledger to Caldus': 'Předložit Caldusovi banditský doklad',
  'Confront Nib with the bandit ledger': 'Konfrontovat Niba s banditským ledgerem',
  'Take the ledger to Caldus at the Shrine': 'Vznést doklad Caldusovi do svatyně',
  'Demand 5 gp compensation': 'Požadovat odškodné 5 zl',
  'Negotiate 5 gp potion discount': 'Vyjednat slevu 5 zl na lektvar',
  'Speak with Caldus': 'Promluvit s Caldusem',
  'Speak with Nib': 'Promluvit s Nibem',
  "Inspect Nib's stall": 'Prohlédnout Nibův stánek',
  'Listen at the water': 'Poslouchat u vody',
  'Talk to Mara': 'Promluvit s Marou',
  'Talk past the captain': 'Přemluvit kapitána',
  'Ask Caldus about the Vault': 'Zeptat se Calduse na Komnatu ozvěn',
  'That quest step cannot be resolved here.': 'Tenhle krok úkolu se tady splnit nedá.',
  'That action cannot be resolved here. Try a clearer command or a UI chip.':
    'Tohle se tady udělat nedá. Zkus jinou akci nebo klepni na nabídku.',
  'A stolen shrine bell is missing somewhere below. Use Travel or the current objective to head toward the shrine.':
    'Někde pod zemí zmizel chrámový zvon. Vydej se ke svatyni přes Cesta nebo aktuální úkol.',
  'Nib at the Goblin Market holds the stolen shrine bell — travel there when you are ready.':
    'U Gobliního trhu drží ukradený chrámový zvon Nib — až budeš připraven, vydej se tam.',
  'The shrine bell is in your pack — return to the Shrine of the Forgotten and hand it to Caldus.':
    'Chrámový zvon máš u sebe — vrať se ke Svatyni zapomenutých a odevzdej ho Caldusovi.',
  'Caldus is ready to name the vault path — ask him about the Vault of Echoes.':
    'Caldus je připraven prozradit cestu ke kryptě — zeptej se ho na Komnatu ozvěn.',
  'Honest Persuasion — one attempt; failure leaves bluff, threat, or proof.':
    'Upřímné přesvědčování — jeden pokus; po neúspěchu zůstávají lež, hrozba nebo důkaz.',
  'Try Deception — a failed bluff ends any later ledger bargain with Nib.':
    'Zkus lstivost — neúspěšná lež ukončí jakoukoli pozdější smlouvu o knize s Nibem.',
  'Try Intimidation — a threat closes any later ledger bargain with Nib.':
    'Zkus zastrašení — hrozba ukončí jakoukoli pozdější smlouvu o knize s Nibem.',
  'Hand the bandit ledger to Nib for the bell with no roll; Caldus cannot study it for Bell Chorus prep.':
    'Předej Nibovi banditskou knihu za zvon bez hodu; Caldus z ní pak nepřipraví Sbor zvonů.',
  'Press the corridor brass proof so Nib hands over the bell without another appeal.':
    'Předlož mosazný důkaz z chodby, aby Nib vydal zvon bez dalšího přemlouvání.',
  'Ask Nib about the shrine bell': 'Zeptat se Niba na chrámový zvon',
  'Persuade Nib': 'Přesvědčit Niba',
  'Show Nib the broken-moon token': 'Ukaž Nibovi žeton s rozlomeným měsícem',
  'Return to the Shrine for proof': 'Vrať se do svatyně pro důkaz',
  'Return to the Shrine, follow the Sunken Corridor, and study the broken-moon brass token; that proof can force Nib to hand over the bell.':
    'Vrať se do svatyně, projdi Potopenou chodbou a prozkoumej mosazný žeton s rozlomeným měsícem; tento důkaz může Niba přimět vydat zvon.',
  'Ask Nib to honor the proof': 'Požádat Niba, aby uznal důkaz',
  'Bluff Nib': 'Obelhat Niba',
  'Threaten Nib': 'Zastrašit Niba',
  'Trade the bandit ledger for the shrine bell': 'Vyměnit banditskou účetní knihu za chrámový zvon',
  'Face the Bell Warden': 'Postav se Strážci zvonu',
  'Read the bounty notice': 'Přečíst odměnu',
  'Follow the bounty lead to the Goblin Market': 'Sledovat stopu odměny na Gobliní trh',
  'Confront Nib with the camp bounty': 'Konfrontovat Niba táborovou odměnou',
  'Confront Nib with the green hand brand': 'Konfrontovat Niba značkou zelené ruky',
  'Follow the green hand brand to Nib': 'Sledovat značku zelené ruky k Nibovi',
  'Take the brass rumor to Caldus for sanction':
    'Vznést mosazné klepy k Caldusovi o požehnání',
  'Ask Caldus to sanction the market brass rumor':
    'Požádat Calduse o požehnání tržních mosazných klepů',
  'Unsanctioned stall gossip heats Nib\'s potions — Caldus\'s trust cools the heat.':
    'Neschválené klepy u stánku zdražují Nibovy lektvary — Caldusova důvěra ten příplatek zchladí.',
  'Accept the bell recovery — Nib\'s unsanctioned gossip heat cools with Caldus\'s trust.':
    'Přijmi záchranu zvonu — Nibův příplatek za neschválené klepy s Caldusovou důvěrou zmizí.',
  'Ask Mara about the wet footprints': 'Zeptat se Mary na mokré stopy',
  'Follow the wet tracks to the shrine': 'Sledovat mokré stopy ke svatyni',
  'Mara answers the trail you logged — shrine doors ahead, waterway danger behind.':
    'Mara odpoví na stopu, kterou jsi zaznamenal — dveře svatyně vpředu, nebezpečí vodní cesty vzadu.',
  'The logged footprints climb under the shrine doors.':
    'Zaznamenané stopy stoupají pod dveře svatyně.',
  'Study the answering chain scrapes': 'Prostudovat odpovídající skřípání řetězů',
  'Ask Mara about the answering chains': 'Zeptat se Mary na odpovídající řetězy',
  'Return toward the answering vault chains': 'Vrátit se k odpovídajícím řetězům v trezoru',
  'Answering chain scrapes from the Vault': 'Odpovídající skřípání řetězů z trezoru',
  'Mara answers the scrapes you logged — Vault guilt and Nib abandon heat.':
    'Mara odpoví na skřípání, které jsi zaznamenal — vina trezoru a Nibův příplatek za opuštění.',
  'Chain scrapes pull you back toward the Vault before the Pit.':
    'Skřípání řetězů tě táhne zpět k trezoru před jámou.',
  'Log the abandoned prisoner\'s answering scrapes — Mara, Nib heat, and Vault return open.':
    'Zaznamenej odpovídající skřípání opuštěného vězně — otevře Mary, Nibův příplatek a návrat do trezoru.',
  'Inspect the rusted key ring': 'Prohlédnout zrezivělý svazek klíčů',
  'Rusted key ring with a shrine tag': 'Zrezivělý svazek klíčů se svatynním štítkem',
  'Take the shrine tag charge to Caldus': 'Vznést příkaz ze štítku k Caldusovi',
  'Return the stolen bell with the shrine tag': 'Vrátit ukradený zvon se svatynním štítkem',
  'Log the shrine tag — return what was stolen opens Caldus and bell-return OPTIONS.':
    'Zaznamenej svatynní štítek — „vrať, co bylo ukradeno“ otevře Calduse a vrácení zvonu.',
  'Ask Caldus about the vault tag — return what was stolen.':
    'Zeptej se Calduse na štítek z trezoru — vrať, co bylo ukradeno.',
  'The vault tag demands return — take the stolen brass to Caldus now.':
    'Štítek z trezoru žádá návrat — odnes ukradenou mosaz Caldusovi teď.',
  'Study the chalk scrapes on the rim': 'Prostudovat škrábance křídou na okraji',
  'Study the answering chains': 'Prostudovat odpovídající řetězy',
  'Return to the Vault for unread chalk': 'Vrátit se do trezoru pro nepřečtenou křídu',
  'Chalk scrapes on the pit rim': 'Škrábance křídou na okraji jámy',
  'Answering chains from the vault': 'Odpovídající řetězy z trezoru',
  'Log the freed scribe\'s rim trail — last prep reminder before the Warden.':
    'Zaznamenej stopu osvobozeného písaře na okraji — poslední příprava před Strážcem.',
  'Log the abandoned prisoner\'s answering toll — guilt cost before the fight.':
    'Zaznamenej odpovídající zvonění opuštěného vězně — cena viny před bojem.',
  'Rim chalk reminds you — scribe notes in the Vault may still soften the Pit.':
    'Křída na okraji připomíná — poznámky písaře v trezoru ještě mohou změkčit Jámu.',
  'Take the Echo shard to the Vault bells': 'Odnést střep ozvěny ke zvonům trezoru',
  'Spend the crypt shard on Vault bells for first-strike advantage vs the Warden.':
    'Utrať střep z krypty na zvonech trezoru pro výhodu prvního úderu proti Strážci.',
  "Pick the chains with thieves' tools": 'Vypáčit řetězy zlodějským nářadím',
  'Free the prisoner with Mage Hand': 'Osvobodit vězně Kouzelnou rukou',
  'Force the chains with Guidance': 'Vynutit řetězy Vedením',
  "Sleight of Hand DC 12 with thieves' tools (Rogue Expertise helps) — quiet mercy; Warden loses round-one reaction.":
    'Obratnost rukou ON 12 se zlodějským nářadím (Expertise pomáhá) — tiché milosrdenství; Strážce ztratí reakci v 1. kole.',
  'Mage Hand grants advantage on Sleight of Hand DC 12 — quiet mercy; Warden loses round-one reaction.':
    'Kouzelná ruka dává výhodu na Obratnost rukou ON 12 — tiché milosrdenství; Strážce ztratí reakci v 1. kole.',
  'Guidance adds 1d4 to Athletics DC 13 — still noisy; Warden keeps round-one reaction.':
    'Vedení přidá 1k4 k Atletice ON 13 — stále hlučné; Strážce si nechá reakci v 1. kole.',
  'The singed bounty names Nib\'s market as the shrine-goods fence — confront him there.':
    'Opálená odměna jmenuje Nibův trh jako překupnu chrámového zboží — konfrontuj ho tam.',
  'Use the Bandit Camp bounty notice — Nib admits the shrine-goods fence route.':
    'Použij táborovou odměnu — Nib přizná překupní cestu chrámového zboží.',
  'Inspect the sarcophagus': 'Prozkoumat sarkofág',
  'Study the echo relic': 'Prostudovat ozvěnnou relikvii',
  'Use echo shard on the bells': 'Použít střep ozvěny na zvony',
  'Free the prisoner': 'Osvobodit vězně',
  'Leave the prisoner': 'Nechat vězně',
  'Survey the area': 'Prozkoumat okolí',
  'Take the altar offering': 'Vzít dar z oltáře',
  'Respect the altar': 'Respektovat oltář',
  'Inspect the offering bowl': 'Prohlédnout mísu na dary',
  "Wash pilgrim-marked coins at Nib's stall": 'Vyprat poutnické mince u Nibova stánku',
  'Pay Nib to wash the pilgrim-marked coins': 'Zaplatit Nibovi za vyprání poutnických mincí',
  'Return toward the shrine to wash pilgrim-marked coins': 'Vrátit se ke svatyni a vyprat poutnické mince',
  'Attack the bandit captain': 'Zaútočit na banditského kapitána',
  'Attack the brass echo': 'Zaútočit na mosaznou ozvěnu',
  'Bind the echo (keep the warning)': 'Svázat ozvěnu (ponechat varování)',
  "Bluff Nib with the packing slip": 'Obelhat Niba dodacím lístkem',
  'Carefully balance along the chain': 'Opatrně přejít po řetězu',
  "Case Nib's fence for runner gossip": 'Prověřit Nibův plot kvůli zprávám běžce',
  'Claim the shrine pilgrim favor from Nib': 'Vyzvednout poutnickou přízeň svatyně u Niba',
  "Reach Nib's stall for pilgrim charity": 'Dojít k Nibovu stánku pro poutnický dar',
  "Collect the runner's fence tip at Nib's stall": 'Vyzvednout tip běžce u Nibova stánku',
  'Collect the Soft Ledger hush': 'Vyzvednout úplatek za ticho ve Výřezu měkké účetní knihy',
  'Disarm the Echo Ward glyph trap': 'Zneškodnit past z glyfů Ozvěnové stráže',
  "Face Nib's abandon heat at the Market": 'Čelit Nibovu příplatku za opuštění na tržišti',
  "Follow the scribe's chalk trail toward the Vault": 'Sledovat písařovu křídovou stopu ke Komnatě ozvěn',
  'Follow the waterway to the Underground River': 'Sledovat vodní cestu k Podzemní řece',
  'Force open the fence board': 'Vylomit prkno plotu silou',
  "Hear Nib's fence-line gossip": 'Vyslechnout Nibovy klepy u plotu',
  'Inspect the cracked sarcophagus': 'Prohlédnout prasklý sarkofág',
  "Intimidate Nib with the packing slip": 'Zastrašit Niba dodacím lístkem',
  'Invent a scheme against the brass smugglers': 'Vymyslet plán proti pašerákům mosazi',
  'Ask Mara what pilgrims still fear': 'Zeptat se Mary, čeho se poutníci pořád bojí',
  'Search for leftover brass buyers': 'Hledat zbylé mosazné kupce',
  'Ask Caldus about the snapped ferry lantern': 'Zeptat se Calduse na zlomenou přívozní lucernu',
  'Tell Caldus pilgrims can walk without a lantern': 'Říct Caldusovi, že poutníci můžou jít bez lucerny',
  'Buy a ferry lantern from Nib': 'Koupit přívozní lucernu od Niba',
  'Hang a lantern on the snapped ferry hook': 'Zavěsit lucernu na zlomený přívozní hák',
  'Lift the glyph with Mage Hand': 'Zvednout glyf kouzlem Mágova ruka',
  'Listen for the waterway stalker': 'Naslouchat vodnímu pronásledovateli',
  'Look around again': 'Rozhlédnout se znovu',
  'Part the water with the Echo shard': 'Rozestoupit vodu střepem ozvěny',
  "Persuade Nib with the packing slip": 'Přesvědčit Niba dodacím lístkem',
  "Pick the fence board with thieves' tools": 'Vypáčit prkno zlodějským nářadím',
  "Pick the glyph with thieves' tools": 'Vypáčit glyf zlodějským nářadím',
  "Press into the Vault while Caldus's Chorus tip holds": 'Tlačit do Komnaty, dokud platí Caldusův tip ke Sboru',
  'Press into the Vault while the Echo bell flaw holds': 'Tlačit do Komnaty, dokud platí slabina ozvěnového zvonu',
  'Press Nib with the bloodstained IOU': 'Přitlačit na Niba zakrváceným úpisem',
  "Press Nib with the runner's packing slip": 'Přitlačit na Niba dodacím lístkem běžce',
  "Return toward the shrine for pilgrim charity at Nib's": 'Vrátit se ke svatyni pro poutnický dar u Niba',
  "Return toward the shrine for the runner's fence tip at Nib's": 'Vrátit se ke svatyni pro tip běžce u Niba',
  'Return toward the shrine to press Nib with the bloodstained IOU': 'Vrátit se ke svatyni a přitlačit na Niba zakrváceným úpisem',
  "Return toward the shrine to press Nib with the packing slip": 'Vrátit se ke svatyni a přitlačit na Niba dodacím lístkem',
  'Reveal the Echo Ward with Detect Magic': 'Odhalit Ozvěnovou stráž kouzlem Detekce magie',
  'Reveal the vault bells with Detect Magic': 'Odhalit zvony komnaty kouzlem Detekce magie',
  'Reveal the wards with Detect Magic': 'Odhalit ochrany kouzlem Detekce magie',
  'Seal the market gossip with Caldus': 'Zapečetit tržní klepy s Caldusovou pomocí',
  "Search the abandoned captain's stash": 'Prohledat opuštěnou kapitánovu skrýš',
  'Search the fence board with Guidance': 'Prohledat prkno plotu s Vedením',
  "Search the loose fence board behind Nib's stall": 'Prohledat uvolněné prkno za Nibovým stánkem',
  "Search the refused bandit's scrap": 'Prohledat odmítnutý banditský útržek',
  "Seek Nib's softer potions after Mara's ferry held": 'Hledat u Niba levnější lektvary po Mařině přívozu',
  "Seek Nib's softer potions after the quiet vault free": 'Hledat u Niba levnější lektvary po tichém osvobození v Komnatě',
  "Show Nib the runner's packing slip": 'Ukázat Nibovi dodací lístek běžce',
  'Silence the echo (erase the memory)': 'Umlčet ozvěnu (vymazat vzpomínku)',
  'Sting the ferry rumormonger': 'Uštknout přívozního šiřitele fám',
  'Take a long rest': 'Dát si dlouhý odpočinek',
  'Take a short rest': 'Dát si krátký odpočinek',
  'Take the river crossing toward the Forgotten Crypt': 'Vydat se přes řeku k Zapomenuté kryptě',
  "Take the runner's tip to Nib's fence board": 'Donést tip běžce k Nibovu prknu plotu',
  'Study the Echo Ward': 'Prostudovat Ozvěnovou stráž',
  'Secure the ferry chain': 'Zajistit přívozní řetěz',
  'Ask Caldus about the green hand': 'Zeptej se Calduse na zelenou ruku',
  'Study the map fragment': 'Prostudovat útržek mapy',
  'Learn what the green hand brand on the map fragment means.':
    'Zjisti, co znamená značka zelené ruky na útržku mapy.',
  'Disable chalk alarms (thieves\' tools)': 'Zneškodnit křídové poplachy (zlodějské nářadí)',
  'Negotiate with Vex': 'Vyjednávat s Vexem',
  'Ask Vex the hush price': 'Zeptat se Vexe na cenu mlčení',
  'Pay Vex hush gold': 'Zaplatit Vexovi zlato za mlčení',
  'Investigate brass manifests': 'Vyšetřit mosazné manifesty',
  'Attack Vex\'s enforcers': 'Zaútočit na Vexovy ozbrojence',
  'Negotiate with Sera': 'Vyjednávat se Serou',
  'Ask Sera the crate hush price': 'Zeptat se Sery na cenu umlčení bedny',
  'Pay Sera crate hush gold': 'Zaplatit Serě zlato za umlčení bedny',
  'Investigate crate seals': 'Vyšetřit pečeti na bedně',
  'Attack Sera\'s dock toughs': 'Zaútočit na Seriny přístavištní drsníky',
  'Rogue/tools prevent heat ambush reinforcement.':
    'Zloděj nebo nářadí zabrání posile při horké přepadení.',
  'DC drops with named fence / safe passage; rises with heat or abandon.':
    'ST klesá při pojmenovaném překupníkovi / bezpečném průchodu; roste při násilí nebo opuštění.',
  'Customer rates and altar heat change the gold cost.':
    'Zákaznické sazby a tlak u oltáře mění cenu ve zlatě.',
  'Copy proof for Caldus — freed prisoner softens the DC.':
    'Zkopíruj důkaz pro Calduse — osvobozený vězeň sníží ST.',
  'Fight the hobgoblin fence; victory ends the racket with cache gold.':
    'Boj s hobgobliním překupníkem; vítězství ukončí kšeft a přinese zlato ze skrýše.',
  'DC drops after quiet Vex / mercy; rises after steel heat.':
    'ST klesá po tichém Vexovi / milosrdenství; roste po ocelovém násilí.',
  'Learn crate hush gold and negotiation DC without paying.':
    'Zjisti cenu umlčení bedny a ST vyjednávání bez platby.',
  'Copy seals for Caldus — Vex manifests soften the DC.':
    'Zkopíruj pečeti pro Calduse — Vexovy manifesty sníží ST.',
  'Fight for the pier cache; victory ends the crate with gold.':
    'Boj o přístavištní skrýš; vítězství ukončí bednu se zlatem.',
  'Seal the Green Hand adventure with shrine gold and story XP.':
    'Uzavři dobrodružství Zelené ruky svatynním zlatem a příběhovými ZK.',
  'Close the Broken Moon Wharf crate with shrine gold and story XP.':
    'Uzavři bednu Mola zlomeného měsíce svatynním zlatem a příběhovými ZK.',
  'Lasting quiet/steel standing, bounty, pilgrim draught — then Echo Ward offer.':
    'Trvalé spořádané/ocelové postavení, odměna, poutnický doušek — pak nabídka Ozvěnové stráže.',
  'Opens a magic/crypt conflict — not another brass smuggler beat.':
    'Otevře magický/kryptový konflikt — ne další pašeráckou mosaz.',
  'Close the river brass ledger with shrine gold and story XP.':
    'Uzavři říční mosaznou účetní knihu svatynním zlatem a příběhovými ZK.',
  'Caldus names false tolls at the Moonbroken Landing — the next adventure opens.':
    'Caldus pojmenuje falešná výběrčí na Měsíčním přístavišti — začíná další dobrodružství.',
  'Close the claw rumor — then stand one honest watch at the crossing.':
    'Utiš drápové fámy — pak jednu poctivou hlídku u brodu.',
  'Class skill at shrine or market — trace brass chalk runners; success pays hush coin and closes the one-shot beat.':
    'Klasová dovednost u svatyně nebo na trhu — vystopuj mosazné křídové běžce; úspěch platí úplatek za ticho a uzavře jednorázový beat.',
  'Names the silt breach the burned gossip chalk woke under the crossing.':
    'Pojmenuje bahnitou trhlinu, kterou pod brodem probudilo spálené klepavé křídy.',
  'Pilgrim blessing on your next Wisdom save; Caldus teaches the Soft Ledger hush-sign.':
    'Poutnické požehnání k příštímu záchranému hodu na Moudrost; Caldus naučí znak ticha Měkkého výřezu.',
  'Close the river ledger with shrine bounty and story XP — then Caldus names the pilgrim watch in the corridor.':
    'Uzavři říční účetní knihu svatynní odměnou a příběhovými ZK — pak Caldus jmenuje poutnickou hlídku v chodbě.',
  'Find the false toll rope and Rell\'s booth.':
    'Najdi falešné výběrčí lano a Rellovo stanoviště.',
  'Investigation or Arcana skill check (proficiency softens DC) — one attempt. Saying Detect Magic is not a cast.':
    'Vyšetřování nebo Mystika (profese sníží ST) — jeden pokus. Říct „Detekce magie“ není seslání kouzla.',
  'Must know Detect Magic and spend a 1st-level slot — maps the ward without a skill roll.':
    'Musíš umět Detekci magie a utratit slot 1. úrovně — vykreslí stráž bez dovednostního hodu.',
  'Dexterity trap; thieves\' tools or Mage Hand (if known) are safer approaches — failure spawns the brass shadow.':
    'Past na Obratnost; zlodějské nářadí nebo Mágova ruka (pokud ji znáš) jsou bezpečnější — neúspěch probudí mosazný stín.',
  'Requires thieves\' tools and training (Rogue or Sleight of Hand) — Sleight of Hand check.':
    'Vyžaduje zlodějské nářadí a výcvik (zloděj nebo zručnost rukou) — hod na zručnost rukou.',
  'Cast Mage Hand (cantrip) — next Dexterity manipulate check has advantage.':
    'Seslat Mágovu ruku (trik) — další manipulační hod na Obratnost má výhodu.',
  'Legacy default uses History; choose Religion explicitly when that is your method. Cast Guidance first (concentration d4) — skill_check consumes it.':
    'Výchozí je Historie; zvol Náboženství, pokud je to tvá cesta. Nejprve sesli Vedení (soustředění d4) — dovednostní hod ho spotřebuje.',
  'Legacy default uses Intimidation; choose Arcana explicitly when that is your method. Cast Guidance first (concentration d4) — skill_check consumes it.':
    'Výchozí je Zastrašování; zvol Mystiku, pokud je to tvá cesta. Nejprve sesli Vedení (soustředění d4) — dovednostní hod ho spotřebuje.',
  'Use Religion to preserve the painful memory as a pilgrim warning. The chosen method stays explicit in the engine.':
    'Použij Náboženství a zachovej bolestivou vzpomínku jako poutnické varování. Zvolená metoda zůstane v enginu explicitní.',
  'Use History to preserve the painful memory as a pilgrim warning. The chosen method stays explicit in the engine.':
    'Použij Historii a zachovej bolestivou vzpomínku jako poutnické varování. Zvolená metoda zůstane v enginu explicitní.',
  'Use Arcana to erase the brass haunt. The chosen method stays explicit in the engine.':
    'Použij Mystiku a vymaž mosazné strašení. Zvolená metoda zůstane v enginu explicitní.',
  'Use Intimidation to erase the brass haunt. The chosen method stays explicit in the engine.':
    'Použij Zastrašování a vymaž mosazné strašení. Zvolená metoda zůstane v enginu explicitní.',
  'Steel ends the haunt — muted brass dust and story XP when it falls; Caldus loses the warning bind would have preserved.':
    'Ocel ukončí strašení — při pádu ztlumený mosazný prach a příběhové ZK; Caldus přijde o varování, které by svázání zachovalo.',
  'The niche is spent — claw marks remain, but no relic hunt restarts after the Echo Ward.':
    'Výklenek je vyčerpán — drápy zůstávají, ale po Ozvěnové stráži se hon na relikvii nespustí znovu.',
  'Sneak past sentries': 'Proklouznout kolem hlídek',
  'Bluff the captain': 'Oklamat velitele',
  'Help the wounded bandit': 'Pomoci zraněnému banditovi',
  'Refuse the wounded bandit': 'Odmítnout zraněného banditu',
  'Return to the Goblin Market with the ledger': 'Vrátit se s dokladem na Gobliní trh',
  'Return the shrine bell': 'Vrátit chrámový zvon',
  'Return the shrine bell to Caldus': 'Vrátit chrámový zvon Caldusovi',
  'The shrine bell is in your pack — return it to Caldus at the Shrine of the Forgotten.':
    'Chrámový zvon máš v batohu — vrať ho Caldusovi do Svatyně zapomenutých.',
  'You recovered the shrine bell. Return it to Caldus at the Shrine of the Forgotten before the Vault grows louder.':
    'Získal jsi chrámový zvon. Vrať ho Caldusovi do Svatyně zapomenutých, než Komnata ozvěn zesílí.',
  'You secured the shrine bell from Nib at the Goblin Market. Return it to Caldus at the Shrine of the Forgotten.':
    'Získal jsi chrámový zvon od Niba na Gobliním trhu. Vrať ho Caldusovi do Svatyně zapomenutých.',
  'The shrine bell is home with Caldus — the Vault of Echoes is the path that remains.':
    'Chrámový zvon je doma u Calduse — zbývá cesta do Komnaty ozvěn.',
  'The shrine bell': 'Chrámový zvon',
  'At the Shrine of the Forgotten, talk to Caldus about the bell.':
    'Ve Svatyni zapomenutých promluv s Caldusem o zvonu.',
  'Travel to the Goblin Market and ask Nib about the shrine bell.':
    'Dojdi na Gobliní trh a zeptej se Niba na chrámový zvon.',
  'Travel to the Goblin Market and press Nib for the stolen shrine bell.':
    'Vydej se na Gobliní trh a obrať se na Niba kvůli ukradenému chrámovému zvonu.',
  'Press Nib for the stolen shrine bell — Persuasion, bluff, threaten, or trade the ledger if you earned it.':
    'Obrať se na Niba kvůli ukradenému chrámovému zvonu — přesvědčování, blaf, hrozba nebo výměna účetní knihy, pokud jsi ji získal.',
  'Speak with Caldus at the shrine before pressing Nib about theft — take the brass rumor to him for sanction.':
    'Než se u Niba zmíníš o krádeži, promluv s Caldusem ve svatyni — přines mu klepy o mosazi, ať ti povolí pátrání.',
  'Return to the shrine and give the bell back to Caldus.':
    'Vrať se do svatyně a odevzdej zvon Caldusovi.',
  'Return to the Shrine of the Forgotten and speak with Caldus again. After the bell is returned, he reveals the path to the Vault of Echoes.':
    'Vrať se do Svatyně zapomenutých a znovu promluv s Caldusem — po vrácení zvonu ti prozradí cestu do Komnaty ozvěn.',
  'Enter the Vault of Echoes and face the Bell Warden in the pit.':
    'Vstoup do Komnaty ozvěn a v jámě se postav Strážci zvonu.',
  "Enter the Bell Warden's Pit when you are at least level 3, then face the Warden.":
    'Do Jámy strážce zvonu se vydej, až dosáhneš alespoň 3. úrovně. Potom se Strážci postav.',
  'Explore the cellar and follow clues deeper underground.':
    'Prozkoumej sklep a sleduj stopy hlouběji pod zem.',
  'Explore the Whispering Cellar': 'Prozkoumej Šeptající sklep',
  'Inspect the stone panel and follow clues deeper underground.':
    'Prohlédni kamennou desku a sleduj stopy hlouběji pod zem.',
  'The stone panel is open. Enter the hidden passage to reach the Sunken Corridor.':
    'Kamenná deska je otevřená. Vejdi skrytým průchodem do Potopené chodby.',
  'Follow the trail toward the shrine': 'Sleduj stopu ke svatyni',
  'Ask about the stolen shrine bell': 'Zeptej se na ukradený zvon',
  'You reached the shrine. Ask what happened to the bell.': 'Jsi u svatyně. Zeptej se na zvon.',
  'The cellar is behind you. Continue toward the shrine.': 'Sklep je za tebou. Pokračuj ke svatyni.',
  'The shrine is where you learn who took the bell.': 'U svatyně zjistíš, kdo zvon odnesl.',
  'The trail leaves the cellar. The shrine is the next place to ask.': 'Stopa vede ze sklepa. Ptej se u svatyně.',
  'Travel to The Vault of Echoes': 'Cesta do Komnaty ozvěn',
  'Travel to Vault of Echoes': 'Cesta do Komnaty ozvěn',
  "Travel to The Bell Warden's Pit": 'Cesta do Jámy strážce zvonu',
  "Travel to Bell Warden's Pit": 'Cesta do Jámy strážce zvonu',
  'Search the cellar': 'Prohledat sklep',
  'Listen for movement': 'Naslouchat pohybu',
  Planned: 'Připravováno',
  'Ability score bonuses from your species are applied at creation. Traits marked “Affects your hero” change rolls and rules in play.':
    'Bonusy k vlastnostem z rasy se započítají při tvorbě postavy. Vlastnosti „Ovlivňuje postavu“ mění hody a pravidla ve hře.',
  'Affects your hero': 'Ovlivňuje postavu',
  'Racial traits': 'Rasové vlastnosti',
  'Ability increases': 'Navýšení vlastností',
  STR: 'SIL',
  DEX: 'OBR',
  CON: 'ODL',
  WIS: 'MDR',
  'Active in engine': 'Platí ve hře',
  'Deferred in MVP': 'Odloženo',
  'Reference only': 'Jen v příběhu',
  'Used when the engine models light and vision.': 'Zatím se projevuje jen v příběhu.',
  'Darkvision': 'Vidění ve tmě',
  Advance: 'Přiblížit se',
  'Step back': 'Ucouvnout',
  Distance: 'Vzdálenost',
  'Movement left': 'Zbývá pohybu',
  'Uses movement': 'Pohyb',
  'Melee range': 'Na blízko',
  'Out of melee': 'Mimo dosah na blízko',
  'Why?': 'Proč?',
  'Wait for the enemy turn.': 'Počkej na tah nepřítele.',
  'Combat tactics unavailable. Use movement and range actions below.':
    'Taktická data z boje nejsou k dispozici. Použij pohyb a akce dosahu níže.',
  'Combat hint: foe {distance} · move {move} · speed {speed} · reach {reach}.':
    'Nepřítel: {distance} · Pohyb: {move} · Rychlost: {speed} · Dosah: {reach}.',
  'Combat hint: need {gap} to melee.': 'Na blízko chybí {gap}.',
  'Combat hint: sprint adds {sprint} — can reach melee.':
    'Sprint za Action přidá {sprint} — stihneš se dostat na dosah.',
  'Combat hint: action spent — sprint unavailable.':
    'Akce je už spotřebovaná — Sprint tento tah nejde.',
  'Combat hint: use advance {step} or sprint.': 'Zkus přiblížení o {step} nebo Sprint.',
  'Combat hint: use sprint (no movement left).': 'Zbývá jen Sprint (Action), pohyb už došel.',
  'Combat hint: no movement or action left this turn.': 'Tento tah už nemáš pohyb ani Akci.',
  'Combat hint: move and sprint not enough — {remaining} left.':
    'Ani pohyb se Sprintem nestačí — chybí ještě {remaining}.',
  'Combat hint: cast {spell} at range or close — {move} move left.':
    'Můžeš seslat {spell} na dálku, nebo se přibliž — zbývá pohyb {move}.',
  'Combat hint: attack possible with disadvantage — {reason}.':
    'Útok je možný, ale s nevýhodou — {reason}.',
  'Combat hint: step back can provoke an opportunity attack — Disengage first to retreat safely.':
    'Odstoupení může vyvolat útok příležitosti — nejdřív Odpojení pro bezpečný ústup.',
  'Combat hint: weakness exposed — attacks have advantage this turn.':
    'Slabina odhalena — útoky mají tuto kolo výhodu.',
  'Combat hint: bell weakness detail — strike before the Warden recovers.':
    'Zasáhni dřív, než se Strážce zotaví.',
  'Combat hint: Bell Chorus — press melee; foe turns may force Wisdom saves.':
    'Sbor zvonů — drž na blízko; nepřátelské tahy mohou vynutit záchranu na Moudrost.',
  'Combat hint: bell chorus detail — use Disengage to retreat without provoking.':
    'Pro ústup bez útoku příležitosti použij Odpojení.',
  'Combat hint: Bell Warden melee — end phase I before the chorus rings.':
    'V blízkém boji ukonči první fázi dřív, než zazní sbor zvonů.',
  'Combat status: Defend active — visible attackers have disadvantage until your next turn.':
    'Obrana aktivní — viditelní útočníci mají nevýhodu do začátku tvého dalšího tahu.',
  'Combat hint: disengage active — retreat without provoking opportunity attacks.':
    'Odpojení aktivní — pohyb nevyvolá útoky příležitosti.',
  'Combat hint: disengage detail — step back uses movement only.':
    'Odstoupení spotřebuje jen pohyb, ne hlavní akci.',
  'Combat hint: cunning disengage uses bonus action.':
    'Lestné Odpojení spotřebuje bonusovou akci.',
  'Combat hint: disengage uses your action.':
    'Odpojení spotřebuje hlavní akci.',
  'Combat hint: reaction — cast Shield for +5 AC or decline.':
    'Reakce — seslat Magický štít (+5 k OČ) nebo odmítnout.',
  'Combat hint: reaction shield detail — spends a spell slot and your reaction.':
    'Magický štít spotřebuje slot kouzla (úrovně 1+) i tvou reakci v tomto kole.',
  'Combat hint: reaction — Shield unavailable; decline to let the attack through.':
    'Reakce — Magický štít nelze použít; odmítni a nech útok projít.',
  'Combat hint: reaction shield blocked detail — need Shield prepared and a level 1+ slot.':
    'Magický štít vyžaduje připravené kouzlo a volný slot úrovně 1+.',
  'Combat hint: reaction already spent — attack resolves without Shield.':
    'Reakce už je spotřebovaná — útok proběhne bez Magického štítu.',
  'Combat hint: reaction — halve this hit with Uncanny Dodge or decline.':
    'Reakce — poloviční zásah přes Neuvěřitelný úhyb, nebo odmítni.',
  'Combat hint: reaction uncanny detail — spends your one reaction this round.':
    'Neuvěřitelný úhyb spotřebuje tvou jedinou reakci v tomto kole.',
  'Combat hint: reaction already spent — this attack resolves at full damage.':
    'Reakce už je spotřebovaná — útok dopadne v plné síle.',
  'Combat hint: reaction — take the hit or decline the reaction prompt.':
    'Reakce — přijmi zásah, nebo odmítni nabídku reakce.',
  'Combat hint: reaction — choose an option or decline before continuing.':
    'Reakce — zvol možnost nebo odmítni, než budeš pokračovat.',
  'Cast {spell} from here.': 'Můžeš použít {spell} i z této vzdálenosti.',
  'Sprint — the foe is still far.': 'Nepřítel je daleko. Sprintem se dostaneš na dosah.',
  'Sprint to reach melee.': 'Zbývá jen Sprint — tím se dostaneš na dosah.',
  'Advance {step}, or Sprint.': 'Přibliž se o {step} nebo použij Sprint.',
  'Advance {step}, then attack.': 'Přibliž se o {step} a pak zaútoč.',
  'Action spent — Sprint unavailable this turn.': 'Akce je spotřebovaná — Sprint tento tah nejde.',
  'No movement or Action left this turn.': 'Pohyb i akce jsou pryč — tento tah už skoro končí.',
  'Still {gap} short of melee.': 'Ještě chybí {gap} — pohyb a sprint nestačí.',
  'Attack possible with disadvantage — {reason}.': 'Útok jde, ale s nevýhodou: {reason}.',
  'Cast {spell} with disadvantage — {reason}.': 'Kouzlo {spell} půjde, ale s nevýhodou: {reason}.',
  'Combat hint: {spell} in melee — {reason}.':
    'Taktická rada: {spell} zblízka — {reason}.',
  Range: 'Dosah',
  'Move closer to the enemy (uses movement, not your Action).':
    'Přibliž se k nepříteli (spotřebuje pohyb, ne Akci).',
  'Increase distance (uses movement, not your Action).':
    'Zvětši vzdálenost (spotřebuje pohyb, ne Akci).',
  'You can move after an attack; Sprint spends your main action.':
    'Po útoku se můžeš hýbat. Sprint spotřebuje hlavní akci.',
  'No movement remaining this turn.': 'Tento tah už nemáš pohyb.',
  'Ruleset v1 supports Human, Elf, Dwarf, and Halfling for chapter one.':
    'V 1. kapitole můžeš hrát za člověka, elfa, trpaslíka nebo hobita.',
  'Ruleset v1 supports Fighter, Rogue, Cleric, and Wizard in play.':
    'Ve hře můžeš hrát za bojovníka, tuláka, klerika nebo čaroděje.',
  'SIDE QUEST': 'VEDLEJŠÍ ÚKOL',
  'At the Forgotten Crypt, inspect the sarcophagus, then claim the echo relic with History or Investigation.':
    'Ve Zapomenuté kryptě prozkoumej sarkofág a získej relikvii ozvěny pomocí Historie nebo Pátrání.',
  'Echo of the Forgotten': 'Ozvěna zapomenutých',
  'Relic secured in the Forgotten Crypt.': 'Relikvie je zajištěna ve Zapomenuté kryptě.',
  'Inspect the stonework': 'Prozkoumat zdivo',
  'YOUR MOVE': 'TVŮJ TAH',
  'YOU COULD': 'MŮŽEŠ ZKUSIT',
  'Suggested next moves': 'Navrhované další tahy',
  'Play actions': 'Herní akce',
  'How actions and exploration work': 'Jak fungují akce a průzkum',
  'How to play': 'Jak hrát',
  'YOUR PACK': 'TVŮJ BATOH',
  'Tap an item to read it. Equip weapons and armor, or drink a potion when wounded.':
    'Klepni na předmět a přečti si ho. Vyzbroj zbraně a zbroj, nebo vypij lektvar, když jsi zraněný.',
  'or describe anything': 'nebo popis vlastní akci',
  'The narrator is writing…': 'Vypravěč píše…',
  'What do you do?': 'Co uděláš?',
  'What will you do?': 'Co uděláš?',
  'What will you do? Describe it in your own words…': 'Co uděláš? Popiš to vlastními slovy…',
  'Free text works in combat too.': 'V boji můžeš použít i vlastní popis akce.',
  'What matters now': 'Co teď platí',
  Details: 'Podrobnosti',
  'Hide details': 'Skrýt podrobnosti',
  'Scene details': 'Detaily scény',
  'Your action': 'Tvoje akce',
  'Send action': 'Odeslat akci',
  'Tap a suggested action, or describe what you try in your own words — Czech or English. The game rules resolve the outcome; unclear intent asks a short clarifying question.':
    'Klepni na navrhovanou akci, nebo vlastními slovy popiš, co zkusíš — česky i anglicky. Herní pravidla rozhodnou výsledek; nejasný záměr se jen doptá.',
  'Rejected or clarifying turns do not spend narrator credits, items, or luck. Action words still help ability checks: force (strength), stealth (dexterity), endure (constitution), inspect (intelligence), notice (wisdom), persuade (charisma).':
    'Odmítnuté nebo upřesňující tahy nestojí kredity vypravěče, předměty ani štěstí. Slova v akci stále pomáhají u hodů: síla, plížení (obratnost), výdrž (odolnost), prohlížení (inteligence), všímání (moudrost), přesvědčování (charisma).',
  'In combat, tap Attack or a spell, then End turn when your main action is spent. Lite narration is always free; narrator credits apply only when you use extended AI narration.':
    'V boji klepni na Útok nebo kouzlo; po hlavní akci protivník obvykle odpoví automaticky. Konec tahu použij po pohybu nebo bonusové akci. Lite vyprávění je vždy zdarma; kredity vypravěče platí jen při rozšířeném AI vyprávění.',
  Map: 'Mapa',
  Journal: 'Deník',
  'You are here': 'Jsi tady',
  'Open routes': 'Otevřené cesty',
  'Choose or create an adventurer to see the map.': 'Vyber nebo vytvoř hrdinu, abys viděl mapu.',
  'Recover the stolen shrine bell': 'Získej ukradený chrámový zvon',
  'Obtain the bell from Nib': 'Získej zvon od Niba',
  'Return the bell to Caldus': 'Vrať zvon Caldusovi',
  'Persuasion failed — bluff Nib, threaten Nib.':
    'Přesvědčování neuspělo — obelži Niba nebo mu pohroz.',
  'Nib has seen your proof. Ask him to hand over the stolen shrine bell — no roll needed.':
    'Nib už tvůj důkaz viděl. Požádej ho, aby ti vydal ukradený chrámový zvon — bez hodu.',
  'Descend into the Vault of Echoes and survive its first descent before the Bell Warden.':
    'Sestup do Komnaty ozvěn a přežij první sestup před Zvonovým strážcem.',
  'Survive the Vault of Echoes first descent — search, listen, and face what wakes before the Bell Warden.':
    'Přežij první sestup v Komnatě ozvěn — prohledávej, naslouchej a postav se tomu, co se probudí, před Zvonovým strážcem.',
  'Give the stolen shrine bell back to Caldus at the altar.':
    'Vrať ukradený chrámový zvon Caldusovi na oltář.',
  'Return to the Shrine of the Forgotten and give the bell back to Caldus.':
    'Vrať se do Svatyně zapomenutých a odevzdej zvon Caldusovi.',
  "Caldus is ready to name the thief's escape route — ask him about the Vault of Echoes.":
    'Caldus je připraven pojmenovat únikovou cestu zloděje — zeptej se na Komnatu ozvěn.',
  'Learn about the Vault of Echoes': 'Zjisti cestu do Komnaty ozvěn',
  'Brave the Vault of Echoes, the Forgotten Crypt relic, or the Bandit Camp — Caldus warned the Bell Warden needs experience before the pit.':
    'Projdi Komnatou ozvěn, Zapomenutou kryptou s relikvií nebo Táborem loupežníků — Caldus varoval, že před vstupem do jámy Strážce zvonu potřebuješ zkušenosti.',
  'Brave the Vault of Echoes': 'Projdi Komnatou ozvěn',
  'Recover before the next descent': 'Naber síly před dalším sestupem',
  'You are still wounded after the last fight. Take a long rest in the Whispering Cellar before you return to the Vault of Echoes.':
    'Po posledním boji jsi stále zraněný. Dopřej si dlouhý odpočinek v Šeptajícím sklepě, než se vrátíš do Komnaty ozvěn.',
  'Recover before the Bell Warden': 'Naber síly před Strážcem zvonu',
  "You are still wounded after the last fight. Take a long rest in the Whispering Cellar, then return to the Bell Warden's Pit when you are ready.":
    'Po posledním boji jsi stále zraněný. Dopřej si dlouhý odpočinek v Šeptajícím sklepě a pak se vrať do Jámy Strážce zvonu, až budeš připravený.',
  'Defeat the Bell Warden': 'Poraz Strážce zvonu',
  "Travel to the Bell Warden's Pit when you are ready — study the toll carving for a clue before you face the Warden.":
    'Až budeš připraven, vydej se do Jámy Strážce zvonu — před střetem si prohlédni nápis s mýtem a získej nápovědu.',
  'Study the toll carving on the pit wall for Bell Chorus lore, then face the Bell Warden when you are ready.':
    'Prostuduj nápis s mýtem na stěně jámy kvůli nauce o Sboru zvonů a pak se postav Strážci zvonu, až budeš připraven.',
  'The carving warned how the Chorus feeds on sound — face the Bell Warden when you are ready.':
    'Rytina varovala, jak se Sbor živí zvukem — až budeš připraven, postav se Strážci zvonu.',
  "Return to the Bell Warden's Pit — you already studied the toll carving; face the Warden when ready.":
    'Vrať se do Jámy strážce zvonu — nápis s mýtem už jsi prostudoval; až budeš připraven, postav se Strážci.',
  Complete: 'Hotovo',
  'In progress or not started': 'Probíhá nebo ještě nezačalo',
  'Your story has not begun yet.': 'Příběh ještě nezacal.',
  'The tale begins': 'Příběh začíná',
  'Your moves will be written here as the world answers.':
    'Tvoje tahy se tady zapíšou, jakmile svět odpoví.',
  'Act in your own words below — or tap a suggestion.':
    'Jednej vlastními slovy dole — nebo klepni na návrh.',
  WORLD: 'SVĚT',
  HISTORY: 'HISTORIE',
  CAMPAIGN: 'KAMPAŇ',
  'Campaign mood and tone': 'Nálada a tón kampaně',
  'Rules and spell reference': 'Pravidla a kouzla',
  'Sending your action…': 'Odesílám tvoji akci…',
  'Sending…': 'Odesílám…',
  'The dice have spoken. The narrator continues…': 'Kostky padly. Vypravěč pokračuje…',
  'Explore roll': 'Výsledek průzkumu',
  'Rolling explore…': 'Průzkum…',
  'Explore roll: {n}': 'Průzkum: {n}',
  'Last exploration roll': 'Poslední průzkum',
  'Turns played: {n}': 'Odehraných tahů: {n}',
  'Restoring the saved result…': 'Obnovuji uložený výsledek…',
  'Your last action may not have finished. You can try again without losing progress.':
    'Poslední akce se možná nedokončila. Zkus to znovu – nic se nezapočítá dvakrát.',
  'Something went wrong in the Mini App.': 'V Mini aplikaci se něco pokazilo.',
  'Your hero stays saved on the server. Reload to continue with the same character, or try again if the screen just glitched.':
    'Hrdina zůstává uložený na serveru. Obnov aplikaci a pokračuj se stejnou postavou, nebo zkus znovu, když šlo jen o výpadek obrazovky.',
  'Reload app': 'Obnovit aplikaci',
  'You rejoined while a turn was still in flight. Continue adventure — your hero and journal are still saved.':
    'Vrátil ses uprostřed nedokončeného tahu. Pokračuj v dobrodružství — hrdina i deník zůstávají uloženi.',
  'Each search uses one six-sided die: a 1 brings an enemy; other results may reveal clues, quiet, or 1–4 gold coins. After a fight or escape, your next search is safe. Rejected actions cost no Adventure Mana.': 'Každý průzkum hází jednou šestistrannou kostkou: při 1 se objeví nepřítel, jiný výsledek může odhalit stopy, klid nebo 1–4 zlaté mince. Po boji nebo útěku je další průzkum bezpečný. Odmítnuté akce nestojí dobrodružnou manu.',
  'Action words guide ability checks: strength for force, dexterity for stealth, constitution to endure, intelligence to inspect, wisdom to notice, and charisma to persuade.': 'Slova v akci určují vlastnost pro hod: síla pro silové akce, obratnost pro plížení, odolnost pro výdrž, inteligence pro prohlížení, moudrost pro všímání a charisma pro přesvědčování.',
  'CHARACTER': 'POSTAVA',
  'Your adventurers': 'Tvoji dobrodruzi',
  'Create a hero and their full sheet will live here.': 'Vytvoř hrdinu a najdeš tu jeho kompletní kartu.',
  'YOUR ADVENTURER': 'TVŮJ DOBRODRUH',
  'Character sheet': 'Karta postavy',
  'Jump to': 'Přejít na',
  'All the details you need before stepping into danger.': 'Všechny důležité udaje pred vstupem do nebezpečí.',
  'LEVEL': 'ÚROVEŇ',
  'HIT POINTS': 'ŽIVOTY',
  'ARMOR CLASS': 'TŘÍDA ZBROJE',
  'EXPERIENCE': 'ZKUŠENOSTI',
  'GOLD': 'ZLATO',
  'LEGACY CHARACTER MANA': 'STARA MANA POSTAVY',
  'Separate from spell slots; spellcaster classes spend slots to cast spells.': 'Je oddělena od kouzelných slotů; kouzelnické třídy používají sloty k sesílání kouzel.',
  'ABILITY SCORES': 'HODNOTY VLASTNOSTÍ',
  'Your strengths': 'Tvoje prednosti',
  'PACK & PROGRESS': 'VÝBAVA A POSTUP',
  'What you carry': 'Co máš u sebe',
  'Your pack is empty': 'Tvůj batoh je prázdný',
  'Equipped gear': 'Vybavení',
  'Weapons': 'Zbraně',
  'Consumables': 'Spotřební předměty',
  'Other gear': 'Ostatní výbava',
  'Equip': 'Vybavit',
  'Equipped': 'Vybaveno',
  'Attack bonus': 'Bonus k útoku',
  'Narration': 'Vyprávění',
  'Your turn — choose an action.': 'Tvůj tah — zvol akci.',
  'Final painted art pending': 'Konečná malba ještě není hotová',
  'Enemy turn — wait for the outcome.': 'Tah protivníka — vyčkej na výsledek.',
  'ROSTER': 'DRUŽINA',
  'Switch adventurer': 'Přepnout dobrodruha',
  'Your world awaits': 'Tvůj svět čeká',
  'Create a character to begin a campaign.': 'Pro začátek kampaně vytvoř postavu.',
  'Your campaign': 'Tvoje kampaň',
  'A persistent story shaped by your choices. Settings apply to this character.': 'Trvalý příběh utvářejí tvoje rozhodnutí. Nastavení platí pro tuto postavu.',
  'CURRENT LOCATION': 'AKTUÁLNÍ MÍSTO',
  'You are in the middle of a fight.': 'Právě bojuješ.',
  'The path is open. Decide where the story goes next.': 'Cesta je volná. Rozhodni, kam se příběh vydá dál.',
  'Combat challenge': 'Obtížnost boje',
  'Gentle': 'Mírná',
  'Balanced combat': 'Vyvážená',
  'Balanced tone': 'Vyvážený',
  'Dangerous': 'Nebezpečná',
  'Narrative tone': 'Tón příběhu',
  'Hopeful': 'Nadějeplný',
  'Dark': 'Temný',
  'Grim': 'Ponurý',
  'Humor': 'Humor',
  'Serious': 'Vážný',
  'Dry wit': 'Suchý humor',
  'Playful': 'Hravý',
  'Comedic': 'Komediální',
  'Enemies have less health, lower defense, and weaker attacks.': 'Nepřátelé mají méně životů, nižší obranu a slabší útoky.',
  'Standard enemy strength.': 'Základní síla nepřátel.',
  'Enemies are tougher, hit harder, and reward more XP.': 'Nepřátelé jsou odolnější, víc zraňují a přinesou více ZK.',
  'Hopeful adventures; danger feels survivable.': 'Dobrodružný, nadějeplný tón; nebezpečí lze překonat.',
  'Balance wonder and danger with believable stakes.': 'Vyvažuje úžas a nebezpečí; sázky působí uvěřitelně.',
  'Leans into dread and moral compromise.': 'Zdůrazňuje děs a morální kompromisy.',
  'An unforgiving world of decay, fear, and hard choices.': 'Krutý svět plný zmaru, strachu a těžkých rozhodnutí.',
  'No jokes; scenes stay straight.': 'Bez vtipů; scény se berou vážně.',
  'Rare dry asides; no slapstick.': 'Vzácné suché poznámky, bez grotesky.',
  'Light banter and wry observations.': 'Lehké žertování a ironické poznámky.',
  'Comedic timing and absurd situations.': 'Komediální načasování i absurdní situace.',
  'Story detail': 'Míra detailu příběhu',
  'Choose how much descriptive prose you want between the game facts.': 'Vyber, kolik popisu chceš mezi herními událostmi.',
  'Immersive': 'Pohlcující',
  'Concise': 'Stručně',
  '3–5 sentences': '3–5 vět',
  '1–2 sentences': '1–2 věty',
  'YOUR CHOICES': 'TVOJE ROZHODNUTÍ',
  'Recent journal': 'Nedávné záznamy',
  'entry': 'záznam',
  'entries': 'záznamy',
  'Your first journal entry will appear when you take an action in the adventure.': 'První záznam se objeví, až v dobrodružství něco podnikneš.',
  'FIELD GUIDE': 'PRŮVODCE',
  "Adventurer's tools": 'Nástroje dobrodruha',
  'Reference material and planning tools from the SRD catalog.': 'Příručka a plánovací nástroje z katalogu SRD.',
  'Choose a tool': 'Vybrat nástroj',
  'Spell library': 'Kouzla',
  'Combat balance': 'Vyvazování boje',
  'Spell reference range': 'Rozsah seznamu kouzel',
  'By level': 'Podle úrovně',
  'Full SRD reference': 'Úplný přehled SRD',
  'All levels': 'Všechny úrovně',
  'Search spells, schools or descriptions…': 'Hledat kouzla, školy nebo popisy…',
  'Search spell library': 'Hledat v seznamu kouzel',
  'Filter by spell level': 'Filtrovat podle úrovně kouzla',
  'No spells match that search. Try another name or level.': 'Žádným kouzlům hledání neodpovídá. Zkus jiný název nebo úroveň.',
  'Balance an encounter': 'Vyvážit střet',
  "Estimate a chosen group of monsters against a party's level using XP thresholds.": 'Odhadni obtížnost vybrané skupiny nestvůr podle úrovně družiny a hranic zkušenosti.',
  'This is a planning calculator, not a random encounter roll, and it does not start a fight. Random exploration encounters need a separate game system.': 'Toto je plánovací kalkulačka, nejde o náhodný hod na střet a boj nezahájí. Náhodné průzkumné střety vyhodnocuje samostatná herní mechanika.',
  'Your party level': 'Úroveň družiny',
  'Decrease party level': 'Snížit úroveň družiny',
  'Increase party level': 'Zvýšit úroveň družiny',
  'Monster': 'Nestvůra',
  'Number of monsters': 'Počet nestvůr',
  'Decrease monster count': 'Snížit počet nestvůr',
  'Increase monster count': 'Zvýšit počet nestvůr',
  'Calculating…': 'Počítám…',
  'Rate this encounter': 'Vyhodnotit střet',
  'ENCOUNTER RATING': 'HODNOCENÍ STŘETU',
  'QUICK REFERENCE': 'RYCHLÝ PŘEHLED',
  'At a glance': 'Stručně',
  'Species': 'Rasy',
  'Classes': 'Povolání',
  'SRD feats': 'Dovednosti SRD',
  'Background': 'Původ',
  'YOUR PREFERENCES': 'TVÉ PREFERENCE',
  'Manage how each adventure turn is narrated.': 'Uprav, jak se líčí jednotlivé tahy dobrodružství.',
  'AVAILABLE ADVENTURE MANA': 'DOSTUPNÁ DOBRODRUŽNÁ MANA',
  'THE STORYTELLER': 'VYPRAVĚČ',
  'STORYTELLER MODE': 'REŽIM VYPRAVĚČE',
  'Free offline storyteller — no narrator credits charged.': 'Bezplatný offline vypravěč — kredity vypravěče se neúčtují.',
  'Narrator credits may be used for changed story turns.': 'Za změněné příběhové tahy se mohou použít kredity vypravěče.',
  'Paid narration delivered.': 'Placené vyprávění doručeno.',
  'Narrator credits used.': 'kreditů vypravěče použito.',
  'Paid narration was unavailable. Credits were returned.': 'Placené vyprávění nebylo dostupné. Kredity byly vráceny.',
  'No narrator credits were used for this turn.': 'V tomto tahu se nepoužily žádné kredity vypravěče.',
  'Choose narration quality': 'Vyber kvalitu vyprávění',
  'This build does not process payments. No real-money purchase can be made from the Mini App.': 'Tato verze nezpracovává platby. V Mini App nelze nakoupit za skutečné peníze.',
  'HOW IT WORKS': 'JAK TO FUNGUJE',
  'Adventure Mana': 'Dobrodružná mana',
  'Pays for a story turn when the game state changes. Balance is shared by your Telegram account.': 'Platí za tah příběhu, když se změní stav hry. Zůstatek se sdílí v rámci tvého účtu Telegram.',
  'When is the storyteller using AI?': 'Kdy vypravěč používá AI?',
  'Lite always uses the built-in offline storyteller for free. Normal charges narrator credits only when an external provider (for example NVIDIA NIM or Groq) is configured and delivers paid narration. Local Ollama is not billed on Normal. Pro is disabled in closed beta. Tiers never change game rules.': 'Lite vždy zdarma používá vestavěný offline vypravěč. Normal účtuje kredity jen při nakonfigurovaném externím providerovi (např. NVIDIA NIM nebo Groq) a doručené placené naraci. Lokální Ollama se na Normal neúčtuje. Pro je v closed beta vypnuté. Úrovně nemění herní pravidla.',
  'CONTENT CREDITS': 'ZDROJE OBSAHU',
  'SRD 5.1 license': 'Licence SRD 5.1',
  'Show attribution and license': 'Zobrazit atribuci a licenci',
  'the official SRD page': 'oficiální stranka SRD',
  'Creative Commons Attribution 4.0 International License': 'mezinárodní licence Creative Commons Attribution 4.0',
  'Language': 'Jazyk',
  'English': 'Angličtina',
  'Czech (no diacritics)': 'Čeština',
  Czech: 'Čeština',
  'A HERO FOR YOUR STORY': 'HRDINA PRO TVŮJ PŘÍBĚH',
  'CHARACTER CREATION': 'TVORBA POSTAVY',
  'Path': 'Cesta',
  Skills: 'Dovednosti',
  'Race': 'Rasa',
  'Class': 'Povolání',
  'Identity': 'Identita',
  'Review': 'Shrnutí',
  'Back': 'Zpět',
  'How do you want to begin?': 'Jak chceš začít?',
  'Choose a ready-made adventurer or shape your own from the ground up.': 'Vyber si předpřipraveného dobrodruha nebo si vytvoř vlastního od základu.',
  'Create your own': 'Vytvořit vlastního',
  'Choose a species, class and the mood of your campaign.': 'Vyber si rasu, povolání a náladu kampaně.',
  'Every character is saved to your Telegram account.': 'Každá postava se ukládá k tvému účtu Telegram.',
  'Choose a species': 'Vyber rasu',
  'Each species brings its own traits and a different way to see the world.': 'Každá rasa má vlastní vlastnosti a jiný pohled na svět.',
  'lineages': 'linie',
  'Choose a class': 'Vyber povolání',
  'Your class shapes your strengths, defenses and place in a fight.': 'Povolání určuje tvé silné stránky, obranu a roli v boji.',
  'Primary:': 'Hlavní vlastnost:',
  'Second Wind and a fighting style you can use in the first fight.':
    'Druhý dech a bojový styl, které použiješ už v prvním souboji.',
  'Sneak Attack and Expertise on the skills you choose.':
    'Kradmý útok a Odbornost v dovednostech, které si vybereš.',
  'Healing, Bless, and Life Domain support in a fight.':
    'Léčení, Bless a podpora Domény života v boji.',
  'Cantrips and a small spellbook for the first adventure.':
    'Triky a malá kniha kouzel pro první dobrodružství.',
  'armor': 'zbroj',
  'SRD path:': 'Cesta SRD:',
  'Saving throws:': 'Záchranné hody:',
  'none': 'žádná',
  'Weapons:': 'Zbraně:',
  'The engine assigns starting abilities and combat statistics automatically. Subclass features are reference information and are not yet applied in play.': 'Hra automaticky nastaví počáteční vlastnosti a bojové statistiky. Informace o specializaci jsou pouze referenční a zatím se ve hře neuplatňují.',
  'STEP': 'KROK',
  'of': 'z',
  'traits': 'vlastnosti',
  'Reference lineages:': 'Rasové linie:',
  'training': 'výcvik',
  'strength': 'síla',
  'dexterity': 'obratnost',
  'constitution': 'odolnost',
  'intelligence': 'inteligence',
  'wisdom': 'moudrost',
  'charisma': 'charisma',
  'light': 'světlý',
  'balanced': 'vyvážený',
  'dark': 'temný',
  'grimdark': 'pochmurný',
  'rare': 'občasný',
  'frequent': 'častý',
  'comedy': 'komediální',
  'easy': 'lehká',
  'normal': 'normální',
  'hard': 'těžká',
  'guardian': 'Strážce',
  'duelist': 'Duelista',
  'archer': 'Lučišník',
  'scout': 'Zvěd',
  'warpriest': 'Válečný kněz',
  'scholar': 'Učenec',
  'wizard': 'čaroděj',
  'fighter': 'bojovník',
  'ranger': 'hraničář',
  'rogue': 'tulák',
  'barbarian': 'barbar',
  'human': 'člověk',
  'elf': 'elf',
  'half_orc': 'půlork',
  'Human': 'Člověk',
  'Elf': 'Elf',
  'Half Orc': 'Půlork',
  'Wizard': 'Čaroděj',
  'Fighter': 'Bojovník',
  'Ranger': 'Hraničář',
  'Rogue': 'Tulák',
  'Dwarf': 'Trpaslík',
  'Halfling': 'Hobit',
  'Cleric': 'Klerik',
  'dwarf': 'trpaslík',
  'halfling': 'hobit',
  'cleric': 'klerik',
  'Barbarian': 'Barbar',
  'Tank': 'Obrance',
  'Skirmisher': 'Bojovník v pohybu',
  'Healer': 'Lékař',
  'Support': 'Podpora',
  'kobold': 'kobold',
  'goblin': 'goblin',
  'wolf': 'vlk',
  'bandit': 'bandita',
  'ghoul': 'ghul',
  'ogre': 'obr',
  'lite': 'základní',
  'Lite': 'Lite',
  'Free narration for the core game loop.': 'Základní herní tahy jsou zdarma.',
  'Built-in offline storyteller; free changed turns.': 'Vestavěný offline vypravěč; změněné tahy zdarma.',
  'External AI narration when configured; 1.0 ⚡ per delivered paid turn.': 'Externí AI vyprávění při nakonfigurovaném providerovi; 1,0 ⚡ za doručený placený tah.',
  'Disabled in closed beta until OpenRouter is available.': 'V closed beta vypnuto, dokud není k dispozici OpenRouter.',
  'Normal': 'Normální',
  'Pro': 'Pokročilá',
  'pro': 'pokročilá',
  'Fast and economical.': 'Rychlá a úsporná volba.',
  'Balanced for most turns.': 'Vyvážená pro většinu tahů.',
  'Highest reasoning.': 'Nejlepší uvažování.',
  '/ changed turn': '/ změněný tah',
  'Showing spell levels up to': 'Zobrazuji kouzla do úrovně',
  ', based on your character level. This full reference library is broader than your spellbook; class spell lists and known spells are not enforced yet in this library view. Use the game screen to see spells available to your character.': ', podle úrovně postavy. Tento úplný přehled je širší než tvůj seznam kouzel; v této knihovně se seznam povolání a naučená kouzla nefiltrují. Dostupná kouzla najdeš na herní obrazovce.',
  'This character does not currently have spell levels in the rules progression. Paladins and rangers gain their first spell slots at level 2. Open the full reference to browse SRD spells.': 'Tato postava zatím nemá podle pravidel úroveň kouzel. Paladin a hraničář získají první pozice na 2. úrovni. V úplném přehledu můžeš prohlížet kouzla SRD.',
  'Showing': 'Zobrazeno',
  'of more': 'z více',
  'spells': 'kouzel',
  'through level': 'do úrovně',
  'Search results are limited to 60 entries at a time. This library is only a reference; the game picker shows your class spells. Only selected damage and healing spells currently have modeled effects.': 'Výsledky hledání jsou omezeny na 60 záznamů. Jde pouze o přehled; herní výběr ukazuje kouzla tvého povolání. Skutečný efekt mají zatím jen některá útočná a léčivá kouzla.',
  'A rules reference only — use your own judgment for encounters that depend on the scene or character abilities.': 'Jde pouze o přehled pravidel — u střetů závislých na situaci nebo schopnostech postavy použij vlastní úvahu.',
  'Medium': 'Střední',
  'The thread of the weave has slipped.': 'Nit osudu se přetrhla.',
  'The storyteller lost its connection. Check narrator tier and connection, then try again.': 'Vypravěč ztratil spojení. Zkontroluj úroveň vypravěče a spojení a zkus to znovu.',
  'Open settings': 'Otevřít nastavení',
  'Try again': 'Zkusit znovu',
  Dismiss: 'Zavřít',
  'Action not performed': 'Akce nebyla provedena',
  'Needs clarification': 'Potřebuji upřesnění',
  'Story moment': 'Příběhový okamžik',
  'No rules changed yet': 'Pravidla se zatím nezměnila',
  'Technical detail': 'Technický detail',
  'Doupě Draka is weighing your fate…': 'Doupě Draka zvažuje tvůj osud…',
  'The narrator is still writing this moment…': 'Vypravěč ještě píše tento okamžik…',
  'Dice settled — story text is on its way…': 'Kostky padly — text příběhu je na cestě…',
  'Lite narrator is shaping your beat…': 'Lite vypravěč utváří další beat…',
  'Lite narrator is writing the next beat…': 'Lite vypravěč píše další beat…',
  'Lite narrator is still drafting — hang on…': 'Lite vypravěč ještě píše — chvíli vydrž…',
  'Cancel this turn': 'Zrušit tento tah',
  'Easy': 'Lehká',
  'Hard': 'Těžká',
  'Deadly': 'Smrtící',
  'Thresholds for this party': 'Hranice pro tuto družinu',
  'STEP 2 · YOUR PEOPLE': 'KROK 2 · TVOJE RASA',
  'STEP 3 · YOUR TRAINING': 'KROK 3 · TVŮJ VÝCVIK',
  'STEP 4 · YOUR CAMPAIGN': 'KROK 4 · TVOJE KAMPAŇ',
  'Give your story a tone': 'Vyber tón příběhu',
  'These settings guide the narrator and combat challenge. You can change them later.': 'Tato nastavení určují styl vyprávění a obtížnost boje. Později je můžeš změnit.',
  'Character name': 'Jméno postavy',
  'What are you called?': 'Jak se jmenuješ?',
  'A little room to learn': 'Prostor na seznámení se hrou',
  'A fair challenge': 'Spravedlivá výzva',
  'Enemies hit harder': 'Nepřátelé zasahují silněji',
  'Story mood': 'Nálada příběhu',
  'STEP 5 · READY TO BEGIN': 'KROK 5 · PŘIPRAVENÍ ZAČÍT',
  'Meet your adventurer': 'Tvůj hrdina',
  'A first look at the hero who will enter the Whispering Cellar.': 'První pohled na hrdinu, který vstoupí do Šeptajícího sklepa.',
  'SPECIES': 'RASA',
  'CLASS': 'POVOLÁNÍ',
  'CHALLENGE': 'OBTÍŽNOST',
  'speed': 'rychlost',
  'hit die': 'kostka života',
  'focus': 'záměr',
  'story': 'příběh',
  'The game engine sets your starting abilities, equipment, known or prepared spells and spell slots. Only a small set of spell effects is modeled so far.': 'Hra nastaví tvé počáteční vlastnosti, výbavu, naučená nebo připravená kouzla a sloty. Skutečný efekt má zatím jen malá skupina kouzel.',
  'Creating your hero…': 'Vytvářím hrdinu…',
  'Enter the adventure': 'Vstoupit do dobrodružství',
  'Continue': 'Pokračovat',
  'You have fallen': 'Padl jsi',
  'Revive hero': 'Obnovit hrdinu',
  'Back to Hub': 'Zpět do přehledu',
  'Reviving…': 'Obnovuji…',
  'Revival costs 10% of carried gold (minimum 1 gp) when you have gold.': 'Obnova stojí 10 % zlata, které máš u sebe (minimálně 1 zl), pokud nějakou máš.',
  'Could not revive the hero.': 'Hrdinu se nepodařilo obnovit.',
  'The lost shrine bell': 'Ztracený chrámový zvon',
  'Return Caldus’s stolen bell and quiet the Vault of Echoes.': 'Vrať Caldusovi ukradený zvon a utiš Komnatu ozvěn.',
  'MAIN QUEST': 'HLAVNÍ ÚKOL',
  'COMBAT': 'BOJ',
  'Combat progress': 'Průběh boje',
  '60+ ft': '60+ ft',
  'Battlefield distance {distance} ft': 'Vzdálenost na bojišti: {distance} ft',
  'You': 'Hrdina',
  'Foe': 'Protivník',
  'VICTORY': 'VÍTĚZSTVÍ',
  'Victory': 'Vítězství',
  '{foe} is defeated.': '{foe} je poražen.',
  'Experience gained: +{amount} XP': 'Zkušenost: +{amount} XP',
  'Gold gained: +{amount} gp': 'Zlato: +{amount} zl',
  'You can rest, heal, and try the fight again when ready.':
    'Můžeš odpočívat, léčit se a do boje se vrátit, až budeš připraven.',
  'Combat in progress': 'Probíhá boj',
  'Return to the fight': 'Vrátit se do boje',
  'Your turn — return to Play to choose an action.':
    'Tvůj tah — vrať se do Hry a zvol akci.',
  'A fight is still open — return to Play to finish it.':
    'Boj stále běží — vrať se do Hry a dokonči ho.',
  'Your turn — choose an action in Play.': 'Tvůj tah — zvol akci v Hře.',
  'Enemy turn — return to Play to see the next beat.':
    'Tah nepřítele — vrať se do Hry kvůli dalšímu úderu.',
  'Your turn — drink a potion here or return to Play for attacks.':
    'Tvůj tah — vypij lektvar tady, nebo se vrať do Hry k útokům.',
  'Combat in progress — potions work on your turn; attacks stay on the Play tab.':
    'Probíhá boj — lektvary fungují v tvém tahu; útoky zůstávají v Hře.',
  'Enemy turn in combat — wait before drinking a potion or swapping gear.':
    'Tah nepřítele v boji — počkej, než vypiješ lektvar nebo vyměníš výstroj.',
  'Set out': 'Vydat se',
  'No description yet for this place.': 'K tomuto místu zatím není popis.',
  'You are already here.': 'Už jsi tady.',
  'This route is not open yet.': 'Tahle cesta ještě není otevřená.',
  'Discovered': 'Objeveno',
  'Spells': 'Kouzla',
  'No spells known yet.': 'Zatím neznáš žádná kouzla.',
  'Not modeled in MVP': 'V MVP bez modelu',
  'Close': 'Zavřít',
  'Character hub': 'Postava',
  'Open world map': 'Otevřít mapu světa',
  'World map and travel': 'Mapa světa a cestování',
  'Scene coaching': 'Nápověda ke scéně',
  'View current quest': 'Zobrazit aktuální úkol',
  'The Bell Warden requires at least level {minLevel}. You are level {level}. Gain experience through fights and exploration before you challenge the boss in the pit.':
    'Strážce zvonu vyžaduje alespoň {minLevel}. úroveň. Jsi na úrovni {level}. Získej zkušenost v bojích a průzkumu, než v jámě vyzveš bosse.',
  'CURRENT OBJECTIVE': 'AKTUÁLNÍ CÍL',
  'What next?': 'Co dál?',
  'Still open': 'Stále otevřené',
  'They remember': 'Pamatují si',
  'Find out what happened to the shrine bell': 'Zjisti, co se stalo se chrámovým zvonem',
  'Further objectives unlock as you meet people along the way.': 'Další cíle se odemknou, až potkáš lidi na cestě.',
  'Locked — complete the shrine bell quest first.': 'Zamčeno — nejdřív dokonči úkol se zvonem u svatyně.',
  'Locked — ask Caldus at the shrine about the Green Hand tolls, then the Moonbroken Landing opens beyond the Goblin Market.':
    'Zamčeno — zeptej se Calduse ve svatyni na mýtné Zelené ruky, pak se za tržištěm skřetů otevře Přístaviště zlomeného měsíce.',
  'Return to the Shrine of the Forgotten and speak with Caldus again to learn the way to the Vault of Echoes.':
    'Vrať se do Svatyně zapomenutých a znovu promluv s Caldusem — po vrácení zvonu ti prozradí cestu do Krypta ozvěn.',
  'This path is not open yet.': 'Tato cesta zatím není otevřená.',
  'A cold draft curls around the old stone stairs.': 'Studený průvan obtéká staré kamenné schody.',
  'Mara, a lantern-bearing scavenger, warns that something follows the waterway.': 'Mara s lucernou varuje, že po kanálu něco kráčí.',
  'A quiet caretaker named Caldus asks you to return a stolen shrine bell.': 'Tichý správce Caldus tě prosí o návrat ukradeného chrámového zvonu.',
  'Goblin trader Nib watches from a stall of mismatched charms and stolen bells.': 'Gobliní obchodník Nib pozoruje z pultu plného amuletů a ukradených zvonů.',
  'Damp stone amplifies every footstep; broken bells hang from rusted chains.':
    'Vlhký kámen zesiluje každý krok; z rezavých řetězů visí rozbité zvony.',
  'A hulking Bell Warden stirs, shackled bells rattling on its rusted armor.':
    'Mohutný Strážce zvonu se probouzí, řetězy a zvony cinkají na zrezivělé zbroji.',
  'Talk & NPCs': 'Rozhovory a NPC',
  'Discoveries': 'Objevy a průzkum',
  'Quest beats': 'Questové události',
  'Rewards & consequences': 'Odměny a následky',
  'Rolls and outcomes': 'Hody a výsledky',
  'What you have learned': 'Co už víš',
  'Optional leads': 'Volitelné stopy',
  'Preparation for the Bell Warden': 'Příprava na Strážce zvonu',
  Pending: 'Čeká',
  'Action available': 'Lze jednat',
  Used: 'Použito',
  'Story knowledge': 'Znalost příběhu',
  'Stolen shrine goods': 'Ukradené svatynní zboží',
  'You secured proof that bandits fenced stolen shrine goods. The ledger in your pack is evidence.':
    'Máš důkaz, že bandité prodávali ukradené svatynní zboží. Účetní kniha v batohu je důkaz.',
  'You carry proof and the Shrine goods ledger. Confront Nib at the Goblin Market to settle the theft.':
    'Neseš důkaz i Účetní knihu svatynního zboží. Na Gobliním tržišti konfrontuj Niba kvůli krádeži.',
  'Nib owes you a one-time healing potion discount. The ledger remains evidence you can still show Caldus.':
    'Nib ti dluží jednorázovou slevu na lektvar. Kniha zůstává důkazem pro Calduse.',
  'Nib honored your potion discount. Keep the ledger — Caldus can still study it for the Vault.':
    'Nib splnil slevu na lektvar. Kniha zůstává — Caldus z ní může čerpat pro Kryptu.',
  'Nib paid you 5 gp to bury the scandal. The ledger still documents the theft for Caldus.':
    'Nib ti zaplatil 5 zl. za umlčení skandálu. Kniha stále dokumentuje krádež pro Calduse.',
  'Caldus studied the ledger — the shrine briefing for the Bell Chorus is recorded below.':
    'Caldus knihu prostudoval — návod ke Sboru zvonů je zaznamenán níže.',
  'Forgotten Crypt relic': 'Relikvie zapomenuté krypty',
  'You claimed the echo-touched relic and secured the shard from the sarcophagus.':
    'Získal jsi relikvii dotčenou ozvěnou a střep ze sarkofágu.',
  'The sarcophagus yielded a lead. Investigate further in the Forgotten Crypt to secure the relic.':
    'Sarkofág dal stopu. V Zapomenuté kryptě pokračuj v pátrání, abys relikvii zajistil.',
  'Vault prisoner': 'Vězeň v kryptě',
  'You are inside Caldus’s vault — search for optional prep, then reach level 3 before the Bell Warden’s Pit.':
    'Jsi uvnitř Caldusovy krypty — hledej nepovinnou přípravu a pak dosáhni 3. úrovně před vstupem do Jámy Zvonového strážce.',
  'You lifted silt-stained crate seals from the Underground River. Report them to Caldus at the Shrine of the Forgotten — shrine coin and the coda follow the proof.':
    'Získal jsi z Podzemní řeky pečetě beden potřísněné bahnem. Oznam je Caldusovi ve Svatyni Zapomenutých — důkaz přinese svatynní odměnu a coda.',
  'Caldus has your river seals on record — return to the Shrine of the Forgotten to close the Green Hand brass war and hear what still hums wrong in the crypt.':
    'Caldus má říční pečetě zaznamenané — vrať se do Svatyně Zapomenutých, uzavři mosaznou válku Zelené ruky a zjisti, co v kryptě stále zní špatně.',
  'You erased the crypt warning — Caldus keeps a hollow quiet at the shrine; muted brass dust already bought your hushed steps downstream.':
    'Vymazal jsi varování krypty — Caldus ve svatyni drží duté ticho; ztlumený mosazný prach už koupil tvé tiché kroky po proudu.',
  'You freed the chained scribe in the Vault of Echoes.': 'Osvobodil jsi spoutaného písaře v Komnatě ozvěn.',
  'You left the chained figure in the Vault of Echoes.': 'Nechal jsi spoutanou postavu v Komnatě ozvěn.',
  'A hooded prisoner is chained in the Vault of Echoes. Free them or move on — the choice is still open at the vault.':
    'V Komnatě ozvěn je spoutaný vězeň. Osvoboď ho, nebo jdi dál — volba je stále otevřená v kryptě.',
  'Caldus and the bandit ledger': 'Caldus a banditská kniha',
  'You used Caldus’s Bell Chorus coaching — the first Wisdom save against the chorus was at DC 11 instead of 13.':
    'Využil jsi Caldusovo vedení ke Sboru zvonů — první záchrana Moudrostí byla DC 11 místo 13.',
  'Bell Chorus preparation — the first Wisdom save DC is reduced from 13 to 11 (one use during the Bell Warden fight).':
    'Příprava ke Sboru zvonů — první DC záchrany Moudrostí je sníženo z 13 na 11 (jednou při boji se Strážcem zvonu).',
  'Show Caldus the bandit ledger at the Shrine — he may reveal how to resist the Bell Chorus more easily.':
    'Ukaž Caldusovi banditskou knihu ve svatyni — může prozradit, jak snáze odolat Sboru zvonů.',
  'Echo shard insight': 'Vhled ze střepu ozvěny',
  'You spent the shard’s insight — your first attack against the Bell Warden already had advantage.':
    'Vhled ze střepu je utracen — tvůj první útok proti Strážci zvonu už měl výhodu.',
  'The consumed shard mapped a flaw in the Warden’s bells — your first attack against the Bell Warden has advantage.':
    'Spotřebovaný střep odhalil vadu ve zvonech Strážce — první útok proti Strážci zvonu má výhodu.',
  'Echo shard': 'Střep ozvěny',
  'Use once at the Vault of Echoes to reveal the Bell Warden\'s weakness, or at the Underground River to part the black water. The shard is consumed.':
    'Jednou jej použij v Komnatě ozvěn k odhalení slabiny Strážce zvonu, nebo v Podzemní řece k rozestoupení černé vody. Střep se spotřebuje.',
  'White shard': 'Bílý střep',
  'Crafting material from dismantled spare gear. Five white shards fuse into one green shard.':
    'Materiál z rozebrané výbavy. Pět bílých střepů složíš v jeden zelený střep.',
  'Collect five White shards, then use Fuse white shards from the pack.':
    'Nasbírej pět bílých střepů a pak v batohu použij Složit bílé střepy.',
  'Return it to Caldus from the Play tab at the Shrine of the Forgotten — not from the pack.':
    'Vrať ho Caldusovi na kartě Hrát u Svatyně zapomenutých — ne z batohu.',
  'Use from the Play tab at the Goblin Market to confront Nib or at the Shrine to present it to Caldus — not from the pack.':
    'Použij ho na kartě Hrát na Gobliním tržišti ke konfrontaci Niba nebo u Svatyně k předání Caldusovi — ne z batohu.',
  'Collect five Green shards to fuse a catalog item, or select an equipped weapon and use Imbue magic weapon with Spark residue.':
    'Nasbírej pět zelených střepů a slož katalogový předmět, nebo vyber nasazenou zbraň a s jiskrovým zbytkem použij Očarovat magickou zbraní.',
  'Carry it with a Green shard, then select an equipped weapon and use Imbue magic weapon from the pack.':
    'Měj ho u sebe se zeleným střepem, pak vyber nasazenou zbraň a v batohu použij Očarovat magickou zbraní.',
  'At the Vault of Echoes, use the echo shard once to reveal the Bell Warden’s bell weakness (the shard is consumed).':
    'V Komnatě ozvěn jednou použij střep ozvěny a odhal slabost zvonů Strážce (střep se spotřebuje).',
  'Freed vault scribe': 'Osvobozený písař z krypty',
  'The scribe you freed still echoes through the vault — a one-time opening that interferes with the Bell Warden’s reaction in round one.':
    'Osvobozený písař stále rezonuje v kryptě — jednorázová výhoda, která v 1. kole ruší reakci Strážce zvonu.',
  'Abandoned prisoner': 'Opomenutý vězeň',
  'Guilt over the chained prisoner sharpens Vault hazards — Wisdom saves there are 2 harder (DC +2) where the falling stones trap applies.':
    'Vina z opuštěného vězně zpřísní pasti v kryptě — záchrany Moudrostí tam jsou o 2 těžší (DC +2), kde platí past padajících kamenů.',
  'Sage research': 'Výzkum mudrce',
  'You know what to watch for when the Bell Chorus rings — story knowledge that helps you brace mentally (it does not change save DCs on its own).':
    'Víš, na co si dát pozor při Sboru zvonů — znalost příběhu, která pomůže psychicky (sama o sobě nemění DC záchran).',
  'Evidence of stolen shrine goods carried from the bandit camp.':
    'Důkaz ukradeného svatynního zboží z banditského tábora.',
  'You can confront Nib with it at the Goblin Market.':
    'Na Gobliním tržišti s ní můžeš konfrontovat Niba.',
  'Nib still owes your one-time potion discount; the ledger remains yours.':
    'Nib stále dluží jednorázovou slevu na lektvar; kniha zůstává u tebe.',
  'Nib honored your discount; the ledger is still valid evidence.':
    'Nib slevu splnil; kniha je stále platný důkaz.',
  'Nib paid you gold, but the ledger still documents the theft.':
    'Nib ti zaplatil zlato, ale kniha stále dokumentuje krádež.',
  'You can also present it to Caldus at the Shrine for Bell Chorus insight.':
    'Můžeš ji také předložit Caldusovi ve svatyni kvůli vhledu ke Sboru zvonů.',
  'Has a special use in the Vault of Echoes — resonate with the bells once to reveal the Bell Warden’s weakness (consumes the shard).':
    'Má zvláštní použití v Komnatě ozvěn — jednou rezonuj se zvony a odhal slabost Strážce zvonu (střep se spotřebuje).',
  'From your journal': 'Z deníku',
  'Full journal': 'Celý deník',
  'Open map': 'Otevřít mapu',
  'Caldus told you the shrine bell was stolen — the Vault of Echoes grows louder every night.':
    'Caldus ti řekl, že ukradli chrámový zvon – Komnata ozvěn je každou noc hlasitější.',
  'You secured the shrine bell from Nib at the Goblin Market.':
    'Získal jsi chrámový zvon od Niba na Gobliním tržišti.',
  'You found a lead on the stolen shrine bell.':
    'Našel jsi stopu ke ukradenému chrámovému zvonu.',
  'You returned the bell to Caldus; the shrine falls quiet again.':
    'Vrátil jsi zvon Caldusovi; svatyně zase utichne.',
  'Caldus revealed the path to the Vault of Echoes beneath the cellar.':
    'Caldus odkryl cestu do Komnaty ozvěn pod sklepem.',
  "Nib's stall may know where the stolen shrine brass went — ask him about the shrine bell.":
    'Nibův stánek možná ví, kam zmizela ukradená chrámová mosaz — zeptej se ho na chrámový zvon.',
  'Descend into the Vault of Echoes':
    'Sestup do Komnaty ozvěn',
  'From the shrine, descend into the Vault of Echoes — survive the first descent and grow strong enough (at least level 3) before the Bell Warden.':
    'Ze svatyně sestup do Komnaty ozvěn — přežij první sestup a zesíl (alespoň 3. úroveň) před Zvonovým strážcem.',
  'The Vault of Echoes stands open — descend from the shrine (or through the Sunken Corridor) before the Bell Warden\'s Pit.':
    'Komnata ozvěn je otevřená — sestup ze svatyně (nebo přes Potopenou chodbu) před Jámou Zvonového strážce.',
  "The Vault of Echoes stands open through the Sunken Corridor — prepare before the Bell Warden's Pit.":
    'Komnata ozvěn je otevřená přes Potopenou chodbu — připrav se, než vstoupíš do Jámy Strážce zvonu.',
  "You are strong enough — the Bell Warden's Pit waits through the sealed descent.":
    'Jsi dost silný — Jáma Strážce zvonu čeká za zapečetěným sestupem.',
  'The Bell Warden\'s silence marks the end of this chapter.':
    'Ticho Strážce zvonu uzavírá tuhle kapitolu.',
  'Caldus waits to hear how the Bell Warden fell — and what still stirs below.':
    'Caldus čeká, až uslyší, jak Strážce zvonu padl — a co ještě víří v hlubinách.',
  'The sealed route to the Vault of Echoes is open.':
    'Zapečetěná cesta do Komnaty ozvěn je otevřená.',
  'You defeated the Bell Warden and ended the echo-threat for now.':
    'Porazil jsi Strážce zvonu a načas utišil hrozbu ozvěn.',
  'Caldus heard how the Warden fell — and named the Green Hand tolls at the Moonbroken Landing.':
    'Caldus slyšel, jak Strážce padl — a pojmenoval mýtné Zelené ruky u Přístaviště zlomeného měsíce.',
  'You took Caldus\'s charge to silence the false Green Hand tolls.':
    'Přijal jsi od Calduse úkol utišit falešné mýto Zelené ruky.',
  'The Moonbroken Landing no longer rings for the Green Hand.':
    'Přístaviště zlomeného měsíce už nezvoní pro Zelenou ruku.',
  'A Green Hand runner recognizes a paying customer. They offer a sealed tip for 2 gp later — customer, not enemy — and say the Soft Ledger Cut opens for coin, not steel.':
    'Běžec Zelené ruky tě pozná jako platícího zákazníka. Později nabídne zapečetěný tip za 2 zl — zákazník, ne nepřítel — a řekne, že Výřez měkké účetní knihy se otevírá za mince, ne za ocel.',
  'Gold bought the quiet at Moonbroken Landing — the courier and north yard still move stolen shrine metal.':
    'Zlato koupilo ticho na Přístavišti zlomeného měsíce — kurýr a severní dvůr pořád přesouvají ukradenou chrámovou mosaz.',
  'Steel cut the false toll rope — follow the courier and ledger before the yard hears how loud you were.':
    'Ocel přeřízla falešné mýtné lano — sleduj kurýra a účetní knihu, než se dvůr dozví, jak hlasitý jsi byl.',
  'The toll is quiet but the courier and north yard still move stolen shrine metal.':
    'Mýto ztichlo, ale kurýr a severní dvůr pořád přesouvají ukradenou chrámovou mosaz.',
  'The river seals are proof enough — return to Caldus at the Shrine of the Forgotten to close the brass ledger.':
    'Říční pečetě jsou dostatečným důkazem — vrať se ke Caldusovi do Svatyně zapomenutých a uzavři mosaznou účetní knihu.',
  'Sera\'s crate seals are proof enough — return to Caldus at the Shrine of the Forgotten before camp heat rises.':
    'Serainy pečetě beden jsou dostatečným důkazem — vrať se ke Caldusovi do Svatyně zapomenutých, než vzroste žár tábora.',
  'Sera’s crate seals are proof enough — return to Caldus at the Shrine of the Forgotten before camp heat rises.':
    'Serainy pečetě beden jsou dostatečným důkazem — vrať se ke Caldusovi do Svatyně zapomenutých, než vzroste žár tábora.',
  'Vex\'s manifests are proof enough — return to Caldus at the Shrine of the Forgotten before chasing the wharf lead.':
    'Vexovy manifesty jsou dostatečným důkazem — vrať se ke Caldusovi do Svatyně zapomenutých, než vyrazíš po stopě mola.',
  'The manifests are proof enough — return to Caldus at the Shrine of the Forgotten before chasing the wharf lead.':
    'Manifesty jsou dostatečným důkazem — vrať se ke Caldusovi do Svatyně zapomenutých, než vyrazíš po stopě mola.',
  'Vex’s manifests are proof enough — return to Caldus at the Shrine of the Forgotten before chasing the wharf lead.':
    'Vexovy manifesty jsou dostatečným důkazem — vrať se ke Caldusovi do Svatyně zapomenutých, než vyrazíš po stopě mola.',
  'The false toll is quiet — follow the courier, ledger, and yard before the wharf.':
    'Falešné mýto ztichlo — sleduj kurýra, účetní knihu a dvůr, než dorazíš k molu.',
  'You open the soft-bound ledger under chalk light. Shrine brass routes crawl north without false bells.':
    'Otevřeš měkce vázanou knihu pod světlem křídy. Trasy chrámové mosazi míří na sever bez falešných zvonů.',
  'The false toll is quiet — the campaign road beyond the market remains open.':
    'Falešné mýto ztichlo — cesta kampaně za trhem zůstává otevřená.',
  'False Green Hand tolls still ring at the Moonbroken Landing — ask the price, persuade, pay, or cut the rope.':
    'Falešné mýto Zelené ruky stále zní u Přístaviště — zeptej se na cenu, přesvědč, zaplať, nebo přeřízni lano.',
  'False Green Hand tolls still ring at the Moonbroken Landing — ask the price, talk him down, bluff or threaten once, pay, or cut the rope.':
    'Falešné mýto Zelené ruky stále zní u Přístaviště — zeptej se na cenu, přemluv ho, jednou zkus bluf nebo hrozbu, zaplať, nebo přeřízni lano.',
  'Persuasion is spent at the Moonbroken Landing — pay the toll or cut the false toll rope with steel.':
    'Přesvědčování je u Přístaviště zlomeného měsíce vyčerpané — zaplať mýto, nebo přeřízni falešné mýtné lano ocelí.',
  'Rell holds a false Green Hand toll at Moonbroken Landing. Ask the price, talk him down, bluff or threaten once, pay the toll, or cut the rope.':
    'Rell drží falešné mýto Zelené ruky u Přístaviště. Zeptej se na cenu, přemluv ho, jednou zkus bluf nebo hrozbu, zaplať mýto, nebo přeřízni lano.',
  'Fear opened the Moonbroken pier. Show the courier mark at Soft Ledger or Vex, but Green Hand fences remember the threat.':
    'Strach otevřel Přístaviště. Ukaž poselský znak u Soft Ledgeru nebo Vexe, ale překupníci Zelené ruky si hrozbu pamatují.',
  'A courier lie opened the Moonbroken pier. Show the mark at Soft Ledger, but Vex will test whether the introduction was true.':
    'Poselská lež otevřela Přístaviště. Ukaž znak u Soft Ledgeru, ale Vex ověří, jestli doporučení bylo pravé.',
  'Caldus named the next road — ask him about the Green Hand tolls, then travel past the Goblin Market.':
    'Caldus pojmenoval další cestu — zeptej se na mýtné Zelené ruky a jdi za Gobliní trh.',
  'Ask Caldus what still stirs — he names false Green Hand tolls at the Moonbroken Landing beyond the Goblin Market.':
    'Zeptej se Calduse, co ještě víří — pojmenuje falešné mýto Zelené ruky na Přístavišti zlomeného měsíce za Gobliním trhem.',
  'The cellar can breathe again — tell Caldus the Warden fell, then the campaign continues.':
    'Sklep může znovu dýchat — řekni Caldusovi o pádu Strážce, pak kampaň pokračuje.',
  'Tell Caldus the Warden fell': 'Řekni Caldusovi, že Strážce padl',
  'The brass road is closed': 'Mosazná stezka je uzavřená',
  'Hang a lantern on the quiet ferry': 'Zavěs lucernu na tichý přívoz',
  'Invent your next move': 'Vymysli další tah',
  'Report the Bell Warden’s defeat and hear what still stirs below.':
    'Ohlas porážku Strážce zvonu a vyslechni, co ještě víří v hlubinách.',
  'Caldus waits to hear how the Bell Warden fell — and what still stirs beneath the quiet.':
    'Caldus čeká, až uslyší, jak Strážce zvonu padl — a co ještě víří pod tou tišinou.',
  'Chapter One is done. Travel to the shrine and tell Caldus the Warden fell.':
    'První kapitola je hotová. Jdi do svatyně a řekni Caldusovi, že Strážce padl.',
  'Someone below the shrine needs answers before the echoes spill into the village.':
    'Někdo pod svatyní potřebuje odpovědi dřív, než se ozvěny rozlijí do vesnice.',
  'The Whispering Cellar still holds its secrets — inspect the stone, listen, and follow what you find.':
    'Šeptající sklep stále skrývá svá tajemství — prohlédni kámen, poslouchej a sleduj, co najdeš.',
  'Without the bell, Caldus cannot quiet the Vault — and the echoes will spread.':
    'Bez zvonu Caldus neutlumí Komnatu — ozvěny se rozšíří.',
  'The bell is home, but Caldus still owes you the truth about what lies beneath.':
    'Zvon je doma, ale Caldus ti ještě dluží pravdu o tom, co čeká podzemí.',
  'The Vault of Echoes must be silenced at its source — the Bell Warden waits below.':
    'Komnatu ozvěn je třeba utišit u zdroje — Strážce zvonu čeká dole.',
  'The cellar can breathe again — but deeper halls still whisper.':
    'Sklep zase dýchá — ale hlubší chodby stále šeptají.',
  'Learn who stole the bell and who in the cellar can point you forward.':
    'Zjisti, kdo zvon ukradl a kdo ve sklepě ukáže další směr.',
  'The stone panel and the dark beyond it are the first things this cellar will answer.':
    'Kamenná deska a tma za ní jsou první věci, na které tenhle sklep odpoví.',
  'Caldus trusts you to recover sacred metal before the echoes worsen.':
    'Caldus ti věří, že vrátíš posvátný kov dřív, než ozvěny zesílí.',
  'Nib trades in secrets as much as goods — the bell is the proof Caldus needs.':
    'Nib obchoduje s tajemstvími stejně jako zbožím — zvon je důkaz, který Caldus potřebuje.',
  'Returning the bell restores the shrine and unlocks Caldus’s next counsel.':
    'Vrácení zvonu obnoví svatyni a odemkne Caldusovu další radu.',
  'Only Caldus knows how to reach the Vault once the bell rings true again.':
    'Jen Caldus ví, jak se dostat do Komnaty, až zvon zase zazvoní pravdivě.',
  'The Bell Warden feeds on stolen sound — leave it undefeated and the depths stay hungry.':
    'Strážce zvonu živí se ukradeným zvukem — necháš-li ho, hlubiny zůstanou hladové.',
  'Known places': 'Známá místa',
  'Reachable from here': 'Odtud lze dojít',
  'Quest destination': 'Cíl questu',
  'Quest points toward': 'Quest směřuje k',
  'Your quest leads you here.': 'Tady můžeš pokračovat v úkolu.',
  'Current quest': 'Aktuální quest',
  'Open current quest': 'Otevřít aktuální quest',
  'Map links': 'Odkazy z mapy',
  'Location data is not available yet. Continue your adventure and try again.':
    'Data o lokacích zatím nejsou k dispozici. Pokračuj v dobrodružství a zkus to znovu.',
  'You cannot reach this place from here — travel from a connected location first.':
    'Odtud na toto místo nedorazíš — nejdřív se dostaň na propojenou lokaci.',
  'Not enough narrator credits for this turn. Top up to continue.':
    'Na tento tah nemáš dost kreditů vypravěče. Dobij je a pokračuj.',
  'Character has fallen and can no longer act': 'Hrdina padl a už nemůže jednat.',
  'Action cannot be empty': 'Akce nesmí být prázdná.',
  'Character not found': 'Postava nenalezena.',
  'Character state changed during the turn; retry': 'Stav postavy se během tahu změnil — zkus to znovu.',
  'That scene interaction is no longer available; refresh the scene.': 'Tato interakce už ve scéně není dostupná — scénu jsem načetl znovu.',
  'Character changed while saving settings; retry': 'Postava se změnila při ukládání nastavení — zkus to znovu.',
  'Character changed while updating; retry': 'Postava se změnila při aktualizaci — zkus to znovu.',
  'Character changed while reviving; retry': 'Postava se změnila při oživení — zkus to znovu.',
  'Concurrent idempotency conflict; retry': 'Konflikt souběžných požadavků — zkus to znovu.',
  'Idempotency key belongs to another account': 'Tah se nepodařilo dokončit — zkus to znovu.',
  'Idempotency key belongs to another character': 'Tah se nepodařilo dokončit — zkus to znovu.',
  'Idempotency key was used for a different action': 'Tah se nepovedl sloučit — zkus to znovu.',
  'Pro tier is not available in this build.': 'Úroveň Pro v této verzi není dostupná.',
  'Paid narration tiers require a configured external provider; use lite.':
    'Placené úrovně vypravěče vyžadují externího poskytovatele — použij Lite.',
  'Acrobatics': 'Akrobacie',
  'Animal Handling': 'Zacházení se zvířaty',
  'Arcana': 'Mystika',
  'Athletics': 'Atletika',
  'Deception': 'Klamání',
  'History': 'Historie',
  'Insight': 'Vhled',
  'Intimidation': 'Zastrašování',
  'Investigation': 'Pátrání',
  'Medicine': 'Lékařství',
  'Nature': 'Příroda',
  'Perception': 'Vnímání',
  'Performance': 'Vystupování',
  'Persuasion': 'Přesvědčování',
  'Religion': 'Náboženství',
  'Sleight of Hand': 'Zručnost',
  'Stealth': 'Nenápadnost',
  'Survival': 'Přežití',
  'Versatile': 'Všestrannost',
  '+1 to every ability score at creation.': '+1 ke každému atributu při tvorbě postavy.',
  'One extra language of your choice.': 'Umíš jeden jazyk navíc podle vlastní volby.',
  '60 ft. (ambient light data for future exploration).': '18 m (údaj o okolním světle pro budoucí průzkum).',
  'You can see in dim light within 60 ft. as if it were bright light.': 'V šeru do 18 m vidíš jako za plného světla.',
  'Keen Senses': 'Bystré smysly',
  'Perception skill proficiency.': 'Zdatnost ve vnímání.',
  'You have proficiency in the Perception skill.': 'Ovládáš dovednost Vnímání.',
  'Fey Ancestry': 'Vílí původ',
  'Advantage on saves vs. charm (tagged saves).': 'Výhoda k označeným záchranným hodům proti zmámení.',
  'You have advantage on saves against being charmed, and magic cannot put you to sleep.': 'Máš výhodu k záchranným hodům proti zmámení.',
  'Trance': 'Trans',
  'Four-hour meditation replaces sleep.': 'Čtyřhodinová meditace nahrazuje spánek.',
  'Elves do not sleep; you meditate for 4 hours to gain a long rest.': 'Elfové nespí. Místo spánku 4 hodiny meditují.',
  'Dwarven Resilience': 'Trpasličí odolnost',
  'Advantage on poison saves; resistance to poison damage.': 'Výhoda k záchranným hodům proti jedu a odolnost proti jedovému zranění.',
  'Advantage on saves against poison, plus resistance to poison damage.': 'Máš výhodu k záchranným hodům proti jedu a jedové zranění ti ubírá jen polovinu.',
  'Dwarven Combat Training': 'Trpasličí bojový výcvik',
  'Proficiency with battleaxe, handaxe, light hammer, and warhammer.': 'Zdatnost s bitevní sekerou, ruční sekerou, lehkým kladivem a válečným kladivem.',
  'Proficiency with battleaxe, handaxe, light hammer and warhammer.': 'Ovládáš bojovou sekeru, ruční sekeru, lehké kladivo a válečné kladivo.',
  'Stonecunning': 'Znalost kamene',
  'Double proficiency on History checks about stonework (tagged checks).': 'Dvojnásobná zdatnost při označených ověřeních Historie o kamenické práci.',
  'Double proficiency bonus on History checks about stonework.': 'Při ověření Historie u kamenické práce si přičítáš dvojnásobný zdatnostní bonus.',
  'Lucky': 'Štěstí',
  'Reroll natural 1 on attacks, ability checks, and saves.': 'Při přirozené jedničce při útoku, ověření nebo záchranném hodu házíš znovu.',
  'When you roll a 1 on an attack, ability check or save, you can reroll it once.': 'Když ti při útoku, ověření nebo záchranném hodu padne na k20 jednička, hod se jednou přehodí.',
  'Brave': 'Statečnost',
  'Advantage on saves vs. frightened (tagged saves).': 'Výhoda k označeným záchranným hodům proti vystrašení.',
  'You have advantage on saves against being frightened.': 'Máš výhodu k záchranným hodům proti vystrašení.',
  'Halfling Nimbleness': 'Hobití mrštnost',
  'You can move through the space of any creature larger than you.': 'Můžeš projít prostorem tvora většího, než jsi ty.',
  'Database unavailable': 'Databáze není dostupná.',
  'Invalid credentials': 'Neplatné přihlašovací údaje.',
  'User not found': 'Uživatel nenalezen.',
  'Invalid Telegram credentials:': 'Neplatné Telegram přihlášení:',
  'Unknown narrator tier.': 'Neznámá úroveň vypravěče.',
  'Echo Ward charge': 'Úkol s Ozvěnovou stráží',
  'Echo warning charm': 'Ozvěnový varovný amulet',
  'Ferry rumormonger': 'Trhovec s fámami o přívozu',
  'Green Hand brass proof': 'Důkaz o mosazi Zelené ruky',
  'Green Hand brass war': 'Mosazná válka Zelené ruky',
  'Pilgrim warning chain': 'Poutnický řetězec varování',
  'Vault of Echoes': 'Komnata ozvěn',
  'shrine goods ledger': 'Účetní kniha svatynního zboží',
  'muted brass dust': 'ztlumený mosazný prach',
  'Green Hand collapse hit the Bandit Camp — cut a brass deal, pay heat gold, or fight before the river silt wakes.':
    'Kolaps Zelené ruky zasáhl Tábor loupežníků — domluv mosazný obchod, zaplať táborové výpalné, nebo bojuj, než se probudí říční bahno.',
  'Kobold scavengers guard Green Hand brass in the Underground River silt — bargain once, buy them off, recover shrine seals for Caldus, or fight.':
    'Koboldí sběrači střeží mosaz Zelené ruky v bahně Podzemní řeky — jednou smlouvej, zaplať jim, získej svatynní pečeti pro Calduse, nebo bojuj.',
  'Rogues at fifth rank weaponize the claw grease you memorized — sting the hawker behind Nib\'s fence before fake ferry fright taxes pilgrims again.':
    'Tuláci na páté úrovni využijí mastnotu z drápů, kterou sis zapamatoval — odhal kramáře za Nibovým plotem, než falešný strach z přívozu znovu zdaní poutníky.',
  'The Broken Moon Wharf holds Green Hand crate seals under Sera\'s pier mark. Investigate the seals, negotiate, pay hush, or fight — Caldus wants that proof next.':
    'Molo zlomeného měsíce ukrývá pečeti beden Zelené ruky pod Serinou značkou. Prozkoumej pečeti, vyjednávej, zaplať za mlčení, nebo bojuj — Caldus chce tento důkaz jako další.',
  'Vex still hides north brass manifests behind stacked bells. Investigate again, pay his hush gold, talk him down, or break his enforcers — then take proof to Caldus at the shrine.':
    'Vex stále skrývá severní mosazné manifesty za hromadou zvonů. Prozkoumej je znovu, zaplať za mlčení, přemluv ho, nebo zlom jeho ozbrojence — pak odnes důkaz Caldusovi do svatyně.',
  'You chose binding over silence — talk to Caldus at the shrine; the returned bell still carries the warning steel would have killed.':
    'Zvolil jsi spoutání místo umlčení — promluv si s Caldusem ve svatyni; vrácený zvon stále nese varování, které by ocel zabila.',
  'You copied Vex\'s north brass manifests. Return to the Shrine of the Forgotten and report to Caldus — standing, deals, and the wharf tip follow the proof.':
    'Opsal jsi Vexovy severní mosazné manifesty. Vrať se do Svatyně zapomenutých a podej zprávu Caldusovi — postavení, dohody a tip na molo se odvíjejí od důkazu.',
  'You copied the broken-moon crate seals at the pier. Caldus at the Shrine of the Forgotten needs them before camp runners price your silence.':
    'Opsal jsi pečeti beden zlomeného měsíce na přístavišti. Caldus ve Svatyni zapomenutých je potřebuje dřív, než táboroví běžci ocení tvé mlčení.',
  'You swore to face the Echo Ward — travel through the Sunken Corridor to the Forgotten Crypt, study the haunt, disarm its glyph, then bind or silence the echo (not another hush-gold beat).':
    'Přísahal jsi, že se postavíš Ozvěnové stráži — projdi Potopenou chodbou do Zapomenuté krypty, prostuduj přízrak, zneškodni jeho glyf a pak ozvěnu spoutej nebo umlč (nejde o další úplatek za mlčení).',
  'You traded the ledger to Nib for the bell — Bell Chorus coaching from those pages is no longer available.':
    'Vyměnil jsi účetní knihu s Nibem za zvon — rady ke Sboru zvonů z těch stran už nejsou dostupné.',
  'You traded the ledger to Nib for the shrine bell. Caldus cannot study those pages for Bell Chorus prep.':
    'Vyměnil jsi účetní knihu s Nibem za chrámový zvon. Caldus tyto stránky nemůže použít k přípravě na Sbor zvonů.',
  'You traded this ledger to Nib for the shrine bell — Caldus cannot study it for Bell Chorus prep.':
    'Tuto účetní knihu jsi vyměnil s Nibem za chrámový zvon — Caldus ji nemůže použít k přípravě na Sbor zvonů.',
  'Caldus sent you toward Moonbroken Landing — survey the pier for Rell\'s false toll before the Green Hand courier slips away.':
    'Caldus tě poslal k Přístavišti zlomeného měsíce — prozkoumej molo kvůli Rellovu falešnému mýtu, než kurýr Zelené ruky zmizí.',
  'Caldus unsealed the route from the shrine. On Play, use the Travel chip to descend into the Vault of Echoes — explore for optional prep before you face the Bell Warden at level 3.':
    'Caldus odpečetil cestu ze svatyně. Ve Hře použij cestovní čip a sestup do Komnaty ozvěn — prozkoumej ji kvůli nepovinné přípravě, než se na 3. úrovni postavíš Strážci zvonu.',
};

interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (text: string) => string;
}

const LEVEL_GATE_PLACE_CS: Record<string, string> = {
  'Vault of Echoes': 'Komnatu ozvěn',
  'Sunken Corridor': 'Potopenou chodbu',
  'Shrine of the Forgotten': 'Svatyni Zapomenutých',
  'Goblin Market': 'Gobliní trh',
  'Bandit Camp': 'Tábor loupežníků',
  'Underground River': 'Podzemní řeku',
  'Forgotten Crypt': 'Zapomenutou kryptu',
  'Whispering Cellar': 'Šeptající sklep',
};

/** Localize authored Green Hand objective prose with variable toll amounts. */
export function translateDynamicCs(text: string): string | undefined {
  const ledgerTail = '. Present the ledger to Caldus at the Shrine when you are ready.';
  if (text.endsWith(ledgerTail)) {
    const base = text.slice(0, -ledgerTail.length);
    const localizedBase = cs[base] ?? base;
    return `${localizedBase} Předlož knihu Caldusovi ve svatyni, až budeš připraven.`;
  }
  const nibPersuasionFailed = text.match(/^Persuasion failed — (.+)\.$/);
  if (nibPersuasionFailed) {
    const tail = nibPersuasionFailed[1]
      .replace('show proof from the corridor, shrine, or Bandit Camp', 'ukaž důkaz z chodby, svatyně nebo Tábora loupežníků')
      .replace('show proof from corridor, shrine, or Bandit Camp', 'ukaž důkaz z chodby, svatyně nebo Tábora loupežníků')
      .replace('bluff Nib', 'obelži Niba')
      .replace('threaten Nib', 'pohroz Nibovi');
    return `Přesvědčování neuspělo — ${tail}.`;
  }
  if (text === 'Persuasion, bluff, and threat are spent — return to the Shrine, follow the Sunken Corridor, and study the broken-moon brass token before facing Nib again.') {
    return 'Přesvědčování, blaf i hrozba jsou vyčerpané — vrať se do svatyně, projdi Potopenou chodbou a prozkoumej mosazný žeton s rozlomeným měsícem, než se k Nibovi znovu postavíš.';
  }
  const levelGateChip = text.match(/^(Press the Bandit Camp|Seek the crypt relic) via (.+)$/);
  if (levelGateChip) {
    const place = LEVEL_GATE_PLACE_CS[levelGateChip[2]] ?? levelGateChip[2];
    return levelGateChip[1] === 'Press the Bandit Camp'
      ? `Prozkoumej Tábor loupežníků přes ${place}`
      : `Hledej kryptovou relikvii přes ${place}`;
  }
  const levelGateTravel = text.match(
    /^Travel to the (.+) toward the (Vault of Echoes|Bandit Camp|crypt relic) — (grow to level 3 before the Bell Warden|gather experience, then the Pit at level 3)\.$/,
  );
  if (levelGateTravel) {
    const placeNames: Record<string, string> = {
      'Vault of Echoes': 'Komnaty ozvěn',
      'Sunken Corridor': 'Potopené chodby',
      'Shrine of the Forgotten': 'Svatyně Zapomenutých',
      'Goblin Market': 'Gobliního trhu',
      'Bandit Camp': 'Tábora loupežníků',
      'Underground River': 'Podzemní řeky',
      'Forgotten Crypt': 'Zapomenuté krypty',
      'Whispering Cellar': 'Šeptajícího sklepa',
    };
    const place = placeNames[levelGateTravel[1]] ?? levelGateTravel[1];
    const toward = levelGateTravel[2] === 'Vault of Echoes'
      ? 'směrem ke Komnatě ozvěn'
      : levelGateTravel[2] === 'Bandit Camp'
        ? 'směrem k Táboru loupežníků'
        : 'za kryptovou relikvií';
    const ending = levelGateTravel[3].startsWith('gather')
      ? 'sbírej zkušenosti, pak vstup do Jámy na 3. úrovni.'
      : 'zesíl na 3. úroveň před Zvonovým strážcem.';
    return `Cestuj do ${place} ${toward} — ${ending}`;
  }
  const toll = text.match(/^Rell holds a false Green Hand toll at Moonbroken Landing\. Ask the price, talk him down, bluff or threaten once, pay (\d+) gp, or cut the rope\.$/);
  if (toll) {
    return `Rell vybírá falešné mýto Zelené ruky na Přístavišti zlomeného měsíce. Zeptej se na cenu, jednou ho přemluv, blafuj nebo pohroz, zaplať ${toll[1]} zl, nebo přeřízni lano.`;
  }
  const rellPrice = text.match(/^Rell names the price without warmth: (\d+) gp buys silence(?: \((.+)\))?\. Say you pay the toll if you agree — or walk away\.$/);
  if (rellPrice) {
    const noteText = rellPrice[2]
      ?.replace('camp mercy softens Rell', 'milosrdenství v táboře obměkčuje Rella')
      .replace('abandoned prisoner hardens him', 'opuštěný vězeň ho zatvrzuje')
      .replace('echo silence eases the pier', 'ticho ozvěny ulehčuje molo')
      .replace('bound ward memory opens his ear', 'svázaná paměť Ochrany otevírá jeho sluch')
      .replace('steel at the Echo Ward hardens his price', 'ocel u Ochrany ozvěny zvyšuje jeho cenu');
    const note = noteText ? ` (${noteText})` : '';
    return `Rell bez vřelosti jmenuje cenu: ${rellPrice[1]} zl koupí ticho${note}. Řekni, že mýto zaplatíš, pokud souhlasíš — nebo odejdi.`;
  }
  const refused = text.match(/^Rell already refused persuasion at Moonbroken Landing\. Pay the (\d+) gp toll or cut the false toll rope with steel — words will not work again\.$/);
  if (refused) {
    return `Rell už na Přístavišti zlomeného měsíce odmítl přesvědčování. Zaplať mýto ${refused[1]} zl, nebo přeřízni falešné mýtné lano ocelí — slova už podruhé nezaberou.`;
  }
  const lowRell = text.match(/^Rell already refused persuasion at Moonbroken Landing\. Cut the false toll rope with steel — the (\d+) gp buy-in waits until you have coin\.$/);
  if (lowRell) {
    return `Rell už na Přístavišti zlomeného měsíce odmítl přesvědčování. Přeřízni falešné mýtné lano ocelí — vstupní cena ${lowRell[1]} zl počká, až budeš mít mince.`;
  }
  const lowRellLead = text.match(/^Rell already refused persuasion and your purse holds only (\d+) gp — cut the false toll rope with steel; the (\d+) gp buy-in waits until you have coin\.$/);
  if (lowRellLead) {
    return `Rell už odmítl přesvědčování a v měšci máš jen ${lowRellLead[1]} zl — přeřízni falešné mýtné lano ocelí; vstupní cena ${lowRellLead[2]} zl počká, až budeš mít mince.`;
  }
  if (text === 'Rell already refused persuasion at Moonbroken Landing. Pay the toll or cut the false toll rope with steel — words will not work again.') {
    return 'Rell už na Přístavišti zlomeného měsíce odmítl přesvědčování. Zaplať mýto, nebo přeřízni falešné mýtné lano ocelí — slova už podruhé nezaberou.';
  }
  const vexRefused = text.match(/^Vex already refused persuasion at the North Brass Yard\. Pay (\d+) gp hush, investigate the manifests, or fight — words will not work again\.$/);
  if (vexRefused) {
    return `Vex už na Severním mosazném dvoře odmítl přesvědčování. Zaplať ${vexRefused[1]} zl za mlčení, prozkoumej manifesty, nebo bojuj — slova už podruhé nezaberou.`;
  }
  const vexQuote = text.match(/^Vex names hush gold: (\d+) gp\. Say you pay if you agree\.$/);
  if (vexQuote) {
    return `Vex jmenuje cenu za mlčení: ${vexQuote[1]} zl. Řekni, že zaplatíš, pokud souhlasíš.`;
  }
  const lowPurse = text.match(/^Vex already refused persuasion and your purse holds only (\d+) gp — investigate the north brass manifests or draw steel; the (\d+) gp hush waits until you have coin\.$/);
  if (lowPurse) {
    return `Vex už odmítl přesvědčování a v měšci máš jen ${lowPurse[1]} zl — prozkoumej severní mosazné manifesty, nebo tas ocel; ticho za ${lowPurse[2]} zl počká, až budeš mít mince.`;
  }
  const seraLowPurse = text.match(/^Sera already refused persuasion and your purse holds only (\d+) gp — investigate the crate seals or draw steel; the (\d+) gp hush waits until you have coin\.$/);
  if (seraLowPurse) {
    return `Sera už odmítla přesvědčování a v měšci máš jen ${seraLowPurse[1]} zl — prozkoumej pečeti beden, nebo tas ocel; mlčení za ${seraLowPurse[2]} zl počká, až budeš mít mince.`;
  }
  const seraRefused = text.match(/^Sera already refused persuasion at the pier\. Pay (\d+) gp crate hush, investigate the seals, or fight — words will not work again\.$/);
  if (seraRefused) {
    return `Sera už u mola odmítla přesvědčování. Zaplať ${seraRefused[1]} zl za mlčení u bedny, prozkoumej pečeti, nebo bojuj — slova už podruhé nezaberou.`;
  }
  if (text === 'Sera already refused persuasion at the pier. Investigate the crate seals or fight — words will not work again.') {
    return 'Sera už u mola odmítla přesvědčování. Prozkoumej pečeti beden, nebo bojuj — slova už podruhé nezaberou.';
  }
  if (text === 'Vex already refused persuasion at the North Brass Yard. Investigate the manifests or fight — words will not work again.') {
    return 'Vex už na Severním mosazném dvoře odmítl přesvědčování. Prozkoumej manifesty, nebo bojuj — slova už podruhé nezaberou.';
  }
  const banditLowPurse = text.match(/^Bandit runners already refused a brass deal and your purse holds only (\d+) gp — fight at the camp or wait until you have (\d+) gp heat gold\.$/);
  if (banditLowPurse) {
    return `Banditští běžci už odmítli mosazný obchod a v měšci máš jen ${banditLowPurse[1]} zl — bojuj v táboře, nebo počkej na ${banditLowPurse[2]} zl výpalného.`;
  }
  const banditRefused = text.match(/^Bandit runners already refused a brass deal\. Pay (\d+) gp camp heat or fight — words will not work again\.$/);
  if (banditRefused) {
    return `Banditští běžci už odmítli mosazný obchod. Zaplať ${banditRefused[1]} zl táborového výpalného, nebo bojuj — slova už podruhé nezaberou.`;
  }
  if (text === 'Bandit runners already refused a brass deal. Fight at the camp — words will not work again.') {
    return 'Banditští běžci už odmítli mosazný obchod. Bojuj v táboře — slova už podruhé nezaberou.';
  }
  const scavengerLowPurse = text.match(/^River scavengers already refused a bargain and your purse holds only (\d+) gp — recover seals for Caldus or draw steel; the (\d+) gp payoff waits until you have coin\.$/);
  if (scavengerLowPurse) {
    return `Říční sběrači už odmítli smlouvání a v měšci máš jen ${scavengerLowPurse[1]} zl — získej pečeti pro Calduse, nebo tas ocel; odměna ${scavengerLowPurse[2]} zl počká, až budeš mít mince.`;
  }
  const scavengerRefused = text.match(/^River scavengers already refused a bargain\. Pay (\d+) gp, recover seals for Caldus, or fight — words will not work again\.$/);
  if (scavengerRefused) {
    return `Říční sběrači už odmítli smlouvání. Zaplať ${scavengerRefused[1]} zl, získej pečeti pro Calduse, nebo bojuj — slova už podruhé nezaberou.`;
  }
  if (text === 'River scavengers already refused a bargain. Recover seals for Caldus or fight — words will not work again.') {
    return 'Říční sběrači už odmítli smlouvání. Získej pečeti pro Calduse, nebo bojuj — slova už podruhé nezaberou.';
  }
  const seraQuote = text.match(/^Sera names crate hush: (\d+) gp\. Say you pay if you agree\.$/);
  if (seraQuote) {
    return `Sera určí cenu za mlčení u bedny: ${seraQuote[1]} zl. Řekni, že zaplatíš, pokud souhlasíš.`;
  }
  const seraQuoteWarmth = text.match(/^Sera names crate hush without warmth: (\d+) gp buys the last broken-moon crate(?: \((.+)\))?\. A real social attempt is DC (\d+)\. Say you pay if you agree, investigate the seals, or draw steel\.$/);
  if (seraQuoteWarmth) {
    const noteText = seraQuoteWarmth[2]
      ?.replace('customer rate from the Soft Ledger', 'zákaznická sazba z Měkkého výřezu')
      .replace('camp mercy eases the pier', 'milosrdenství v táboře ulehčuje molo')
      .replace('altar heat raises her price', 'žár oltáře zvyšuje její cenu')
      .replace('Echo Ward steel hardens her ask', 'ocel proti Ozvěnové stráži zvyšuje její požadavek');
    const note = noteText ? ` (${noteText})` : '';
    return `Sera bez vřelosti jmenuje cenu za mlčení: ${seraQuoteWarmth[1]} zl koupí poslední bednu zlomeného měsíce${note}. Skutečný sociální pokus má SO ${seraQuoteWarmth[3]}. Řekni, že platíš, pokud souhlasíš, prozkoumej pečeti, nebo tas ocel.`;
  }
  const campQuote = text.match(/^Camp heat runs (\d+) gp\. Say you pay if you agree\.$/);
  if (campQuote) {
    return `Táborové výpalné činí ${campQuote[1]} zl. Řekni, že zaplatíš, pokud souhlasíš.`;
  }
  const riverQuote = text.match(/^The scavengers want (\d+) gp to leave the silt\. Say you pay if you agree\.$/);
  if (riverQuote) {
    return `Sběrači chtějí ${riverQuote[1]} zl, aby opustili nános. Řekni, že zaplatíš, pokud souhlasíš.`;
  }
  const paid = text.match(/^You count out (\d+) gp\. (Vex pockets the hush and orders the north brass wagons stopped\.|Sera pockets the hush and unlocks the broken-moon crate for quiet scrap\.|The captain's second pockets the heat and waves the tents quiet\.|The scavengers melt into the tunnels and leave the silt crate\.)$/);
  if (paid) {
    const endings: Record<string, string> = {
      'Vex pockets the hush and orders the north brass wagons stopped.': 'Vex schová platbu za mlčení a nařídí zastavit severní mosazné vozy.',
      'Sera pockets the hush and unlocks the broken-moon crate for quiet scrap.': 'Sera schová úplatek a odemkne bednu zlomeného měsíce kvůli tichému šrotu.',
      "The captain's second pockets the heat and waves the tents quiet.": 'Zástupce kapitána schová výpalné a mávne, ať stany ztichnou.',
      'The scavengers melt into the tunnels and leave the silt crate.': 'Sběrači zmizí v tunelech a nechají bednu v nánosu.',
    };
    return `Odpočítáš ${paid[1]} zl. ${endings[paid[2]]}`;
  }
  const codaBounty = text.match(/^Caldus pays a shrine bounty of (\d+) gp for ending the Green Hand brass war\.$/);
  if (codaBounty) {
    return `Caldus vyplatí ze svatyně odměnu ${codaBounty[1]} zl za ukončení mosazné války Zelené ruky.`;
  }
  const codaXp = text.match(/^You gain (\d+) XP for closing the Green Hand campaign\.$/);
  if (codaXp) {
    return `Získáváš ${codaXp[1]} ZK za uzavření tažení Zelené ruky.`;
  }
  const echoXp = text.match(/^You gain (\d+) XP for resolving the Echo Ward \((bound|silenced|fought)\)\.$/);
  if (echoXp) {
    const path = { bound: 'svázáním', silenced: 'umlčením', fought: 'bojem' }[echoXp[2]];
    return `Získáváš ${echoXp[1]} ZK za vyřešení Ozvěnové stráže (${path}).`;
  }
  return undefined;
}

/** Resolve authored and dynamic Czech copy through the same path used by the UI. */
export function translateCs(text: string): string {
  return applyCzechDiacritics(cs[text] ?? translateDynamicCs(text) ?? text);
}

/** Freeform typing keeps engine casing in the journal even when a title-case chip exists in catalog. */
const JOURNAL_ENGINE_ACTION_CASING = new Set([
  'look around',
  'inspect the room',
]);

/** English UI chip label for a stored engine action string, when catalog defines one. */
export function englishAuthoredActionLabel(action: string): string | null {
  const trimmed = action.trim();
  if (!trimmed) return null;
  const folded = trimmed.toLocaleLowerCase('en');
  if (JOURNAL_ENGINE_ACTION_CASING.has(folded)) return null;
  for (const key of Object.keys(cs)) {
    if (key.toLocaleLowerCase('en') === folded) return key;
  }
  return null;
}

const I18nContext = createContext<I18nValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  const setLocale = (next: Locale) => {
    localStorage.setItem(STORAGE_KEY, next);
    setLocaleState(next);
  };

  useEffect(() => {
    document.documentElement.lang = locale === 'cs' ? 'cs' : 'en';
  }, [locale]);

  const value = useMemo<I18nValue>(() => ({
    locale,
    setLocale,
    t: (text: string) => {
      if (locale !== 'cs') return text;
      return translateCs(text);
    },
  }), [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used within LocaleProvider');
  return value;
}
