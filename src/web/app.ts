import { createElement } from 'react';
import { detours, sites } from '../data/exploration.ts';
import { samples } from '../data/samples.js';
import { WheelLife as current } from '../engine/index.ts';
import { getActiveBattle } from '../engine/skirmish.ts';
import type { BookRecord, PendingTurn, WheelLifeLike } from '../engine/types.ts';
import { decode, encode, revision, ruleLabel, store } from '../platform/save.ts';
import { CURRENT_SAVE_KEY, PREVIOUS_SAVE_KEY, RECOVERY_KEY, SaveVault } from '../platform/vault.ts';
import { autoDefaults, pauseReason, validateAutoSettings } from './auto-policy.ts';
import { clearChoices, mountChoices } from './choices.tsx';
import type { CombatTransition } from './combat-panel.tsx';
import { renderAction, renderDashboard } from './dashboard.tsx';
import { downloadFile } from './ending-card.ts';
import {
  clearPanel, CollectionPanel, CyclePanel, EndingSummaryPanel, FireListPanel, FormulasPanel,
  GoalsPanel, JournalPanel, LegacyCollectionPanel, OddsList, ProfilePanel, renderPanel, TiesPanel, VesselPanel,
} from './panels.tsx';
import { createUxController } from './ux.ts';
import { AutoPanel, LoadPreviewPanel, SampleMenuPanel, SaveErrorPanel, VaultPanel } from './vault-panel.tsx';
import {
  actionMeta, buildActionPrompt, buildDashboardData, buildLifeReport, computeAnswerFontSize,
  createBadges, MARK_LABELS, pathsOf, saveSummary, type WebRules,
} from './view-model.ts';

declare const SAMPLE_DATA: Record<string, string>;
type TrialBackup = { text: string; blocked: boolean; label: string } | null;

const byId = (id: string) => document.getElementById(id)!;
const face = byId('dial');
const topic = byId('topic');
const answer = byId('answer');
const vault = new SaveVault(store);
const AUTO_SETTINGS_KEY = 'doupo.auto.settings';

let rules = current as unknown as WebRules;
let life!: WheelLifeLike;
let entry: PendingTurn | null = null;
let mode: 'ready' | 'settled' | 'finished' = 'ready';
let trial: TrialBackup = null;
let book: BookRecord = { lives: 0, points: 0, marks: [], history: [], badges: [], worlds: [] };
let autoMode = '';
let autoTimer = 0;
let blocked = false;
let autoSettings: ReturnType<typeof validateAutoSettings> = { ...autoDefaults };
const badges = createBadges(() => book, current.lines36);

const ux = createUxController({
  byId,
  face,
  isTrial: () => trial !== null,
  getLife: () => life,
  getRules: () => rules,
  stopAuto,
  clearChoiceScene: clearChoices,
  clearPanelScene: clearPanel,
});

const openPanel = (title: string, node: ReturnType<typeof createElement>) => {
  stopAuto();
  renderPanel(title, node);
  ux.openModal('panel');
};
const paint = (fx = '', label = '') =>
  renderDashboard(buildDashboardData(life.state, revision(life), entry, rules, fx, label));
const showAnswer = (text: string) => {
  if (answer.textContent === text && answer.style.fontSize) return;
  answer.textContent = text;
  answer.classList.add('balanced');
  answer.style.fontSize = computeAnswerFontSize(text);
};
function syncAction(next: PendingTurn | null) {
  byId('odds').hidden = !next || !!next.slot.choose;
  const prompt = buildActionPrompt(next, mode);
  face.setAttribute('aria-label', prompt.ariaLabel);
  renderAction({ heading: prompt.heading, hint: prompt.hint, action: prompt.action });
}
function showDeck() {
  entry = life.peek();
  if (!entry) return;
  mode = 'ready';
  topic.textContent = entry.slot.title;
  topic.parentElement!.style.fontSize = Math.min(5, 68 / (topic.textContent.length + 0.4)) + 'cqw';
  face.setAttribute('aria-disabled', 'false');
  showAnswer(entry.slot.choose ? '由你定夺' : '机缘待揭');
  paint();
  syncAction(entry);
}
const dumpSave = () => encode(life, book, [...ux.seen]);
function persist() {
  if (trial) {
    byId('saved').textContent = '试玩 · 第 ' + life.count + ' 轮';
    return;
  }
  if (blocked) return;
  try {
    const text = dumpSave();
    const prev = store.getItem(CURRENT_SAVE_KEY);
    if (prev && (life.count % 25 === 0 || life.state.ended) && prev !== text) vault.backup(prev, '轮次检查点');
    store.setItem(CURRENT_SAVE_KEY, text);
    byId('saved').textContent = life.state.ended
      ? '此生已归档'
      : (revision(life) >= 40 ? '已存' : '旧局 ' + revision(life) / 10) + ' · 第 ' + life.count + ' 轮';
  } catch {
    byId('saved').textContent = '未能保存 · 请导出';
  }
}
const exportText = () => downloadFile('人生纪事.txt', life.lines.join('\n'), 'text/plain;charset=utf-8');
const vaultError = (err: Error) => alert('操作未完成：' + err.message + '。当前进度保留，可先导出文件。');

function stopAuto() {
  window.clearTimeout(autoTimer);
  autoMode = '';
  byId('auto').textContent = '自动';
}
function autoNext() {
  if (!autoMode || ux.modalOpen() || mode === 'finished') return stopAuto();
  if (mode === 'settled') showDeck();
  if (!entry) return stopAuto();
  if (entry.slot.choose) {
    stopAuto();
    openChoiceModal();
    return;
  }
  if (autoMode === '自定') {
    const reason = pauseReason(entry, autoSettings);
    if (reason) {
      stopAuto();
      showAnswer('已暂停 · ' + reason);
      return;
    }
    return play();
  }
  const danger = entry.options.some((x) => x.option.f.death);
  const id = entry.slot.id;
  if (
    autoMode !== '到底' &&
    (danger ||
      /^(fireName|firePrep|refine|cure|awake|ascend|war|merge|resolve36|duel36|cloudRoll|memory)$/.test(id) ||
      (autoMode === '突破' && ['promote', 'greatUp'].includes(id)))
  ) {
    stopAuto();
    showAnswer('已暂停 · 点击继续');
    return;
  }
  play();
}
function openChoiceModal(combatTransition: CombatTransition = null) {
  stopAuto();
  if (!entry) return;
  const list = byId('choiceList');
  byId('choiceTitle').textContent = entry.slot.title;
  byId('choiceWhy').textContent = entry.slot.why || '做出你的命运抉择：';
  byId('choiceWhy').hidden = entry.slot.scene?.type === 'combat';
  clearChoices();
  list.innerHTML = '';
  const pending = entry;
  const choose = (idx?: number) => {
    if (entry !== pending || life.peek() !== pending || byId('choiceModal').hidden) return;
    ux.closeModal('choiceModal');
    if (pending.slot.choose && idx !== undefined) life.choose(idx);
    resolveAction();
  };
  const actor = life.state;
  const furnaceMode = ['craft', 'letterBrew'].includes(entry.slot.id) && !entry.slot.choose;
  const rows = furnaceMode
    ? []
    : entry.options.map(({ option }) => ({
        label: option.label,
        description:
          [...new Set([option.desc, rules.preview(actor, option)].filter(Boolean).flatMap((t) => t.split(' · ')))].join(' · ') ||
          '点击选择',
        meta: /^(bazaar|letter|den|postBridge)/.test(entry!.slot.id) ? [] : actionMeta(option),
        balance: entry!.slot.id === 'bazaar' ? actor.silver + (option.f.d?.silver || 0) : undefined,
      }));
  const map =
    entry.slot.id === 'explore' && revision(life) >= 40
      ? {
          start: entry.slot.start!,
          points: [...sites, ...detours.filter((d) => !actor.discoveries?.includes(d.name))].map((p, i) => ({
            ...p,
            side: i >= sites.length,
            visited: actor.visited?.includes(p.name),
          })),
          identity: byId('ident').textContent || '',
          silver: actor.silver,
          herbs: actor.herbs ?? 0,
          armor: actor.armor,
        }
      : undefined;
  mountChoices(list, {
    entry,
    actor,
    rows,
    map,
    combatTransition,
    showCampVessel: entry.slot.id === 'camp' && Boolean(actor.pill) && Boolean(actor.herbs),
    furnaceMode,
    choose,
  });
  ux.openModal('choiceModal');
}
function afterTurn(before: ReturnType<typeof ux.snapshot>) {
  const s = life.state;
  if (s.ended) {
    book.lives++;
    book.points += Math.max(3, s.rank + 3 * s.renown36 + 2 * s.fires.length);
    book.history.unshift(buildLifeReport(s, rules));
    book.history.length = Math.min(8, book.history.length);
    for (const [n, ok] of Object.entries({
      丹心: s.pill >= 3, 余烬: s.fires.length, 兽魂: rules.beast(s),
      道心: s.rank >= 7, 故人: s.friend || s.yanFriend || s.successor, 商印: s.silver >= 40,
    })) if (ok && !book.marks.includes(n)) book.marks.push(n);
  }
  for (const [name, , test] of badges) if (!book.badges.includes(name) && test(s)) book.badges.push(name);
  for (const n of pathsOf(s, rules.lines36)) if (!book.worlds.includes(n)) book.worlds.push(n);
  persist();
  if (s.ended) {
    stopAuto();
    return showSummary();
  }
  const newFire = s.fires.length > before.fires.length;
  const awake = (s.bloodAwake && !before.blood) || (s.form && !before.form);
  if (autoMode && autoMode !== '到底' && (autoMode === '自定' ? (autoSettings.fire && newFire) || (autoSettings.story && awake) : newFire || awake))
    stopAuto();
  if (autoMode) autoTimer = window.setTimeout(autoNext, Math.max(85, 660 / ux.speed()));
}
function resolveAction() {
  if (!entry) return;
  const previous = entry;
  const option = previous.options[previous.index].option;
  const combat = previous.slot.scene?.type === 'combat';
  const activeBattle = getActiveBattle(life.state);
  const transition: CombatTransition = combat && activeBattle
    ? { before: structuredClone(activeBattle), action: option.f.combatAction }
    : null;
  const before = ux.snapshot(life.state);
  life.commit();
  mode = life.state.ended ? 'finished' : 'settled';
  if (life.state.fallen && !life.state.ended && life.peek()?.slot.id === 'soulChoice')
    previous.effect = '肉身陨落，残魂未散';
  showAnswer(option.label);
  paint(previous.effect, option.label);
  ux.result(before, life.state, previous, option.label);
  afterTurn(before);
  const next = life.peek();
  syncAction(next);
  if (!next) return;
  const chain = combat || ['plan', 'camp', 'explore', 'roadEvent', 'letters', 'letterPharmacy', 'academySurvey', 'jiamaSurvey', 'beastSurvey', 'centralSurvey', 'upperSurvey'].includes(previous.slot.id);
  if (chain && (next.slot.choose || ['craft', 'letterBrew'].includes(next.slot.id))) {
    showDeck();
    showAnswer(option.label);
    openChoiceModal(transition);
  }
}
function play() {
  if (ux.modalOpen()) return;
  if (mode === 'finished') return showSummary();
  if (mode === 'settled') showDeck();
  if (entry?.slot.choose || ['craft', 'letterBrew'].includes(entry?.slot.id || '')) return openChoiceModal();
  resolveAction();
}
function fresh(mark = '') {
  stopAuto();
  ux.reset();
  rules = current as unknown as WebRules;
  life = new rules.Life(undefined, mark, book.history[0]?.legacy || '', book.history[0]?.ancestry);
  mode = 'ready';
  showDeck();
  ux.scene(life.state);
}
function install(data: ReturnType<typeof decode>) {
  stopAuto();
  ux.reset();
  rules = data.rules as WebRules;
  life = data.run;
  book = data.book;
  for (const v of data.seen) ux.seen.add(v);
  ux.save();
  ux.restore();
  ux.scene(life.state);
  if (life.state.ended) {
    mode = 'finished';
    entry = null;
    syncAction(null);
    topic.textContent = '此生终章';
    showAnswer(life.state.ending);
    paint();
    face.setAttribute('aria-label', '查看人生卡');
    showSummary();
  } else showDeck();
  blocked = false;
  persist();
}
function renew(mark = '') {
  if (!life.state.ended && life.count && !confirm('本世尚未结束。重开将覆盖当前进度，保留图鉴与历代记录。确定重开？')) return;
  if (!trial) {
    try {
      if (blocked) {
        const raw = store.getItem(CURRENT_SAVE_KEY);
        if (raw) store.setItem(RECOVERY_KEY, raw);
      } else if (life.count) vault.backup(dumpSave(), '重开前备份');
    } catch (err) {
      return vaultError(err instanceof Error ? err : new Error(String(err)));
    }
  }
  blocked = false;
  fresh(mark);
  persist();
}
const showSummary = () =>
  openPanel('此生终章', createElement(EndingSummaryPanel, {
    state: life.state, rev: revision(life), book, ruleLabelText: ruleLabel(revision(life)),
    report: buildLifeReport(life.state, rules), onExportText: exportText, onCycle: openCycle,
  }));
const openCycle = () =>
  openPanel('轮回录 · ' + book.lives + ' 世', createElement(CyclePanel, {
    book, ended: life.state.ended, onSummary: showSummary, onRenew: renew,
    onUnlockMark: (m) => {
      if (book.points >= 30 && !book.marks.includes(m) && Object.hasOwn(MARK_LABELS, m)) {
        book.marks.push(m); book.points -= 30; persist(); openCycle();
      }
    },
  }));
const openCollection = () =>
  openPanel('万物图鉴', createElement(CollectionPanel, {
    seenCount: ux.seen.size, book, lines36: rules.lines36, badges,
    onOpenLegacy: () => openPanel('万物图鉴 · 总计 ' + ux.seen.size + ' 项', createElement(LegacyCollectionPanel, { seen: ux.seen })),
    onOpenFires: () => openPanel('异火谱', createElement(FireListPanel, { seen: ux.seen, fireInfo: rules.fireInfo })),
    onOpenVessel: () => openPanel('碧落鼎 · 三足丹炉', createElement(VesselPanel, { state: life.state, onBack: openCollection })),
  }));
const openFiles = () => {
  if (trial) return openSampleMenu();
  openPanel('存档与纪事', createElement(VaultPanel, {
    vault, roundCount: life.count, savedText: byId('saved').textContent || '', lifeRev: revision(life),
    book, ended: life.state.ended, blocked, dumpSave, onExportText: exportText,
    onImportFile: importFile, onPreviewLoad: previewLoad, onVaultError: vaultError,
    onRefresh: openFiles, onShowSummary: showSummary,
  }));
};
function previewLoad(text: string, name = '导入文件') {
  try {
    const parsed = decode(text);
    const rev = revision(parsed.run);
    openPanel('载入预览 · ' + name, createElement(LoadPreviewPanel, {
      summary: saveSummary(parsed, rev, ruleLabel(rev)), lives: parsed.book.lives, seenCount: parsed.seen.length,
      onCancel: openFiles,
      onConfirm: () => {
        try {
          install(vault.replaceCurrent(text, blocked ? store.getItem(CURRENT_SAVE_KEY) : dumpSave()));
        } catch (err) {
          vaultError(err instanceof Error ? err : new Error(String(err)));
        }
      },
    }));
  } catch (err) {
    vaultError(err instanceof Error ? err : new Error(String(err)));
  }
}
function importFile() {
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = '.json';
  file.onchange = async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      if (f.size > 4000000) throw Error();
      previewLoad(await f.text(), f.name);
    } catch {
      alert('存档格式或版本不匹配，当前进度保留。');
    }
  };
  file.click();
}
function openSampleMenu() {
  openPanel('浮生一梦 · 试玩', createElement(SampleMenuPanel, {
    isTrial: trial !== null, samples,
    onReturn: () => {
      if (!trial) return;
      const saved = trial;
      ux.seen.clear();
      install(decode(saved.text));
      blocked = saved.blocked;
      trial = null;
      byId('sample').textContent = '试玩';
      byId('saved').textContent = saved.label;
    },
    onStartSample: (id) => {
      const sample = decode(SAMPLE_DATA[id]);
      trial ??= { text: dumpSave(), blocked, label: byId('saved').textContent || '' };
      ux.seen.clear();
      byId('sample').textContent = '退出试玩';
      install(sample);
      if (entry && (entry.slot.choose || ['craft', 'letterBrew'].includes(entry.slot.id))) openChoiceModal();
    },
  }));
}

face.addEventListener('click', () => (autoMode ? stopAuto() : play()));
face.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.code === 'Space') {
    ev.preventDefault();
    if (!ev.repeat) autoMode ? stopAuto() : play();
  }
});
byId('odds').onclick = () => {
  const next = life.peek();
  if (!next || next.slot.choose) return;
  openPanel(next.slot.title + ' · 可能结果', createElement('div', null,
    createElement('p', null, '按当前条件计算，百分比四舍五入。查看不会消耗行动。'),
    createElement(OddsList, { options: next.options })));
};
byId('profile').onclick = () =>
  openPanel(life.state.ended ? '人生总览' : '人物档案', createElement(ProfilePanel, { state: life.state, rules, rounds: life.count }));
byId('journal').onclick = () =>
  openPanel('人生纪事（共 ' + ux.logs().length + ' 幕）', createElement(JournalPanel, { logs: ux.logs() }));
byId('collection').onclick = openCollection;
byId('cycle').onclick = openCycle;
byId('restart').onclick = () => renew();
byId('files').onclick = openFiles;
byId('sample').onclick = openSampleMenu;
byId('goals').onclick = () =>
  openPanel('机缘与志业', createElement(GoalsPanel, {
    state: life.state, rev: revision(life), entry, rules,
    onOpenFormulas: () => openPanel('驿站丹谱', createElement(FormulasPanel, { state: life.state })),
    onOpenTies: () => byId('ties').click(),
    onOpenCollection: openCollection,
  }));
byId('ties').onclick = () =>
  openPanel('天下与故人', createElement(TiesPanel, { state: life.state, rev: revision(life), rules, lines36: rules.lines36 }));
byId('auto').onclick = () => {
  if (autoMode) return stopAuto();
  if (mode === 'finished') return showSummary();
  let storageBroken = false;
  try {
    const raw = store.getItem(AUTO_SETTINGS_KEY);
    if (raw) autoSettings = validateAutoSettings(JSON.parse(raw));
  } catch {
    storageBroken = true;
    autoSettings = { ...autoDefaults };
  }
  openPanel('自动推进', createElement(AutoPanel, {
    initialSettings: autoSettings, storageBroken,
    onQuickStart: (k) => { ux.closeModal('panel'); autoMode = k; byId('auto').textContent = '暂停'; autoNext(); },
    onCustomStart: (settings) => {
      autoSettings = settings;
      try { store.setItem(AUTO_SETTINGS_KEY, JSON.stringify(autoSettings)); } catch { alert('自动设置未能保存，本次仍按所选条件运行。'); }
      ux.closeModal('panel'); autoMode = '自定'; byId('auto').textContent = '暂停'; autoNext();
    },
  }));
};

try {
  const raw = store.getItem(CURRENT_SAVE_KEY) || store.getItem(PREVIOUS_SAVE_KEY);
  if (raw) install(decode(raw));
  else fresh();
} catch {
  blocked = true;
  fresh();
  byId('saved').textContent = '本机存档不可用';
  openPanel('未能读取本机记录', createElement(SaveErrorPanel));
}

if (typeof ResizeObserver !== 'undefined')
  new ResizeObserver(() => {
    if (!life) return;
    if (mode !== 'ready' && entry) paint(entry.effect, entry.options[entry.index].option.label);
    else paint();
  }).observe(face);
