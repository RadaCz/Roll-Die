export type CombatIconName =
  | 'attack'
  | 'defend'
  | 'abilities'
  | 'items'
  | 'advance'
  | 'sprint'
  | 'retreat'
  | 'disengage'
  | 'flee'
  | 'spell'
  | 'potion'
  | 'end-turn'
  | 'shield'
  | 'decline'
  | 'feature';

const STROKE = 1.75;

export function CombatIcon({ name, className }: { name: CombatIconName; className?: string }) {
  const common = {
    className,
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: STROKE,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  switch (name) {
    case 'attack':
      return (
        <svg {...common}>
          <path d="M4 20 L14 4" />
          <path d="M14 4 L20 8 L16 14 L10 10 Z" />
          <path d="M6 18 L10 14" />
        </svg>
      );
    case 'defend':
      return (
        <svg {...common}>
          <path d="M12 3 L19 6 V12 C19 17 16 20 12 21 C8 20 5 17 5 12 V6 Z" />
        </svg>
      );
    case 'abilities':
      return (
        <svg {...common}>
          <path d="M12 3 L14 9 L20 9 L15 13 L17 19 L12 15 L7 19 L9 13 L4 9 L10 9 Z" />
        </svg>
      );
    case 'items':
      return (
        <svg {...common}>
          <rect x="5" y="8" width="14" height="12" rx="2" />
          <path d="M9 8 V6 C9 4.5 10 3 12 3 C14 3 15 4.5 15 6 V8" />
        </svg>
      );
    case 'advance':
      return (
        <svg {...common}>
          <path d="M5 12 H17" />
          <path d="M13 8 L17 12 L13 16" />
        </svg>
      );
    case 'sprint':
      return (
        <svg {...common}>
          <path d="M6 17 L8 11 L11 14 L14 8 L17 11 L19 17" />
          <path d="M6 17 H19" />
        </svg>
      );
    case 'retreat':
      return (
        <svg {...common}>
          <path d="M19 12 H7" />
          <path d="M11 8 L7 12 L11 16" />
        </svg>
      );
    case 'disengage':
      return (
        <svg {...common}>
          <path d="M8 12 H16" />
          <path d="M10 9 L8 12 L10 15" />
          <path d="M14 9 L16 12 L14 15" />
        </svg>
      );
    case 'flee':
      return (
        <svg {...common}>
          <path d="M6 17 C8 14 10 13 12 13 C14 13 16 14 18 17" />
          <path d="M12 13 V6" />
          <path d="M9 9 L12 6 L15 9" />
        </svg>
      );
    case 'spell':
      return (
        <svg {...common}>
          <path d="M12 2 L13.5 8.5 L20 10 L13.5 11.5 L12 18 L10.5 11.5 L4 10 L10.5 8.5 Z" />
        </svg>
      );
    case 'potion':
      return (
        <svg {...common}>
          <path d="M9 3 H15 V7 L18 20 H6 L9 7 Z" />
          <path d="M9 11 H15" />
        </svg>
      );
    case 'end-turn':
      return (
        <svg {...common}>
          <path d="M5 12 H17" />
          <path d="M13 8 L17 12 L13 16" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3 L19 6 V12 C19 16 16 19 12 20 C8 19 5 16 5 12 V6 Z" />
          <path d="M9 12 L11 14 L15 10" />
        </svg>
      );
    case 'decline':
      return (
        <svg {...common}>
          <path d="M6 6 L18 18" />
          <path d="M18 6 L6 18" />
        </svg>
      );
    case 'feature':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2 V5 M12 19 V22 M2 12 H5 M19 12 H22" />
        </svg>
      );
    default:
      return <svg {...common}><circle cx="12" cy="12" r="4" /></svg>;
  }
}

export type EnemyPortraitKind = 'goblin' | 'kobold' | 'wolf' | 'ghoul' | 'bandit' | 'boss' | 'humanoid';

export function resolveEnemyPortraitKind(foeType: string, templateKey?: string | null): EnemyPortraitKind {
  const blob = `${foeType} ${templateKey ?? ''}`.toLowerCase();
  if (blob.includes('goblin')) return 'goblin';
  if (blob.includes('kobold')) return 'kobold';
  if (blob.includes('wolf')) return 'wolf';
  if (blob.includes('ghoul') || blob.includes('skeleton') || blob.includes('undead')) return 'ghoul';
  if (blob.includes('bandit')) return 'bandit';
  if (blob.includes('warden') || blob.includes('boss') || blob.includes('bell')) return 'boss';
  return 'humanoid';
}

/** Small, readable in-game portraits that keep combat legible before final illustration assets land. */
export function EnemyPortraitArt({ foeType, templateKey }: {
  foeType: string;
  templateKey?: string | null;
}) {
  const kind = resolveEnemyPortraitKind(foeType, templateKey);
  const palette = {
    goblin: { skin: '#9ac56b', shadow: '#385b32', accent: '#e5c46b' },
    kobold: { skin: '#c9824c', shadow: '#6f382d', accent: '#f0d18a' },
    wolf: { skin: '#c4b8aa', shadow: '#635a59', accent: '#e8d5a3' },
    ghoul: { skin: '#a8c49a', shadow: '#4e6b57', accent: '#d8e6c6' },
    bandit: { skin: '#bd8b72', shadow: '#513c43', accent: '#d5a95d' },
    boss: { skin: '#d6b36b', shadow: '#70435b', accent: '#f6df9e' },
    humanoid: { skin: '#bd8b72', shadow: '#513c43', accent: '#d5a95d' },
  }[kind];

  return (
    <svg
      className="combat-enemy-portrait-art"
      data-testid="combat-enemy-portrait-art"
      data-kind={kind}
      viewBox="0 0 100 120"
      role="img"
      aria-label={foeType}
    >
      <defs>
        <linearGradient id={`portrait-${kind}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={palette.accent} stopOpacity="0.92" />
          <stop offset="1" stopColor={palette.shadow} stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <path d="M18 112c3-24 17-34 32-34s29 10 32 34" fill={palette.shadow} opacity="0.9" />
      {kind === 'wolf' ? (
        <>
          <path d="M21 57 16 24l23 18c5-3 17-3 22 0l23-18-5 33c3 9-5 21-29 21S18 66 21 57Z" fill={palette.skin} stroke={palette.accent} strokeWidth="3" />
          <path d="M31 59c7 5 31 5 38 0" fill="none" stroke={palette.shadow} strokeWidth="4" strokeLinecap="round" />
          <circle cx="38" cy="52" r="3" fill={palette.shadow} /><circle cx="62" cy="52" r="3" fill={palette.shadow} />
          <path d="M46 66h8" stroke={palette.shadow} strokeWidth="3" strokeLinecap="round" />
        </>
      ) : kind === 'ghoul' ? (
        <>
          <path d="M25 73c-5-14-2-36 8-47 8-8 26-9 34 0 10 11 13 33 8 47-8 12-42 12-50 0Z" fill={palette.skin} stroke={palette.accent} strokeWidth="3" />
          <path d="M28 34 20 18l16 8M72 34l8-16-16 8" fill={palette.shadow} stroke={palette.accent} strokeWidth="3" />
          <circle cx="39" cy="49" r="4" fill="#d95757" /><circle cx="61" cy="49" r="4" fill="#d95757" />
          <path d="M38 66c8 4 16 4 24 0" fill="none" stroke={palette.shadow} strokeWidth="4" strokeLinecap="round" />
        </>
      ) : kind === 'boss' ? (
        <>
          <path d="M25 79c-5-20-2-40 8-50 8-8 26-8 34 0 10 10 13 30 8 50Z" fill="url(#portrait-boss-body)" stroke={palette.accent} strokeWidth="3" />
          <path d="M25 37 17 11l21 13M75 37l8-26-21 13" fill={palette.shadow} stroke={palette.accent} strokeWidth="3" />
          <path d="M35 49h10M55 49h10" stroke={palette.accent} strokeWidth="4" strokeLinecap="round" />
          <path d="M39 68c7 5 15 5 22 0" fill="none" stroke={palette.accent} strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M24 74c-4-17 1-37 12-46 8-6 20-6 28 0 11 9 16 29 12 46-9 13-43 13-52 0Z" fill={palette.skin} stroke={palette.accent} strokeWidth="3" />
          {kind === 'kobold' && <path d="M27 37 14 17l22 10M73 37l13-20-22 10" fill={palette.shadow} stroke={palette.accent} strokeWidth="3" />}
          {kind === 'goblin' && <path d="M25 38 12 23l24 5M75 38l13-15-24 5" fill={palette.shadow} stroke={palette.accent} strokeWidth="3" />}
          <path d="M34 46 43 43M57 43 66 46" fill="none" stroke={palette.shadow} strokeWidth="3" strokeLinecap="round" />
          <circle cx="39" cy="51" r="3.5" fill={palette.shadow} /><circle cx="61" cy="51" r="3.5" fill={palette.shadow} />
          <path d="M37 67h26M42 67l3 6 3-6M52 67l3 6 3-6" fill="none" stroke={palette.shadow} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      <path d="M31 96h38" stroke={palette.accent} strokeWidth="3" strokeLinecap="round" opacity="0.72" />
    </svg>
  );
}

/** @deprecated Prefer EnemyPortraitArt inside the portrait plate. */
export function EnemySilhouette({ foeType, templateKey }: { foeType: string; templateKey?: string | null }) {
  return <EnemyPortraitArt foeType={foeType} templateKey={templateKey} />;
}

export function EnemyPortraitPlate({
  foeType,
  templateKey,
}: {
  foeType: string;
  templateKey?: string | null;
}) {
  const kind = resolveEnemyPortraitKind(foeType, templateKey);
  return (
    <div
      className={`combat-enemy-portrait-plate combat-enemy-portrait-${kind}`}
      data-testid="combat-enemy-portrait"
    >
      <span className="combat-enemy-portrait-glow" />
      <EnemyPortraitArt foeType={foeType} templateKey={templateKey} />
    </div>
  );
}
