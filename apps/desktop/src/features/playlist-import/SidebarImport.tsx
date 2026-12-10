import { IconButton } from '@melodesk/ui';
import { FileUp } from 'lucide-react';
import { useT } from '../../i18n/index';
import { openImport } from './ImportDialog';

/** A small button under the playlists in the sidebar. */
export function SidebarImport({ compact }: { compact: boolean }) {
  const t = useT();
  if (compact)
    return (
      <IconButton label={t('import.open')} size="sm" onClick={openImport} className="self-center">
        <FileUp />
      </IconButton>
    );
  return (
    <button
      type="button"
      onClick={openImport}
      className="mx-3 mt-1 mb-2 flex h-9 shrink-0 items-center gap-2 rounded-lg px-2 text-xs text-fg-muted hover:bg-bg-overlay hover:text-fg"
    >
      <FileUp className="size-4" />
      {t('import.open')}
    </button>
  );
}
