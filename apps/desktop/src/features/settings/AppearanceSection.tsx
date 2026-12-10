import { Button, Segmented, cn } from '@melodesk/ui';
import { useMemo, useState } from 'react';
import { toast } from '../../app/toast';
import { roleColors } from '../../appearance/material';
import {
  THEME_PRESETS,
  decodeTheme,
  encodeTheme,
  isPreset,
  presetPrefs,
  type ThemePreset,
} from '../../appearance/themes';
import {
  useAppearance,
  type Density,
  type Direction,
  type ThemeMode,
} from '../../appearance/store';
import { availableLocales, localeName, useT, type MessageKey } from '../../i18n/index';
import { ColorSettings } from './ColorSettings';

const THEMES: { id: ThemeMode; key: MessageKey }[] = [
  { id: 'system', key: 'settings.theme.system' },
  { id: 'light', key: 'settings.theme.light' },
  { id: 'dark', key: 'settings.theme.dark' },
  { id: 'amoled', key: 'settings.theme.amoled' },
];
const DENSITIES: { id: Density; key: MessageKey }[] = [
  { id: 'compact', key: 'settings.density.compact' },
  { id: 'comfortable', key: 'settings.density.comfortable' },
  { id: 'spacious', key: 'settings.density.spacious' },
];
const DIRECTIONS: { id: Direction; key: MessageKey }[] = [
  { id: 'auto', key: 'settings.direction.auto' },
  { id: 'ltr', key: 'settings.direction.ltr' },
  { id: 'rtl', key: 'settings.direction.rtl' },
];

const CONTRASTS = [
  { id: 'standard', key: 'settings.contrast.standard' },
  { id: 'medium', key: 'settings.contrast.medium' },
  { id: 'high', key: 'settings.contrast.high' },
] as const;

/** A small picture of a preset: its background, a raised card and its accent. */
function PresetSwatch({ preset }: { preset: ThemePreset }) {
  const colors = useMemo(() => roleColors(preset.accent, preset.theme), [preset]);
  return (
    <span
      aria-hidden
      className="flex h-14 w-full flex-col justify-between rounded-lg border border-border/60 p-2"
      style={{ background: colors.surface }}
    >
      <span className="h-2 w-1/2 rounded-full" style={{ background: colors.primary }} />
      <span className="flex gap-1">
        <span
          className="h-4 flex-1 rounded"
          style={{ background: colors['surface-container-high'] }}
        />
        <span
          className="h-4 w-4 rounded-full"
          style={{ background: colors['primary-container'] }}
        />
      </span>
    </span>
  );
}

function Themes() {
  const t = useT();
  const a = useAppearance();
  const [code, setCode] = useState('');
  const [invalid, setInvalid] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm text-fg-muted" id="themes-title">
        {t('settings.themes')}
      </span>
      <div
        role="group"
        aria-labelledby="themes-title"
        className="grid grid-cols-2 gap-2 rail:grid-cols-4"
      >
        {THEME_PRESETS.map((p) => {
          const on = isPreset(p, a);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              onClick={() => a.update(presetPrefs(p))}
              className={cn(
                'flex flex-col gap-1.5 rounded-xl border p-1.5 text-start text-sm transition-colors',
                on ? 'border-accent bg-accent-soft' : 'border-border/50 hover:bg-bg-overlay',
              )}
            >
              <PresetSwatch preset={p} />
              <span className="px-1 pb-0.5">{t(p.name)}</span>
            </button>
          );
        })}
      </div>
      <span className="text-xs text-fg-subtle">{t('settings.themes.hint')}</span>
      <div className="mt-2 flex flex-col gap-2">
        <span className="text-xs text-fg-subtle">{t('settings.themeCode.hint')}</span>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => {
              void navigator.clipboard
                .writeText(encodeTheme(a))
                .then(() => toast(t('settings.themeCode.copied')))
                .catch(() => undefined);
            }}
          >
            {t('settings.themeCode.copy')}
          </Button>
          <form
            className="flex min-w-0 flex-1 gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const look = decodeTheme(code);
              setInvalid(look === null);
              if (look) {
                a.update(look);
                setCode('');
                toast(t('settings.themeCode.applied'));
              }
            }}
          >
            <input
              value={code}
              aria-label={t('settings.themeCode.paste')}
              placeholder={t('settings.themeCode.paste')}
              aria-invalid={invalid}
              onChange={(e) => {
                setCode(e.target.value);
                setInvalid(false);
              }}
              className="h-9 min-w-0 flex-1 rounded-md border border-border bg-bg-elevated px-3 text-sm outline-none focus:border-accent"
            />
            <Button type="submit" disabled={!code.trim()}>
              {t('settings.themeCode.apply')}
            </Button>
          </form>
        </div>
        {invalid && (
          <p role="alert" className="text-xs text-danger">
            {t('settings.themeCode.invalid')}
          </p>
        )}
      </div>
    </div>
  );
}

export function AppearanceSection() {
  const t = useT();
  const a = useAppearance();
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-semibold">{t('settings.appearance')}</h2>

      <Themes />

      <ColorSettings />

      <div className="flex flex-col gap-2">
        <span className="text-sm text-fg-muted">{t('settings.theme')}</span>
        <Segmented
          label={t('settings.theme')}
          value={a.theme}
          options={THEMES.map((x) => ({ id: x.id, text: t(x.key) }))}
          onChange={(theme) => a.update({ theme })}
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm text-fg-muted">{t('settings.contrast')}</span>
        <Segmented
          label={t('settings.contrast')}
          value={a.contrast}
          options={CONTRASTS.map((x) => ({ id: x.id, text: t(x.key) }))}
          onChange={(contrast) => a.update({ contrast })}
        />
        <span className="text-xs text-fg-subtle">{t('settings.contrast.hint')}</span>
      </div>

      <label className="flex items-start justify-between gap-4">
        <span className="flex flex-col gap-1">
          <span className="text-sm text-fg-muted">{t('settings.pageColors')}</span>
          <span className="text-xs text-fg-subtle">{t('settings.pageColors.hint')}</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          aria-label={t('settings.pageColors')}
          checked={a.pageColors}
          onChange={(e) => a.update({ pageColors: e.target.checked })}
          className="mt-1 size-4 shrink-0 accent-accent"
        />
      </label>

      <label className="flex items-start justify-between gap-4">
        <span className="flex flex-col gap-1">
          <span className="text-sm text-fg-muted">{t('settings.reduceEffects')}</span>
          <span className="text-xs text-fg-subtle">{t('settings.reduceEffects.hint')}</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          aria-label={t('settings.reduceEffects')}
          checked={a.reduceEffects}
          onChange={(e) => a.update({ reduceEffects: e.target.checked })}
          className="mt-1 size-4 shrink-0 accent-accent"
        />
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-sm text-fg-muted">{t('settings.density')}</span>
        <Segmented
          label={t('settings.density')}
          value={a.density}
          options={DENSITIES.map((x) => ({ id: x.id, text: t(x.key) }))}
          onChange={(density) => a.update({ density })}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="language" className="text-sm text-fg-muted">
          {t('settings.language')}
        </label>
        <select
          id="language"
          value={a.language}
          onChange={(e) => a.update({ language: e.target.value })}
          className="h-9 max-w-xs rounded-md border border-border bg-bg-elevated px-2 text-sm"
        >
          <option value="system">{t('settings.language.system')}</option>
          {availableLocales().map((code) => (
            <option key={code} value={code}>
              {localeName(code)}
            </option>
          ))}
        </select>
        <span className="text-xs text-fg-subtle">{t('settings.language.hint')}</span>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm text-fg-muted">{t('settings.direction')}</span>
        <Segmented
          label={t('settings.direction')}
          value={a.direction}
          options={DIRECTIONS.map((x) => ({ id: x.id, text: t(x.key) }))}
          onChange={(direction) => a.update({ direction })}
        />
      </div>
    </section>
  );
}
