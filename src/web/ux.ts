import type { GameState, PendingTurn, WheelLifeLike } from '../engine/types.ts';
import { store } from '../platform/save.ts';
import { zone } from '../story/timeline.js';
import { landscapes } from './landscapes.js';
import type { WebRules } from './view-model.ts';

export interface MilestoneSnapshot {
  rank: number;
  upper?: boolean;
  upperRank?: number;
  emperor: boolean;
  realm: string;
  fires: string[];
  blood?: boolean;
  form: boolean;
  grade: number;
  pill: number;
  loot: string[];
}

export interface UxDeps {
  byId(id: string): HTMLElement;
  face: HTMLElement;
  isTrial(): boolean;
  getLife(): WheelLifeLike;
  getRules(): WebRules;
  stopAuto(): void;
  clearChoiceScene(): void;
  clearPanelScene(): void;
}

export function createUxController(deps: UxDeps) {
  const { byId, face } = deps;
  let speedIndex = 0;
  let toastTimer = 0;
  let logs: string[] = [];
  let seen = new Set<string>();
  let lastTheme = '';

  try {
    seen = new Set(JSON.parse(store.getItem('doupo3.collection') || '[]'));
  } catch {
    /* 忽略不可用的本地图鉴缓存。 */
  }

  const save = () => {
    try {
      if (deps.isTrial()) return;
      store.setItem('doupo3.collection', JSON.stringify([...seen]));
    } catch {
      /* 存储受限时不影响游玩。 */
    }
  };

  function hideToast() {
    window.clearTimeout(toastTimer);
    byId('toast').classList.remove('show');
  }

  function toast(kind: string, title: string, ms = 1600) {
    if (speedIndex === 2) return;
    window.clearTimeout(toastTimer);
    byId('toastType').textContent = kind;
    byId('toastTitle').textContent = title;
    byId('toast').classList.add('show');
    toastTimer = window.setTimeout(hideToast, ms);
  }

  function scene(s: GameState) {
    const name = s.upper ? '大千世界' : (s.route ? zone(s) : s.origin) || s.family || '斗气大陆';
    const theme: keyof typeof landscapes =
      name === '中州'
        ? 'central'
        : s.upper
          ? 'upper'
          : /沙漠|石漠|蛇/.test(name)
            ? 'desert'
            : /黑角|魂|九幽|冥/.test(name)
              ? 'dark'
              : /古龙|兽域|天目|莽荒|魔兽/.test(name)
                ? 'wild'
                : 'realm';
    if (theme === lastTheme) return;
    lastTheme = theme;
    (byId('landscape') as HTMLImageElement).src = landscapes[theme];
    document.body.style.setProperty('--scene', `url("${landscapes[theme]}")`);
    byId('sheet').setAttribute('data-theme', theme);
  }

  function snapshot(s: GameState): MilestoneSnapshot {
    return {
      rank: s.rank,
      upper: s.upper,
      upperRank: s.upperRank,
      emperor: s.emperor,
      realm: deps.getRules().realm(s),
      fires: [...s.fires],
      blood: s.bloodAwake,
      form: s.form,
      grade: s.grade,
      pill: s.pill,
      loot: [...s.loot],
    };
  }

  function result(before: MilestoneSnapshot, s: GameState, e: PendingTurn, label: string) {
    const rn = deps.getRules().realm(s);
    logs = deps.getLife().lines;
    for (const x of [
      ...s.fires.map((n) => '异火 · ' + n),
      ...s.loot.map((n) => '宝物 · ' + n),
      ...s.skills.map((n) => '能力 · ' + n.name),
      ...(rn ? ['境界 · ' + rn] : []),
    ]) {
      seen.add(x);
    }
    if (s.ended) seen.add('结局 · ' + s.ending);
    save();
    scene(s);
    const fire = s.fires.find((n) => !before.fires.includes(n));
    const majorRank =
      s.upper !== before.upper ||
      s.emperor !== before.emperor ||
      (s.upperRank ?? -1) > (before.upperRank ?? -1) ||
      (s.rank > before.rank && [1, 3, 5, 6, 7, 8, 10, 11].includes(s.rank));
    if (s.ended) {
      toast('人生终章', s.ending || '尘埃落定', 2400);
    } else if (fire) {
      toast('异火收服', fire, 2000);
    } else if (majorRank) {
      toast('境界突破', rn, 1800);
    } else if ((s.bloodAwake && !before.blood) || (s.form && !before.form)) {
      toast('特殊觉醒', label, 1600);
    } else if (e.slot.id === 'mantra' && s.grade > before.grade) {
      toast('焚诀进化', s.method, 1600);
    } else if (s.pill > before.pill && s.pill >= 7) {
      toast('炼药宗师', label, 1500);
    }
  }

  function openModal(id: 'panel' | 'choiceModal') {
    const modal = byId(id);
    modal.hidden = false;
    const scroller = modal.querySelector('.modal-scroll');
    if (scroller) scroller.scrollTop = 0;
    modal.querySelector('button')?.focus();
  }

  function closeModal(id: 'panel' | 'choiceModal') {
    const modal = byId(id);
    if (!modal.hidden) {
      modal.hidden = true;
      if (id === 'choiceModal') deps.clearChoiceScene();
      if (id === 'panel') deps.clearPanelScene();
      face.focus();
    }
  }

  byId('speed').onclick = () => {
    speedIndex = (speedIndex + 1) % 3;
    byId('speed').textContent = ['普通', '快速', '极速'][speedIndex];
  };
  byId('closePanel').onclick = () => closeModal('panel');
  byId('panel').addEventListener('click', (e) => {
    if (e.target === byId('panel')) closeModal('panel');
  });
  byId('closeChoice').onclick = () => closeModal('choiceModal');
  byId('choiceModal').addEventListener('click', (e) => {
    if (e.target === byId('choiceModal')) closeModal('choiceModal');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      deps.stopAuto();
      closeModal('panel');
      closeModal('choiceModal');
      face.focus();
    }
  });

  for (const id of ['panel', 'choiceModal'] as const) {
    const node = byId(id);
    node
      .querySelector('[role=dialog]')
      ?.setAttribute('aria-labelledby', id === 'panel' ? 'panelTitle' : 'choiceTitle');
    node.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const buttons = node.querySelectorAll<HTMLElement>(
        'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)',
      );
      if (!buttons.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  return {
    seen,
    logs: () => logs,
    save,
    restore() {
      logs = deps.getLife().lines;
    },
    snapshot,
    result,
    scene,
    openModal,
    closeModal,
    toast,
    reset() {
      hideToast();
      closeModal('panel');
      closeModal('choiceModal');
      logs = [];
      lastTheme = '';
    },
    speed: () => [1, 3, 1000][speedIndex],
    modalOpen: () => !byId('choiceModal').hidden || !byId('panel').hidden,
  };
}
