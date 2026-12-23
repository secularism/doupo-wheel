export const autoDefaults = Object.freeze({
  breakthrough: true,
  story: true,
  fire: true,
  resources: true,
  danger: true,
});

const keyEvents = new Set([
  'fireName',
  'firePrep',
  'refine',
  'cure',
  'awake',
  'ascend',
  'war',
  'merge',
  'resolve36',
  'duel36',
  'cloudRoll',
  'memory',
  'council',
  'rekindle',
  'soulChoice',
  'rebuild',
  'assembly',
  'vote',
]);

type AutoSettings = Record<keyof typeof autoDefaults, boolean>;
type Effect = {
  fire?: string;
  death?: string;
  d?: Partial<Record<'ward' | 'elixirs' | 'herbs' | 'silver', number>>;
};
type AutoEntry = {
  slot: { id: string; choose?: boolean };
  options: ReadonlyArray<{ option: { f: Effect } }>;
};

export function pauseReason(entry: AutoEntry | null | undefined, settings: AutoSettings): string {
  if (!entry) return '此生已结束';
  if (entry.slot.choose) return '等待你的抉择';
  if (settings.breakthrough && ['promote', 'greatUp'].includes(entry.slot.id)) return '即将突破';
  if (settings.story && keyEvents.has(entry.slot.id)) return '关键剧情';
  if (
    settings.fire &&
    (['fireName', 'firePrep', 'refine'].includes(entry.slot.id) ||
      entry.options.some(({ option }) => option.f.fire))
  )
    return '异火机缘';
  if (settings.danger && entry.options.some(({ option }) => option.f.death)) return '可能身亡';
  if (
    settings.resources &&
    entry.options.some(({ option }) => {
      const delta = option.f.d || {};
      return (
        (delta.ward ?? 0) < 0 ||
        (delta.elixirs ?? 0) < 0 ||
        (delta.herbs ?? 0) < 0 ||
        (delta.silver ?? 0) < 0
      );
    })
  )
    return '即将消耗资源';
  return '';
}

export function validateAutoSettings(value: unknown): AutoSettings {
  if (!value || typeof value !== 'object') throw Error('自动设置格式不符');
  const settings: AutoSettings = { ...autoDefaults };
  for (const key of Object.keys(autoDefaults) as (keyof AutoSettings)[]) {
    const field: unknown = Reflect.get(value, key);
    if (typeof field !== 'boolean') throw Error('自动设置格式不符');
    settings[key] = field;
  }
  return settings;
}
