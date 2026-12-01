import {
  ButtonItem,
  DialogCheckbox,
  Dropdown,
  Field,
  PanelSection,
  PanelSectionRow,
  definePlugin,
  pluginConfig,
  subscribePluginConfig,
} from 'millennium';
import { useEffect, useState } from 'react';

interface FilterSettingsSnapshot {
  filterMode: 'text' | 'highlight' | 'hide';
  ignoreLocalization: boolean;
  ignoreCode: boolean;
  ignoreConceptArt: boolean;
  ignoreMarketing: boolean;
  ignoreEarlyAccess: boolean;
  ignorePreRelease: boolean;
  cacheRevision: number;
}

interface StatsSnapshot {
  totalChecked: number;
  totalFlagged: number;
}

type FlagKey =
  | 'ignoreLocalization'
  | 'ignoreCode'
  | 'ignoreConceptArt'
  | 'ignoreMarketing'
  | 'ignoreEarlyAccess'
  | 'ignorePreRelease';

const MODE_OPTIONS = [
  { data: 'text', label: 'Text Only — Compact disclosure tag' },
  { data: 'highlight', label: 'Highlight — Colored outline & thumbnail tint' },
  { data: 'hide', label: 'Hide Games — Remove matching items' },
];

const EXCEPTION_FIELDS: Array<{ key: FlagKey; label: string; description: string }> = [
  {
    key: 'ignoreLocalization',
    label: 'Ignore Translations',
    description: 'Allow AI-assisted subtitles, localization, and multilingual translation.',
  },
  {
    key: 'ignoreCode',
    label: 'Ignore Code & Dev Tools',
    description: 'Allow AI coding assistants, scripting helpers, or Copilot usage.',
  },
  {
    key: 'ignoreConceptArt',
    label: 'Ignore Concept Art',
    description: 'Allow early ideation or prototyping art replaced before final release.',
  },
  {
    key: 'ignoreMarketing',
    label: 'Ignore Marketing & Store Assets',
    description: 'Allow AI-assisted store page banners, trailers, or capsule art.',
  },
  {
    key: 'ignoreEarlyAccess',
    label: 'Ignore Early Access',
    description: 'Skip AI flags and filters on Early Access titles.',
  },
  {
    key: 'ignorePreRelease',
    label: 'Ignore Pre-Release',
    description: 'Skip AI flags and filters on Coming Soon or Pre-Purchase titles.',
  },
];

const DEFAULT_SETTINGS: FilterSettingsSnapshot = {
  filterMode: 'text',
  ignoreLocalization: false,
  ignoreCode: false,
  ignoreConceptArt: false,
  ignoreMarketing: false,
  ignoreEarlyAccess: false,
  ignorePreRelease: false,
  cacheRevision: 1,
};

const FLAG_KEY_SET = new Set<FlagKey>(EXCEPTION_FIELDS.map((f) => f.key));

const toBool = (v: unknown): boolean => v === true || v === 1 || v === 'true';

const applySettingsRecord = (
  raw: Record<string, unknown>,
  prev: FilterSettingsSnapshot
): FilterSettingsSnapshot => {
  const next: FilterSettingsSnapshot = { ...prev };
  if (raw.filterMode === 'text' || raw.filterMode === 'highlight' || raw.filterMode === 'hide') {
    next.filterMode = raw.filterMode;
  }
  EXCEPTION_FIELDS.forEach(({ key }) => {
    if (key in raw) {
      next[key] = toBool(raw[key]);
    }
  });
  if (typeof raw.cacheRevision === 'number') {
    next.cacheRevision = raw.cacheRevision;
  }
  return next;
};

const PluginIcon = () => {
  const [svgMarkup, setSvgMarkup] = useState<string>('');

  useEffect(() => {
    backend
      .getWarningIconSvg()
      .then((svg: string) => setSvgMarkup(svg || ''))
      .catch(() => {});
  }, []);

  if (!svgMarkup) {
    return (
      <span
        style={{
          display: 'inline-block',
          width: '16px',
          height: '16px',
          marginRight: '6px',
          borderRadius: '3px',
          backgroundColor: '#d32f2f',
        }}
      />
    );
  }

  return (
    <img
      src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`}
      alt="AI Filter"
      style={{
        width: '16px',
        height: '16px',
        marginRight: '6px',
        verticalAlign: 'middle',
      }}
    />
  );
};

const SettingsContent = () => {
  const [settings, setSettings] = useState<FilterSettingsSnapshot>(DEFAULT_SETTINGS);
  const [stats, setStats] = useState<StatsSnapshot>({ totalChecked: 0, totalFlagged: 0 });
  const [cacheNotice, setCacheNotice] = useState<string>('Clear Disclosure Cache');

  const refreshFromBackend = () => {
    pluginConfig
      .getAll()
      .then((res: Record<string, unknown>) => {
        if (res && typeof res === 'object' && Object.keys(res).length > 0) {
          setSettings((prev) => applySettingsRecord(res, prev));
          return;
        }
        return backend.getSettings().then((fallback: unknown) => {
          if (fallback && typeof fallback === 'object') {
            setSettings((prev) => applySettingsRecord(fallback as Record<string, unknown>, prev));
          }
        });
      })
      .catch(() =>
        backend
          .getSettings()
          .then((fallback: unknown) => {
            if (fallback && typeof fallback === 'object') {
              setSettings((prev) => applySettingsRecord(fallback as Record<string, unknown>, prev));
            }
          })
          .catch((err: unknown) => console.warn('[AI Disclosure] Backend RPC error:', err))
      );
    backend
      .getStats()
      .then((res: unknown) => {
        if (res && typeof res === 'object') {
          setStats(res as StatsSnapshot);
        }
      })
      .catch((err: unknown) => console.warn('[AI Disclosure] Backend RPC error:', err));
  };

  useEffect(() => {
    refreshFromBackend();
    const unsubscribe = subscribePluginConfig((changedKey: string, changedValue: unknown) => {
      if (!changedKey) {
        refreshFromBackend();
        return;
      }
      if (changedKey === 'filterMode') {
        if (changedValue === 'text' || changedValue === 'highlight' || changedValue === 'hide') {
          setSettings((prev) => ({ ...prev, filterMode: changedValue }));
        }
      } else if (FLAG_KEY_SET.has(changedKey as FlagKey)) {
        setSettings((prev) => ({ ...prev, [changedKey]: toBool(changedValue) }));
      } else if (changedKey === 'cacheRevision' && typeof changedValue === 'number') {
        setSettings((prev) => ({ ...prev, cacheRevision: changedValue }));
      } else if (changedKey === 'totalChecked' || changedKey === 'totalFlagged') {
        setStats((prev) => ({
          ...prev,
          [changedKey]: typeof changedValue === 'number' ? changedValue : Number(changedValue) || 0,
        }));
      }
    });
    return () => unsubscribe();
  }, []);

  const handleModeChange = (option: { data: string }) => {
    const nextMode = option.data as FilterSettingsSnapshot['filterMode'];
    setSettings((prev) => ({ ...prev, filterMode: nextMode }));
    pluginConfig
      .set('filterMode', nextMode)
      .catch((err: unknown) => {
        console.warn('[AI Disclosure] pluginConfig.set failed, falling back to RPC:', err);
        return backend.setFilterMode(nextMode);
      })
      .catch((err: unknown) => console.warn('[AI Disclosure] Backend RPC error:', err));
  };

  const handleFlagChange = (key: FlagKey, checked: unknown) => {
    const nextVal = typeof checked === 'boolean' ? checked : !settings[key];
    setSettings((prev) => ({ ...prev, [key]: nextVal }));
    pluginConfig
      .set(key, nextVal)
      .catch((err: unknown) => {
        console.warn('[AI Disclosure] pluginConfig.set failed, falling back to RPC:', err);
        return backend.setFilterFlag(key, nextVal);
      })
      .catch((err: unknown) => console.warn('[AI Disclosure] Backend RPC error:', err));
  };

  const handleClearCache = () => {
    backend
      .bumpCacheRevision()
      .then((nextRev: number) => {
        setSettings((prev) => ({ ...prev, cacheRevision: nextRev }));
        setCacheNotice('Cache Purged!');
        setTimeout(() => setCacheNotice('Clear Disclosure Cache'), 1500);
      })
      .catch((err: unknown) => console.warn('[AI Disclosure] Backend RPC error:', err));
  };

  const handleResetStats = () => {
    backend
      .resetStats()
      .then((res: unknown) => {
        if (res && typeof res === 'object') setStats(res as StatsSnapshot);
      })
      .catch((err: unknown) => console.warn('[AI Disclosure] Backend RPC error:', err));
  };

  return (
    <>
      <PanelSection title="Filter Mode">
        <PanelSectionRow>
          <Field
            label="Display Mode"
            description="Hide mode automatically falls back to Highlight on your personal Wishlist."
          >
            <Dropdown
              rgOptions={MODE_OPTIONS}
              selectedOption={settings.filterMode}
              onChange={handleModeChange}
            />
          </Field>
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title="Category Exceptions">
        {EXCEPTION_FIELDS.map((field) => (
          <PanelSectionRow key={field.key}>
            <DialogCheckbox
              label={field.label}
              description={field.description}
              controlled={true}
              checked={settings[field.key]}
              onChange={(checked: boolean) => handleFlagChange(field.key, checked)}
            />
          </PanelSectionRow>
        ))}
      </PanelSection>

      <PanelSection title="Statistics & Cache">
        <PanelSectionRow>
          <Field label="Games Checked" description="Total store items inspected across Steam Store views.">
            <span>{stats.totalChecked.toLocaleString()}</span>
          </Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <Field label="AI Disclosures Flagged" description="Games matching active AI disclosure rules.">
            <span>{stats.totalFlagged.toLocaleString()}</span>
          </Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={handleClearCache}>
            {cacheNotice}
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={handleResetStats}>
            Reset Statistics
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </>
  );
};

export default definePlugin(() => {
  console.log('[AI Disclosure] Millennium frontend plugin loaded.');
  return {
    title: 'AI Disclosure Filter',
    icon: <PluginIcon />,
    content: <SettingsContent />,
  };
});
