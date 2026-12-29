import { createElement } from 'react';
import { earnedMarks, endingSummary, MARK_LABELS } from '../engine/heritage.ts';
import { randomStep } from '../engine/random-step.ts';
import { WheelLife as current } from '../engine/index.ts';
import type { BookRecord, PendingTurn, WheelLifeLike } from '../engine/types.ts';
import { decode, encode, revision, ruleLabel, store } from '../platform/save.ts';
import { CURRENT_SAVE_KEY, PREVIOUS_SAVE_KEY, RECOVERY_KEY, SaveVault } from '../platform/vault.ts';
import { renderAction, renderDashboard } from './dashboard.tsx';
import { downloadFile } from './ending-card.ts';
import {
  clearPanel, CollectionPanel, CyclePanel, EndingSummaryPanel, FireListPanel, FormulasPanel,
  GoalsPanel, JournalPanel, LegacyCollectionPanel, ProfilePanel, renderPanel, TiesPanel,
} from './panels.tsx';
import { createUxController } from './ux.ts';
import { LoadPreviewPanel, SaveErrorPanel, VaultPanel } from './vault-panel.tsx';
import {
  buildActionPrompt, buildDashboardData, buildLifeReport, recentEvents,
  createBadges, pathsOf, saveSummary, type WebRules,
} from './view-model.ts';

const byId = (id: string) => document.getElementById(id)!;
const face = byId('dial');
const topic = byId('topic');
const answer = byId('answer');
const vault = new SaveVault(store);
let rules = current as unknown as WebRules;
let life!: WheelLifeLike;
let entry: PendingTurn | null = null;
let mode: 'ready' | 'settled' | 'finished' = 'ready';
let book: BookRecord = { lives: 0, points: 0, marks: [], history: [], badges: [], worlds: [] };
let blocked = false;
const badges = createBadges(() => book, current.lines36);

const ux = createUxController({
  byId,
  face,
  getLife: () => life,
  getRules: () => rules,
  clearPanelScene: clearPanel,
});

const openPanel = (title: string, node: ReturnType<typeof createElement>) => {
  renderPanel(title, node);
  ux.openModal('panel');
};
function paint(fx = '', label = '') {
  const data = buildDashboardData(life.state, revision(life), entry, rules, fx, label);
  renderDashboard(data, recentEvents(life.lines), book.lives + (life.state.ended ? 0 : 1));
}
function showAnswer(text: string) {
  answer.textContent = text;
  answer.classList.toggle('long', text.length > 15);
}
function showTopic(title: string) {
  topic.textContent = title;
  byId('moment').classList.toggle('peril', entry?.slot.id === 'peril');
}
function syncAction(next: PendingTurn | null) {
  const prompt = buildActionPrompt(next, mode);
  face.setAttribute('aria-label', prompt.ariaLabel);
  renderAction({ heading: prompt.heading, hint: prompt.hint, action: prompt.action });
}
function showDeck() {
  entry = life.peek();
  if (!entry) return;
  mode = 'ready';
  showTopic(entry.slot.title);
  showAnswer(!life.count ? '初入斗气大陆' : entry.slot.id === 'peril' ? '大劫将至' : '机缘待揭');
  paint();
  syncAction(entry);
}
const dumpSave = () => encode(life, book, [...ux.seen]);
function persist() {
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

function afterTurn() {
  const s = life.state;
  if (s.ended) {
    book.lives++;
    book.points += Math.max(3, s.rank + 3 * s.renown36 + 2 * s.fires.length);
    book.history.unshift(buildLifeReport(s, rules));
    book.history.length = Math.min(8, book.history.length);
    for (const name of Object.keys(earnedMarks(s, rules.beast(s)))) {
      if (!book.marks.includes(name)) book.marks.push(name);
    }
  }
  for (const [name, , test] of badges) if (!book.badges.includes(name) && test(s)) book.badges.push(name);
  for (const n of pathsOf(s, rules.lines36)) if (!book.worlds.includes(n)) book.worlds.push(n);
  persist();
}
function play() {
  if (ux.modalOpen()) return;
  if (life.state.ended) return showSummary();
  const before = ux.snapshot(life.state);
  entry = randomStep(life);
  mode = life.state.ended ? 'finished' : 'settled';
  const label = entry.options[entry.index].option.label;
  showTopic(entry.slot.title);
  const next = life.peek();
  if (life.state.fallen && next?.slot.id === 'soulChoice') entry.effect = '肉身陨落，残魂未散';
  showAnswer(label);
  paint(entry.effect, label);
  ux.result(before, life.state, entry, label);
  afterTurn();
  syncAction(next);
  if (life.state.ended) showSummary();
}
function fresh(mark = '') {
  ux.reset();
  rules = current as unknown as WebRules;
  life = new rules.Life(undefined, mark, book.history[0]?.legacy || '', book.history[0]?.ancestry);
  showDeck();
  ux.scene(life.state);
}
function install(data: ReturnType<typeof decode>) {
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
    showTopic('此生终章');
    showAnswer(life.state.ending.replace(/，止步.*$/, ''));
    paint();
  } else showDeck();
  blocked = false;
  persist();
  if (life.state.ended) showSummary();
}
function renew(mark = '') {
  if (life.state.ended && !mark) return showSummary();
  if (!life.state.ended && life.count && !confirm('本世尚未结束。重开将覆盖当前进度，保留图鉴与历代记录。确定重开？')) return;
  try {
    if (blocked) {
      const raw = store.getItem(CURRENT_SAVE_KEY);
      if (raw) store.setItem(RECOVERY_KEY, raw);
    } else if (life.count) vault.backup(dumpSave(), '重开前备份');
  } catch (err) {
    return vaultError(err instanceof Error ? err : new Error(String(err)));
  }
  blocked = false;
  fresh(mark);
  persist();
  if (mark) ux.toast('继承前世印记', mark + ' · ' + MARK_LABELS[mark], 2400);
}
function showSummary() {
  const s = life.state;
  if (!s.ended) return;
  const summary = endingSummary(s, rules.realm(s), rules.beast(s), book.marks);
  openPanel('此生终章', createElement(EndingSummaryPanel, {
    state: s, rev: revision(life), book, summary, ruleLabelText: ruleLabel(revision(life)),
    report: buildLifeReport(s, rules), onExportText: exportText,
    onInherit: (name) => {
      if (life.state === s && summary.options.some((option) => option.name === name)) renew(name);
    },
  }));
}
const openCycle = () =>
  openPanel('轮回录 · ' + book.lives + ' 世', createElement(CyclePanel, {
    book, ended: life.state.ended, onSummary: showSummary,
    onOpenCollection: openCollection, onOpenGoals: openGoals, onOpenTies: openTies,
  }));
const openCollection = () =>
  openPanel('万物图鉴', createElement(CollectionPanel, {
    seenCount: ux.seen.size, book, lines36: rules.lines36, badges,
    onOpenLegacy: () => openPanel('万物图鉴 · 总计 ' + ux.seen.size + ' 项', createElement(LegacyCollectionPanel, { seen: ux.seen })),
    onOpenFires: () => openPanel('异火谱', createElement(FireListPanel, { seen: ux.seen, fireInfo: rules.fireInfo })),
  }));
const openFiles = () => {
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
face.addEventListener('click', play);
face.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.code === 'Space') {
    ev.preventDefault();
    if (!ev.repeat) play();
  }
});
byId('profile').onclick = () =>
  openPanel(life.state.ended ? '人生总览' : '人物档案', createElement(ProfilePanel, { state: life.state, rules, rounds: life.count }));
byId('journal').onclick = () =>
  openPanel('人生纪事（共 ' + ux.logs().length + ' 幕）', createElement(JournalPanel, { logs: ux.logs() }));
byId('cycle').onclick = openCycle;
byId('restart').onclick = () => renew(life.state.ended ? '' : life.state.mark);
byId('files').onclick = openFiles;
const openGoals = () =>
  openPanel('机缘与志业', createElement(GoalsPanel, {
    state: life.state, rev: revision(life), entry: life.peek(), rules,
    onOpenFormulas: () => openPanel('驿站丹谱', createElement(FormulasPanel, { state: life.state })),
    onOpenTies: openTies,
    onOpenCollection: openCollection,
  }));
const openTies = () =>
  openPanel('天下与故人', createElement(TiesPanel, { state: life.state, rev: revision(life), rules, lines36: rules.lines36 }));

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
