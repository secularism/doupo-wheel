type Landmark = { name: string; x: number; y: number; hint: string };
type Site = Landmark & { friend?: string };
type Detour = Landmark & {
  title: string;
  choices: [string, Partial<Record<'herbs' | 'silver' | 'sense' | 'rate' | 'pass' | 'armor', number>>][];
};
export const sites: Site[] = [
  { name: '药谷', x: 1, y: 1, hint: '采药 · 感知', friend: '小医仙' },
  { name: '商埠', x: 7, y: 3, hint: '经商 · 商金', friend: '雅妃' },
  { name: '龙窟', x: 7, y: 0, hint: '寻宝 · 防御', friend: '紫妍' },
  { name: '云台', x: 2, y: 4, hint: '悟道 · 破境', friend: '纳兰嫣然' },
  { name: '古祠', x: 4, y: 0, hint: '寻访 · 前世' },
];
export const detours: Detour[] = [
  {
    name: '渡口',
    x: 5,
    y: 2,
    hint: '摆渡人求助',
    title: '急流中的药箱',
    choices: [
      ['帮忙捞起药箱', { herbs: 2 }],
      ['替船夫撑篙', { silver: 12 }],
    ],
  },
  {
    name: '松林',
    x: 2,
    y: 2,
    hint: '林间传来笛声',
    title: '松下听风',
    choices: [
      ['循声寻访隐士', { sense: 1 }],
      ['静坐调息', { rate: 6 }],
    ],
  },
  {
    name: '石碑',
    x: 6,
    y: 4,
    hint: '残缺的古篆',
    title: '石上旧文',
    choices: [
      ['拓下残篇', { pass: 3 }],
      ['参悟护身诀', { armor: 8 }],
    ],
  },
];
