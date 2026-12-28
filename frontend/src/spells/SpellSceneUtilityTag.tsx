import { useI18n } from '../i18n';

/** Marks a spell with an authored utility outcome in specific adventure scenes. */
export function SpellSceneUtilityTag({ className = 'char-v2-tag info' }: { className?: string }) {
  const { t } = useI18n();
  return <span className={className}>{t('Scene utility')}</span>;
}
