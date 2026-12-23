import type { Character } from '../types';
import { titleCase } from '../components/characterVitals';

export type ShareOutcome = 'telegram' | 'web' | 'clipboard' | 'unsupported';

export function inviteLink(): string {
  const bot = import.meta.env.VITE_TELEGRAM_BOT_USERNAME as string | undefined;
  if (bot) return `https://t.me/${bot}?startapp=invite`;
  return window.location.href;
}

/** Max prose length embedded in Telegram share `text` (keeps `t.me/share/url` links readable). */
export const SHARE_EXCERPT_MAX = 120;

export function journalExcerpt(result: string, maxLen = 200): string {
  const lines = result
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
  const prose = lines.find(line => {
    const lower = line.toLowerCase();
    return !lower.startsWith('exploration roll:')
      && !lower.includes(' check:')
      && !lower.startsWith('initiative:')
      && !lower.startsWith('attack with');
  });
  const text = (prose ?? lines[0] ?? '').replace(/\s+/g, ' ');
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trim()}…`;
}

/** Body text for share UIs — invite link is attached separately in shareText(). */
export function buildLevelUpShareMessage(character: Character, level: number): string {
  const race = titleCase(character.race);
  const cls = titleCase(character.character_class);
  return `I just reached Level ${level} in Doupě Draka as a ${race} ${cls}!`;
}

export function buildJournalShareMessage(character: Character, excerpt: string, action?: string): string {
  const race = titleCase(character.race);
  const cls = titleCase(character.character_class);
  const rawBeat = excerpt || action || 'A new chapter unfolds';
  const beat = journalExcerpt(rawBeat, SHARE_EXCERPT_MAX);
  if (/bell warden|chapter complete/i.test(rawBeat)) {
    return `Boss moment in Doupě Draka (${race} ${cls}): ${beat}`;
  }
  return `From my Doupě Draka adventure (${race} ${cls}): “${beat}”`;
}

export function buildDeathCardMessage(character: Character): string {
  const race = titleCase(character.race);
  const cls = titleCase(character.character_class);
  return (
    `My Lvl ${character.level} ${race} ${cls} fell in Doupě Draka. ` +
    `I'll be back. Can you do better?`
  );
}

export function buildHardcoreDeathMessage(character: Character): string {
  const race = titleCase(character.race);
  const cls = titleCase(character.character_class);
  const turns = character.total_turns ?? 0;
  return (
    `${character.name} the ${race} ${cls} fell in HARDCORE mode after ${turns} turns. ` +
    `Doupě Draka claimed another.`
  );
}

export function buildVictoryCardMessage(
  character: Character,
  foeName: string | null,
  xpGained: number,
): string {
  const race = titleCase(character.race);
  const cls = titleCase(character.character_class);
  const foeText = foeName ? ` defeated ${foeName}` : ' won';
  return (
    `My Lvl ${character.level} ${race} ${cls}${foeText} in Doupě Draka! ` +
    `+${xpGained} XP. Can you beat it?`
  );
}

export function buildRunSummaryMessage(
  character: Character,
  runLabel: string | null,
): string {
  const race = titleCase(character.race);
  const cls = titleCase(character.character_class);
  const turns = character.total_turns ?? 0;
  const label = runLabel ?? 'Daily Dungeon';
  return (
    `${label} — ${character.name} (${race} ${cls}, Lvl ${character.level}) ` +
    `in ${turns} turns.`
  );
}

export function shareMessageWithInvite(text: string): string {
  const body = text.trim();
  const link = inviteLink();
  if (!body) return link;
  if (body.includes(link)) return body;
  return `${body}\n${link}`;
}

export async function shareText(message: string): Promise<ShareOutcome> {
  const tg = window.Telegram?.WebApp;
  const bot = import.meta.env.VITE_TELEGRAM_BOT_USERNAME as string | undefined;
  const link = inviteLink();
  const body = message.replace(link, '').replace(/\s+/g, ' ').trim();
  const sharePage = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(body)}`;

  if (tg?.openTelegramLink) {
    tg.openTelegramLink(sharePage);
    return 'telegram';
  }

  const switchInline = (tg as { switchInlineQuery?: (query: string, chooseChatTypes?: string[]) => void })
    ?.switchInlineQuery;
  if (switchInline && bot) {
    switchInline(shareMessageWithInvite(body).slice(0, 240), ['users', 'groups', 'channels']);
    return 'telegram';
  }

  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'Doupě Draka', text: body, url: link });
      return 'web';
    } catch {
      // User cancelled or share failed — fall through to clipboard.
    }
  }

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(shareMessageWithInvite(body));
    return 'clipboard';
  }

  return 'unsupported';
}
