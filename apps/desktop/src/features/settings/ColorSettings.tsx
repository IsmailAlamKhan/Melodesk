import { Segmented, Tooltip, cn } from '@melodesk/ui';
import { Check, Plus } from 'lucide-react';
import { useEffect, useMemo, type CSSProperties } from 'react';
import { pickArtColor, resolveVariant } from '../../appearance/apply';
import { useArtworkColors } from '../../appearance/artworkAccent';
import { ACCENT_PRESETS, presetRgb, toHex, type AccentPresetId } from '../../appearance/color';
import { palettePreview, roleColors, seedFor, type SchemeVariant } from '../../appearance/material';
import { useAppearance, type StyleChoice } from '../../appearance/store';
import { useSystemAccent } from '../../appearance/systemAccent';
import { useResolvedTheme } from '../../appearance/useResolvedTheme';
import { Img } from '../../core';
import { useT, type MessageKey } from '../../i18n/index';
import { usePlayerStore } from '../../player/store';

const ACCENT_KEYS: Record<AccentPresetId, MessageKey> = {
  coral: 'settings.accent.coral',
  amber: 'settings.accent.amber',
  green: 'settings.accent.green',
  blue: 'settings.accent.blue',
  purple: 'settings.accent.purple',
  pink: 'settings.accent.pink',
};

const STYLES: { id: StyleChoice; key: MessageKey }[] = [
  { id: 'auto', key: 'settings.style.auto' },
  { id: 'expressive', key: 'settings.style.expressive' },
  { id: 'tonalSpot', key: 'settings.style.tonalSpot' },
  { id: 'vibrant', key: 'settings.style.vibrant' },
  { id: 'content', key: 'settings.style.content' },
];

type Source = 'art' | 'system' | 'pick';

function systemHint(): MessageKey {
  const platform = document.documentElement.dataset['platform'];
  if (platform === 'windows') return 'settings.colorFrom.system.windows';
  if (platform === 'linux') return 'settings.colorFrom.system.linux';
  if (platform === 'android') return 'settings.colorFrom.system.android';
  return 'settings.colorFrom.system.macos';
}

/**
 * A round swatch showing what a seed turns into: primary on top, tertiary and secondary below,
 * as Android's wallpaper colour picker draws them.
 */
function Swatch({
  seed,
  variant,
  label,
  selected,
  onSelect,
}: {
  seed: string;
  variant: SchemeVariant;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const theme = useResolvedTheme();
  const fill = useMemo((): CSSProperties => {
    const c = roleColors(seed, theme, 'standard', variant);
    return {
      background: `conic-gradient(from -90deg, ${c.primary} 0 50%, ${c['tertiary-container']} 50% 75%, ${c['secondary-container']} 75%)`,
    };
  }, [seed, theme, variant]);
  return (
    <Tooltip label={label}>
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        aria-label={label}
        onClick={onSelect}
        className={cn(
          'grid size-11 shrink-0 place-items-center border border-fg/15 transition-[border-radius,transform] duration-(--duration-slow) ease-(--ease-spring) hover:scale-105',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          selected ? 'rounded-[34%] ring-2 ring-fg ring-offset-2 ring-offset-bg' : 'rounded-full',
        )}
        style={fill}
      >
        {selected && (
          <span className="grid size-5 place-items-center rounded-full bg-bg text-fg">
            <Check className="size-3.5" />
          </span>
        )}
      </button>
    </Tooltip>
  );
}

/** Where the colours come from, how they are spread, and what that looks like. */
export function ColorSettings() {
  const t = useT();
  const prefs = useAppearance();
  const { accent, contrast, update } = prefs;
  const artwork = usePlayerStore((s) => s.track?.artworkUrl ?? null);
  const artColors = useArtworkColors(artwork);
  const artRgb = pickArtColor(accent, artColors);
  const systemHex = useSystemAccent((s) => s.hex);
  const systemLoaded = useSystemAccent((s) => s.loaded);
  useEffect(() => {
    void useSystemAccent.getState().refresh();
  }, []);

  const source: Source =
    accent.kind === 'art' ? 'art' : accent.kind === 'system' ? 'system' : 'pick';
  const variant = resolveVariant(prefs, artRgb);
  const seed = seedFor(accent, artRgb, systemHex);
  const palette = useMemo(() => palettePreview(seed, contrast, variant), [seed, contrast, variant]);
  const customHex = accent.kind === 'custom' ? accent.hex : '#7c5cff';
  const offerSystem = systemHex !== null || accent.kind === 'system';

  return (
    <div className="flex flex-col gap-4">
      <div
        role="img"
        aria-label={t('settings.palette')}
        className="grid grid-cols-10 gap-[3px] overflow-hidden rounded-2xl"
      >
        {palette.flatMap((row, r) =>
          row.map((color, i) => (
            <span
              key={`${String(r)}-${String(i)}`}
              className="h-5 transition-colors duration-(--duration-slow)"
              style={{ background: color }}
            />
          )),
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm text-fg-muted">{t('settings.colorFrom')}</span>
        <Segmented<Source>
          label={t('settings.colorFrom')}
          value={source}
          options={[
            { id: 'art' as const, text: t('settings.colorFrom.art') },
            ...(offerSystem
              ? [{ id: 'system' as const, text: t('settings.colorFrom.system') }]
              : []),
            { id: 'pick' as const, text: t('settings.colorFrom.pick') },
          ]}
          onChange={(next) => {
            if (next === 'art') update({ accent: { kind: 'art' } });
            else if (next === 'system') update({ accent: { kind: 'system' } });
            else if (source !== 'pick') update({ accent: { kind: 'preset', id: 'purple' } });
          }}
        />
        {systemLoaded && !offerSystem && (
          <span className="text-xs text-fg-subtle">{t('settings.colorFrom.system.none')}</span>
        )}

        {source === 'art' && (
          <div className="mt-1 flex flex-col gap-2">
            {artColors.length > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                {artwork && (
                  <Img
                    src={artwork}
                    alt=""
                    className="size-12 shrink-0 rounded-[30%] object-cover"
                  />
                )}
                <div
                  role="radiogroup"
                  aria-label={t('settings.colorFrom.art.group')}
                  className="flex flex-wrap gap-3 p-1"
                >
                  {artColors.map((rgb, i) => (
                    <Swatch
                      key={toHex(rgb)}
                      seed={toHex(rgb)}
                      variant={prefs.variant === 'auto' ? 'content' : prefs.variant}
                      label={t('settings.colorFrom.art.choose', { number: i + 1 })}
                      selected={artRgb === rgb}
                      onSelect={() =>
                        update({ accent: i === 0 ? { kind: 'art' } : { kind: 'art', pick: i } })
                      }
                    />
                  ))}
                </div>
              </div>
            )}
            <span className="text-xs text-fg-subtle">
              {t(
                artColors.length > 0
                  ? 'settings.colorFrom.art.hint'
                  : 'settings.colorFrom.art.empty',
              )}
            </span>
          </div>
        )}

        {source === 'system' && (
          <div className="mt-1 flex items-center gap-3">
            {systemHex && (
              <span
                aria-hidden
                className="size-11 shrink-0 rounded-[34%] border border-fg/15"
                style={{ background: systemHex }}
              />
            )}
            <span className="text-xs text-fg-subtle">
              {t(systemHex ? systemHint() : 'settings.colorFrom.system.none')}
            </span>
          </div>
        )}

        {source === 'pick' && (
          <div className="mt-1 flex flex-col gap-2">
            <div
              role="radiogroup"
              aria-label={t('settings.accent')}
              className="flex flex-wrap items-center gap-3 p-1"
            >
              {ACCENT_PRESETS.map((p) => (
                <Swatch
                  key={p.id}
                  seed={toHex(presetRgb(p.id))}
                  variant={variant}
                  label={t(ACCENT_KEYS[p.id])}
                  selected={accent.kind === 'preset' && accent.id === p.id}
                  onSelect={() => update({ accent: { kind: 'preset', id: p.id } })}
                />
              ))}
              <label
                className={cn(
                  'flex h-11 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm has-focus-visible:outline-2 has-focus-visible:outline-accent',
                  accent.kind === 'custom' ? 'border-fg' : 'border-border text-fg-muted',
                )}
              >
                {accent.kind === 'custom' ? (
                  <span
                    className="size-5 rounded-full border border-fg/20"
                    style={{ background: customHex }}
                  />
                ) : (
                  <Plus className="size-4" />
                )}
                {t('settings.accent.custom')}
                <input
                  type="color"
                  value={customHex}
                  onChange={(e) => update({ accent: { kind: 'custom', hex: e.target.value } })}
                  className="sr-only"
                />
              </label>
            </div>
            <span className="text-xs text-fg-subtle">{t('settings.accent.hint')}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm text-fg-muted">{t('settings.style')}</span>
        <Segmented
          label={t('settings.style')}
          value={prefs.variant}
          options={STYLES.map((x) => ({ id: x.id, text: t(x.key) }))}
          onChange={(style) => update({ variant: style })}
        />
        <span className="text-xs text-fg-subtle">{t('settings.style.hint')}</span>
      </div>
    </div>
  );
}
