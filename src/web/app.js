import {denReport} from '../story/den.js';
import { letterReport, medicineReport } from '../story/letters.js';
import { houseReport } from '../story/school.js';
import { lineageOf, inscription } from '../engine/heritage.js';
import { showVessel } from './vessel.js';
import { worldReport } from '../engine/world.js';
import { drawMap } from './map.js';
import { drawDesertScene } from './desert-scene.js';
import { drawCombatScene } from './combat-scene.js';
import { landscapes, atlas } from './landscapes.js';
import { Library } from './../data/library.js';
import { store, decode, encode, revision, ruleLabel } from '../platform/save.js';
import { SaveVault, CURRENT_SAVE_KEY, PREVIOUS_SAVE_KEY, RECOVERY_KEY } from '../platform/vault.js';
import { dateLabel } from '../engine/calendar.js';
import { lifespan, endingReason } from '../engine/longevity.js';
import { evaluateEnding } from '../engine/ending.js';
import { autoDefaults, pauseReason, validateAutoSettings } from './auto-policy.js';
import { zone } from '../story/timeline.js';
import { assessment } from '../engine/assessment.js';
import { WheelLife as current } from './../engine/index.js';
let WheelLife = current,
  trial = null;
const byId = (id) => document.getElementById(id);
const face = byId('dial');
const topic = byId('topic'),
  answer = byId('answer'),
  restart = byId('restart');
const numZh = (n) => '零一二三四五六七八九'[n] || n;
let life, mode, entry;
function fitBox(id, size, min = 1.5) {
  const e = byId(id);
  e.style.fontSize = size + 'cqw';
  while (size > min && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) {
    size -= 0.13;
    e.style.fontSize = size + 'cqw';
  }
}
function paint(s, fx = '', label = '') {
  const need = WheelLife.need(s),
    rn = WheelLife.realm(s),
    active = s.rank >= 0,
    boost = WheelLife.rate(s) - 100;
  const baseWho = s.species || s.clan || s.route;
  const who = baseWho + (WheelLife.beast(s) && s.sex ? '（' + s.sex + '）' : '');
  byId('ident').textContent = [who || '斗破苍穹', s.age !== null ? s.age + '岁' : '', rn]
    .filter(Boolean)
    .join('  ·  ');
  byId('energy').textContent =
    s.emperor && !s.upper
      ? '斗帝'
      : active
        ? (s.upper ? '灵力 ' : '修为 ') + s.exp + ' / ' + need
        : !baseWho
          ? '山河寻踪'
          : s.origin || s.family || '';
  fitBox('info', 4.25);
  byId('progress').style.width =
    (s.emperor && !s.upper ? 100 : need ? Math.min(100, (s.exp / need) * 100) : 0) + '%';
  const signed = (n) => (n < 0 ? '－' : '＋') + Math.abs(n);
  const line = WheelLife.redline(s),
    wait = WheelLife.yearsLeft(s);
  const goal = ['斗者', '斗师', '大斗师', '斗灵', '斗王', '斗皇', '斗宗'][s.rank];
  const stats = [
    revision(life) >= 41 && s.year != null ? dateLabel(s) : '',
    s.upper
      ? '诛魔点 ' + s.merit
      : line && !s.ended
        ? goal + '限龄 ' + line + '岁'
        : wait
          ? '冲帝还需' + wait + '年'
          : '',
    boost ? '修炼' + signed(boost) + '%' : '',
    s.pass ? '破境' + signed(s.pass) : '',
    s.scars ? '暗伤×' + s.scars : '',
    s.armor ? '防御' + signed(s.armor) : '',
    s.power ? '战力＋' + s.power : '',
    s.ward ? '免死×' + s.ward : '',
  ];
  const trial =
    !s.ended && ['promote', 'ascend', 'greatUp'].includes(entry?.slot.id) && !fx
      ? '本次突破率 ' + entry.options[0].weight + '%　失败 ' + (100 - entry.options[0].weight) + '%'
      : '';
  byId('perks').textContent = s.route
    ? stats.filter(Boolean).join('　')
    : s.mode
      ? [s.mode, s.difficulty].filter(Boolean).join(' · ')
      : '八种出身　·　十二志向　·　百世因缘';
  fitBox('perks', 3.42);
  const tags = [
    ...(s.traits || []),
    s.reborn && '重塑肉身',
    s.region,
    s.vocation && s.vocation + '·' + s.renown36 + '功',
    s.academy36 && '化形入学',
    s.guest36 && s.guest36 + '客卿',
    s.oath ? '生死之交·萧炎' : '',
    s.triad ? '盟友·紫妍' : '',
    s.coKill ? '共斩魂天帝' : '',
    s.frontSaved ? '保全联军' : '',
    s.hasOrigin ? '封存源气' : '',
    s.beastKing ? '一域兽王' : '',
    s.office ? s.office + '·声望' + s.standing : '',
    s.owned,
    s.successor ? '传承有继' : s.protege,
    s.extraYears && line ? '延寿' + s.extraYears + '年' : '',
    s.position,
    s.blood ? (s.blood === 10 ? '神品血脉' : numZh(s.blood) + '品血脉') : '',
    s.yanDead ? '萧炎陨落' : s.enmity ? '萧炎旧怨×' + s.enmity : '',
    s.hall ? '魂殿' : s.coalition ? '抗魂联军' : '',
    s.jade && s.jade !== '萧家' ? '古玉·' + s.jade : '',
    s.yaoDest ? '药尘·' + s.yaoDest : '',
    s.order,
    s.house,
    s.avatar,
    s.fatherSaved ? '救下萧战' : '',
    s.yaoSaved ? '药族幸存' : '',
    ...s.loot.slice(-2),
  ];
  const feature = [
    ...tags,
    s.disciple ? '药老弟子' : s.ringOwner ? '骨炎戒' : '',
    s.bloodAwake ? '帝血觉醒' : '',
    s.yanFriend && !s.oath ? '挚友·萧炎' : '',
    s.friend ? '挚友·' + s.friend : '',
    s.lover,
    s.arrayKey ? '异火阵印' : '',
    s.clanSafe ? '萧族存续' : '',
    s.emperorMark ? '古帝传承' : '',
    s.clanRelic ? '祖传源气' : '',
    s.body,
    s.method,
    s.pill ? numZh(s.pill) + '品炼药师' : '',
    s.soul ? WheelLife.spirit(s) + '灵魂' : '',
    s.form ? '已化形' : '',
    ...s.fires,
    ...s.skills.map((x) => x.name),
    ...s.flags.filter((x) => !['雷劫', '可炼化', '续命', '源气'].includes(x)),
  ];
  if (s.rank >= 5 && !WheelLife.beast(s))
    feature.push(s.rank >= 8 ? '空间之力' : s.rank >= 7 ? '踏空' : '斗气化翼');
  const tray = byId('skills');
  tray.innerHTML = '';
  for (const t of [...new Set(feature.filter(Boolean))].slice(0, 18)) {
    const tag = document.createElement('span');
    tag.textContent = t;
    tray.appendChild(tag);
  }
  let fs = 3.3;
  tray.style.fontSize = fs + 'cqw';
  const h = byId('head');
  while (fs > 1.4 && h.scrollHeight > h.clientHeight + 1) {
    fs -= 0.12;
    tray.style.fontSize = fs + 'cqw';
  }
  const [chapter, plot, track, period] = WheelLife.titleAt(s);
  byId('arc').textContent = track + (chapter ? ' · ' + chapter : '');
  byId('when').textContent = period;
  byId('plot').textContent =
    s.year == null ? '开启旅程，揭晓出身与时代，遇到抉择时可自主选择。' : plot || '时间线未定';
  fitBox('chapter', 3.68);
  const story = byId('story'),
    bodyText = byId('plot');
  let size = 3.85;
  bodyText.style.fontSize = size + 'cqw';
  while (size > 2.4 && story.scrollHeight > story.clientHeight + 1) {
    size -= 0.1;
    bodyText.style.fontSize = size + 'cqw';
  }
  const effect = byId('effect');
  const pfx = fx.split(' · ').filter((t) => t && !label.includes(t) && !/^\d+岁$/.test(t));
  const xpHint =
    fx && active && label.includes('修为')
      ? s.exp >= need
        ? wait
          ? '尚需沉淀 ' + wait + ' 年'
          : '修为已满，可冲关'
        : '距突破还差 ' + (need - s.exp) + ' 修为'
      : '';
  const choiceHint = !s.ended && entry?.slot.choose && !fx ? '轻触场景查看行动与代价' : '';
  if (s.ended && revision(life) >= 43) {
    const evaluation = evaluateEnding(s);
    effect.textContent = `${s.ending === label ? '' : s.ending + ' · '}终局评价 ${evaluation.grade} · ${evaluation.score}/100`;
  } else {
    effect.textContent = s.ended
      ? s.ending === label
        ? ''
        : s.ending
      : choiceHint || trial || pfx.join(' · ') || xpHint;
  }
  fitBox('effect', 3.58, 2.4);
}
function showAnswer(t) {
  if (answer.textContent === t && answer.style.fontSize) return;
  answer.textContent = t;
  answer.classList.add('balanced');
  const em = Array.from(t).reduce((a, c) => a + (/[\d\.]/.test(c) ? 0.6 : 1), 0);
  answer.style.fontSize = (em <= 13.3 ? 6.4 : em <= 15.5 ? 5.6 : Math.min(5.75, 162 / em)) + 'cqw';
}
function showDeck() {
  entry = life.peek();
  if (!entry) return;
  mode = 'ready';
  topic.textContent = entry.slot.title;
  topic.parentElement.style.fontSize = Math.min(5, 68 / (topic.textContent.length + 0.4)) + 'cqw';
  face.setAttribute('aria-disabled', 'false');
  showAnswer(entry.slot.choose ? '由你定夺' : '机缘待揭');
  paint(life.state);
  sceneAction(entry);
}
function showOdds(list, options) {
  const total = options.reduce((n, x) => n + x.weight, 0);
  for (const { option, weight } of options) {
    const row = el36('div', option.label, list);
    row.className = 'craft-chance';
    row.style.setProperty('--chance', (weight / total) * 100 + '%');
    el36(
      'strong',
      weight / total < 0.0005 ? '<0.1%' : Number(((weight / total) * 100).toFixed(1)) + '%',
      row,
    );
  }
}
byId('odds').onclick = () => {
  stopAuto();
  const next = life.peek();
  if (!next || next.slot.choose) return;
  const list = open36(next.slot.title + ' · 可能结果');
  el36('p', '按当前条件计算，百分比四舍五入。查看不会消耗行动。', list);
  showOdds(list, next.options);
};
function sceneAction(next) {
  byId('odds').hidden = !next || !!next.slot.choose;

  const action = !next
    ? '查看人生卡'
    : ['craft', 'letterBrew'].includes(next.slot.id)
      ? '查看药鼎'
      : next.slot.choose
        ? '进入抉择'
        : '揭晓结果';
  const title = next?.slot.title || '此生终章';
  byId('sceneTitle').textContent =
    next && mode === 'ready'
      ? next.slot.choose
        ? '可选行动 · ' + next.options.length
        : '机缘 · ' + next.options.length + ' 种结果'
      : title;
  byId('sceneAction').textContent = action + '　›';
  face.setAttribute('aria-label', title + '，' + action);
  const hint = byId('sceneHint');
  hint.textContent =
    next?.slot.why ||
    (next?.slot.choose
      ? next.options
          .slice(0, 3)
          .map((x) => x.option.label)
          .join(' · ')
      : '');
  if (next && !next.slot.choose) {
    const total = next.options.reduce((n, x) => n + x.weight, 0);
    const risk = next.options.filter((x) => x.option.f.death).reduce((n, x) => n + x.weight, 0);
    if (risk)
      hint.textContent = '致命事件权重 ' + ((100 * risk) / total).toFixed(1) + '% · ' + hint.textContent;
  }
}
const UX = (() => {
  const $ = byId;
  let speed = 0,
    toastTimer = 0,
    logs = [],
    seen = new Set(),
    lastTheme = '';
  try {
    seen = new Set(JSON.parse(store.getItem('doupo3.collection') || '[]'));
  } catch (e) {}
  const save = () => {
    try {
      if (trial) return;
      store.setItem('doupo3.collection', JSON.stringify([...seen]));
    } catch (e) {}
  };
  function hideToast() {
    clearTimeout(toastTimer);
    $('toast').classList.remove('show');
  }
  function toast(kind, title, ms = 1600) {
    if (speed === 2) return;
    clearTimeout(toastTimer);
    $('toastType').textContent = kind;
    $('toastTitle').textContent = title;
    $('toast').classList.add('show');
    toastTimer = setTimeout(hideToast, ms);
  }
  function scene(s) {
    let name = s.upper ? '大千世界' : (s.route ? zone(s) : s.origin) || s.family || '斗气大陆';
    let theme =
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
    $('landscape').src = landscapes[theme];
    document.body.style.setProperty('--scene', `url("${landscapes[theme]}")`);
    $('sheet').setAttribute('data-theme', theme);
  }
  function snapshot(s) {
    return {
      rank: s.rank,
      upper: s.upper,
      upperRank: s.upperRank,
      emperor: s.emperor,
      realm: WheelLife.realm(s),
      fires: [...s.fires],
      blood: s.bloodAwake,
      form: s.form,
      grade: s.grade,
      pill: s.pill,
      loot: [...s.loot],
    };
  }
  function result(before, s, e, label) {
    let rn = WheelLife.realm(s);
    logs = life.lines;
    for (let x of [
      ...s.fires.map((x) => '异火 · ' + x),
      ...s.loot.map((x) => '宝物 · ' + x),
      ...s.skills.map((x) => '能力 · ' + x.name),
      ...(rn ? ['境界 · ' + rn] : []),
    ])
      seen.add(x);
    if (s.ended) seen.add('结局 · ' + s.ending);
    save();
    scene(s);
    let fire = s.fires.find((x) => !before.fires.includes(x));
    const majorRank =
      s.upper !== before.upper ||
      s.emperor !== before.emperor ||
      s.upperRank > before.upperRank ||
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
  function openModal(id) {
    $(id).hidden = false;
    $(id).querySelector('.modal-scroll').scrollTop = 0;
    $(id).querySelector('button').focus();
  }
  function closeModal(id) {
    if (!$(id).hidden) {
      $(id).hidden = true;
      face.focus();
    }
  }
  function panel(title, body) {
    stopAuto();
    $('panelBody').parentElement.scrollTop = 0;
    $('panelTitle').textContent = title;
    $('panelBody').textContent = body;
    openModal('panel');
  }
  $('speed').onclick = () => {
    speed = (speed + 1) % 3;
    $('speed').textContent = ['普通', '快速', '极速'][speed];
  };
  $('closePanel').onclick = () => closeModal('panel');
  $('panel').addEventListener('click', (e) => {
    if (e.target === $('panel')) closeModal('panel');
  });
  $('closeChoice').onclick = () => closeModal('choiceModal');
  $('choiceModal').addEventListener('click', (e) => {
    if (e.target === $('choiceModal')) closeModal('choiceModal');
  });
  $('profile').onclick = () => {
    let s = life.state,
      b = WheelLife.beast(s);
    const lines = [
      '【身份】' +
        (s.species || s.clan || s.route || '未定') +
        (b && s.sex ? '（' + s.sex + '）' : '') +
        (s.era ? ' · ' + s.era : ''),
      '【境界】' + (WheelLife.realm(s) || '未入流') + (s.age == null ? '' : ' · ' + s.age + '岁'),
      s.origin ? '【出身/栖息】' + s.origin : '',
      s.office ? '【身份地位】' + s.office + '（声望 ' + s.standing + '）' : '',
      s.body ? '【特殊体质】' + s.body : '',
      s.method ? '【主修功法】' + s.method : '',
      s.pill ? '【炼药术】' + numZh(s.pill) + '品炼药师' : '',
      s.soul ? '【灵魂境界】' + WheelLife.spirit(s) : '',
      s.upper
        ? '【大千履历】' +
          (s.house || '散修') +
          (s.avatar ? ' · ' + s.avatar : '') +
          ' · 诛魔点 ' +
          s.merit
        : '',
      '【核心属性】修炼 ' +
        WheelLife.rate(s) +
        '% ｜ 破境 ' +
        (s.pass >= 0 ? '+' : '') +
        s.pass +
        ' ｜ 战力 +' +
        s.power +
        ' ｜ 防御 ' +
        (s.armor >= 0 ? '+' : '') +
        s.armor +
        ' ｜ 感知 ' +
        s.sense +
        ' ｜ 免死 ×' +
        s.ward +
        (s.scars ? ' ｜ 暗伤 ×' + s.scars : ''),
      '【收服异火】' + (s.fires.join('、') || '无'),
      '【斗技与天赋】' + (s.skills.map((x) => x.name).join('、') || '无'),
      '【宝物与丹药】' + (s.loot.join('、') || '无'),
      s.yanFriend || s.friend || s.lover || s.protege
        ? '【羁绊与传承】' +
          [
            s.yanFriend ? '萧炎(挚友)' : '',
            s.friend ? '挚友:' + s.friend : '',
            s.lover ? '伴侣:' + s.lover : '',
            s.protege ? '传承:' + s.protege : '',
          ]
            .filter(Boolean)
            .join(' · ')
        : '',
      '【行动次数】' + life.count + ' 轮',
      s.ending ? '【最终归宿】' + s.ending : '',
    ].filter(Boolean);
    panel(s.ended ? '人生总览' : '人物档案', lines.join('\n'));
  };
  $('journal').onclick = () =>
    panel('人生纪事（共 ' + logs.length + ' 幕）', logs.join('\n\n') || '命运尚未展开');
  $('collection').onclick = () => {
    const groups = { 结局: [], 异火: [], 境界: [], 能力: [], 宝物: [] };
    for (const item of [...seen].sort()) {
      const [k, v] = item.split(' · ');
      if (groups[k]) groups[k].push(v);
    }
    const sections = Object.entries(groups).map(
      ([k, arr]) => `■ ${k}（已解锁 ${arr.length} 项）\n${arr.length ? arr.join('、') : '暂无'}`,
    );
    panel('万物图鉴 · 总计 ' + seen.size + ' 项', sections.join('\n\n'));
  };
  return {
    seen,
    save,
    panel,
    restore() {
      logs = life.lines;
    },
    snapshot,
    result,
    scene,
    openModal,
    closeModal,
    reset() {
      hideToast();
      closeModal('panel');
      closeModal('choiceModal');
      logs = [];
      lastTheme = '';
    },
    speed: () => [1, 3, 1000][speed],
    modalOpen: () => !$('choiceModal').hidden || !$('panel').hidden,
  };
})();

function openChoiceModal(combatTransition = null) {
  stopAuto();
  const list = byId('choiceList');
  byId('choiceTitle').textContent = entry.slot.title;
  byId('choiceWhy').textContent = entry.slot.why || '做出你的命运抉择：';
  list.innerHTML = '';
  if (entry.slot.id === 'camp' && life.state.pill && life.state.herbs) showVessel(list, life.state);
  const combat = entry.slot.scene?.type === 'combat';
  byId('choiceWhy').hidden = combat;
  const pending = entry;
  const choose = (idx) => {
    if (entry !== pending || life.peek() !== pending || byId('choiceModal').hidden) return;
    UX.closeModal('choiceModal');
    if (pending.slot.choose) life.choose(idx);
    resolveAction();
  };
  if (['craft', 'letterBrew'].includes(entry.slot.id) && !entry.slot.choose) {
    const s = life.state;
    showVessel(list, s);
    el36('small', '拖动药鼎或按左右键旋转', list).className = 'craft-tip';
    el36(
      'div',
      '丹术 ' + s.pill + '　灵魂 ' + s.soul + '　异火 ' + s.fires.length + '　余草 ' + s.herbs,
      list,
    ).className = 'craft-stats';
    showOdds(list, entry.options);
    const button = el36('button', '开鼎收丹', list);
    button.className = 'open-furnace';
    button.onclick = () => choose();
    UX.openModal('choiceModal');
    return;
  }
  if (combat) drawCombatScene(list, entry, life.state, combatTransition, choose);
  else
    entry.options.forEach(({ option }, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      let fx = '';
      fx = WheelLife.preview(life.state, option);
      const strong = document.createElement('strong');
      strong.textContent = option.label;
      const small = document.createElement('small');
      small.textContent =
        [...new Set([option.desc, fx].filter(Boolean).flatMap((text) => text.split(' · ')))].join(
          ' · ',
        ) || '点击选择';
      btn.appendChild(strong);
      btn.appendChild(small);
      const meta = /^(bazaar|letter|den|postBridge)/.test(entry.slot.id) ? [] : actionMeta(option);
      if (meta.length) {
        const detail = document.createElement('span');
        detail.className = 'choice-meta';
        detail.textContent = meta.join('　');
        btn.appendChild(detail);
      }
      if (entry.slot.id === 'bazaar')
        el36(
          'span',
          '交易后余 ' + (life.state.silver + (option.f.d?.silver || 0)) + ' 商金',
          btn,
        ).className = 'balance';
      btn.onclick = () => choose(idx);
      list.appendChild(btn);
    });
  if (entry.slot.id === 'explore' && revision(life) >= 40) drawMap(list, entry, life.state);
  if (entry.slot.scene?.type === 'desert') drawDesertScene(list, entry, life.state);
  UX.openModal('choiceModal');
  if (entry.slot.scene?.type === 'combat') list.querySelector('.combat-board').focus();
}

function resolveAction() {
  const previous = entry;
  const option = previous.options[previous.index].option;
  const combat = previous.slot.scene?.type === 'combat';
  const transition = combat
    ? { before: structuredClone(life.state.desert.battle), action: option.f.combatAction }
    : null;
  const before = UX.snapshot(life.state);
  life.commit();
  mode = life.state.ended ? 'finished' : 'settled';
  if (life.state.fallen && life.step.value?.id === 'soulChoice') previous.effect = '肉身陨落，残魂未散';
  showAnswer(option.label);
  paint(life.state, previous.effect, option.label);
  UX.result(before, life.state, previous, option.label);
  after36(before);
  const next = life.peek();
  sceneAction(next);
  if (!next) return;
  const chain =
    combat ||
    ['plan', 'camp', 'explore', 'roadEvent', 'letters', 'letterPharmacy'].includes(previous.slot.id);
  if (chain && (next.slot.choose || ['craft', 'letterBrew'].includes(next.slot.id))) {
    showDeck();
    showAnswer(option.label);
    openChoiceModal(transition);
  }
}
function play() {
  if (UX.modalOpen()) return;
  if (mode === 'finished') {
    summary();
    return;
  }
  if (mode === 'settled') showDeck();
  if (entry?.slot.choose || ['craft', 'letterBrew'].includes(entry?.slot.id)) {
    openChoiceModal();
    return;
  }
  resolveAction();
}
function fresh(mark = '') {
  stopAuto();
  UX.reset();
  WheelLife = current;
  life = new WheelLife.Life(undefined, mark, book.history[0]?.legacy || '', book.history[0]?.ancestry);
  mode = 'ready';
  showDeck();
  UX.scene(life.state);
}
face.addEventListener('click', () => {
  if (autoMode) stopAuto();
  else play();
});
face.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.code === 'Space') {
    ev.preventDefault();
    if (!ev.repeat) {
      if (autoMode) stopAuto();
      else play();
    }
  }
});
const W36 = WheelLife,
  key36 = CURRENT_SAVE_KEY,
  $ = byId;
const vault = new SaveVault(store);
let book = { lives: 0, points: 0, marks: [], history: [], badges: [], worlds: [] },
  autoMode = '',
  timer36,
  blocked = false;
let autoSettings = { ...autoDefaults };
const autoSettingsKey = 'doupo.auto.settings';
const label36 = {
  丹心: '感知＋2',
  余烬: '修炼＋7%',
  兽魂: '防御＋9',
  道心: '破境＋4',
  故人: '免死一次',
  商印: '商金＋30',
};
const paths36 = (s) =>
  [
    s.yanDead,
    s.sealedJade,
    s.clanSafe,
    s.ringOwner,
    s.cloudSafe,
    s.nalanWon,
    s.peace,
    s.coKill || s.sealResult,
    s.order === '魂帝统治',
    s.takenPill,
    s.snakePact,
    s.skills.some((x) => x.name === '龙凰血脉'),
  ].flatMap((v, i) => (v ? [W36.lines36[i]] : []));
const badges = [
  ['莫欺少年穷', '由斗之气修至斗圣', (s) => s.rank >= 11 && s.route === '人类'],
  ['云岚不灭', '赶在云棱下山之前', (s) => s.cloudSafe],
  ['萧家守护神', '救出萧战', (s) => s.fatherSaved],
  ['丹道巅峰', '晋升九品', (s) => s.pill >= 9],
  ['万火朝宗', '凝成帝炎', (s) => s.fires.includes('帝炎')],
  ['前世今生', '开启轮回秘境', (s) => s.remember],
  ['双帝并世', '与萧炎并肩决战', (s) => s.sealResult || s.coKill],
  ['万毒不侵', '凝成毒丹', (s) => s.skills.some((x) => x.name === '毒丹凝成')],
  ['龙凰至尊', '获得龙凰血脉', (s) => paths36(s).includes('龙凰降世')],
  ['化干戈为玉帛', '让两家撤去战帖', (s) => s.peace],
  ['三火归一', '领悟三火或更强火莲', (s) => s.lotus >= 3],
  ['桃李天下', '以薪火之志传道', (s) => (s.vocation === '薪火' && s.renown36 >= 3) || s.heir36],
  ['富甲天下', '同时持有一百商金', (s) => s.silver >= 100],
  ['一诺千金', '积累六十情分', (s) => Object.values(s.bonds).some((n) => n >= 60)],
  ['药老的好徒弟', '拜药尘为师并成为七品丹师', (s) => s.disciple && s.pill >= 7],
  ['一代兽王', '夺得王位', (s) => s.beastKing],
  ['帝路逆转', '萧炎陨落后成帝', (s) => s.yanDead && s.emperor],
  ['大千过客', '跨越位面', (s) => s.upper],
  ['百世轮回', '完整走过百世', () => book.lives >= 100],
  ['故人长在', '终局仍有传承', (s) => s.ended && s.successor],
  ['四图合璧', '拼合妖火残图', (s) => s.pieces >= 4],
  ['一世独行', '散修身份修成斗圣', (s) => s.rank === 11 && s.path === '散修' && !s.disciple],
  ['逆天改命', '凡人无帝血成帝', (s) => s.emperor && s.route === '人类' && !s.clan],
  ['云岚新主', '保住宗门后重整山门', (s) => s.cloudMaster],
  ['执掌分殿', '在暗殿完成三次功业', (s) => s.hall && s.vocation === '暗殿' && s.renown36 >= 3],
  ['旧日荣光', '得到中州势力邀请', (s) => s.guest36],
  ['五色莲台', '领悟五色火莲', (s) => s.lotus === 5],
  ['纳兰一剑', '助嫣然胜出', (s) => s.nalanWon],
  ['冰皇故交', '与海波东相识', (s) => s.bonds.海波东 >= 30],
  ['蛇族之盟', '护女王进化', (s) => s.snakePact],
];
function open36(title) {
  UX.panel(title, '');
  return $('panelBody');
}
function el36(tag, text, box = $('panelBody')) {
  const el = document.createElement(tag);
  el.textContent = text;
  box.append(el);
  return el;
}
function section36(title, text) {
  el36('h4', title);
  el36('section', text);
}
function goalProgress(title, value, max, detail) {
  const section = el36('section', '');
  section.className = 'goal-progress';
  const heading = el36('div', title, section);
  heading.className = 'goal-progress-head';
  const meter = document.createElement('meter');
  meter.min = 0;
  meter.max = Math.max(1, max);
  meter.value = Math.max(0, Math.min(max, value));
  meter.setAttribute('aria-label', title);
  section.append(meter);
  el36('small', `${Math.max(0, value)} / ${max} · ${detail}`, section);
}
const actionStatNames = {
  herbs: '灵草',
  elixirs: '灵丹',
  silver: '商金',
  ward: '免死',
  scars: '暗伤',
  armor: '防御',
  sense: '感知',
  pass: '破境',
  rate: '修炼',
  soul: '灵魂',
  pill: '丹术',
  power: '战力',
};
function actionMeta(option) {
  const f = option.f || {};
  const meta = [];
  if (Number.isFinite(f.days) && f.days > 0) meta.push(`耗时${f.days}日`);
  if (Number.isFinite(f.dt) && f.dt > 0) meta.push(`推进${f.dt}年`);
  for (const [key, value] of Object.entries(f.d || {})) {
    if (!Number.isFinite(value) || !value) continue;
    const name = actionStatNames[key] || key;
    meta.push(`${value < 0 ? '消耗' : '获得'}${name}${Math.abs(value)}`);
  }
  const riskText = [option.label, option.desc, f.death].filter(Boolean).join('');
  if (f.death || /身亡|死亡|致命|风险|反噬|炸鼎|失败|暗伤/.test(riskText)) meta.push('风险见后续判定');
  return meta;
}
function buttons36(items) {
  const row = el36('div', '');
  row.className = 'row36';
  for (const [label, action] of items) {
    const b = el36('button', label, row);
    b.onclick = action;
  }
}
function download36(name, content, type) {
  if (window.WheelFiles) {
    const reader = new FileReader();
    reader.onload = () =>
      window.WheelFiles.save(name.endsWith('.json') ? 'json' : 'txt', reader.result.split(',')[1]);
    reader.onerror = () => alert('导出失败');
    reader.readAsDataURL(new Blob([content], { type }));
    return;
  }
  const a = document.createElement('a');
  a.download = name;
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function dump36() {
  return encode(life, book, [...UX.seen]);
}
function persist() {
  if (trial) {
    $('saved').textContent = '试玩 · 第 ' + life.count + ' 轮';
    return;
  }
  if (blocked) return;
  try {
    const text = dump36();
    // Keep checkpoints without replaying and copying the whole history every turn.
    const previous = store.getItem(key36);
    if (previous && (life.count % 25 === 0 || life.state.ended) && previous !== text)
      vault.backup(previous, '轮次检查点');
    store.setItem(key36, text);
    $('saved').textContent = life.state.ended
      ? '此生已归档'
      : (revision(life) >= 40 ? '已存' : '旧局 ' + revision(life) / 10) + ' · 第 ' + life.count + ' 轮';
  } catch {
    $('saved').textContent = '未能保存 · 请导出';
  }
}
const parse36 = decode;
function install36(data) {
  stopAuto();
  UX.reset();
  WheelLife = data.rules;
  life = data.run;
  book = data.book;
  for (const value of data.seen) UX.seen.add(value);
  UX.save();
  UX.restore();
  UX.scene(life.state);
  if (life.state.ended) {
    mode = 'finished';
    entry = null;
    sceneAction(null);
    topic.textContent = '此生终章';
    showAnswer(life.state.ending);
    paint(life.state);
    face.setAttribute('aria-label', '查看人生卡');
    summary();
  } else showDeck();
  blocked = false;
  persist();
}
function stopAuto() {
  clearTimeout(timer36);
  autoMode = '';
  $('auto').textContent = '自动';
}
function autoNext() {
  if (!autoMode || UX.modalOpen() || mode === 'finished') return stopAuto();
  if (mode === 'settled') showDeck();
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
    play();
    return;
  }
  const danger = entry.options.some((x) => x.option.f.death),
    id = entry.slot.id;
  if (
    autoMode !== '到底' &&
    (danger ||
      /^(fireName|firePrep|refine|cure|awake|ascend|war|merge|resolve36|duel36|cloudRoll|memory)$/.test(
        id,
      ) ||
      (autoMode === '突破' && ['promote', 'greatUp'].includes(id)))
  ) {
    stopAuto();
    showAnswer('已暂停 · 点击继续');
    return;
  }
  play();
}
$('auto').onclick = () => {
  if (autoMode) {
    stopAuto();
    return;
  }
  if (mode === 'finished') return summary();
  open36('自动推进');
  section36('始终由你做决定', '遇到自主选择自动暂停。再次点击“暂停”可随时停止。极速模式适合长局。');
  for (const [label, k] of [
    ['到下一次突破', '突破'],
    ['到关键剧情或危机', '剧情'],
    ['到终局，仅停在自主选择', '到底'],
  ])
    buttons36([
      [
        label,
        () => {
          UX.closeModal('panel');
          autoMode = k;
          $('auto').textContent = '暂停';
          autoNext();
        },
      ],
    ]);
  section36(
    '自定义暂停条件',
    '自主选择始终暂停。取消下列选项允许自动执行对应随机轮，可能消耗资源或结束人生。',
  );
  try {
    const stored = store.getItem(autoSettingsKey);
    if (stored) autoSettings = validateAutoSettings(JSON.parse(stored));
  } catch {
    el36('p', '已保存的自动设置不可用，当前使用安全默认设置。');
    autoSettings = { ...autoDefaults };
  }
  for (const [key, label] of [
    ['breakthrough', '大境界突破前暂停'],
    ['story', '关键剧情前暂停'],
    ['fire', '异火机缘前暂停'],
    ['resources', '消耗商金、灵草、灵丹或免死前暂停'],
    ['danger', '可能身亡时暂停'],
  ]) {
    const line = el36('label', '');
    line.className = 'auto-setting';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = autoSettings[key];
    checkbox.onchange = () => {
      autoSettings = { ...autoSettings, [key]: checkbox.checked };
    };
    line.append(checkbox, document.createTextNode(label));
  }
  buttons36([
    [
      '按自定义条件开始',
      () => {
        try {
          store.setItem(autoSettingsKey, JSON.stringify(autoSettings));
        } catch {
          alert('自动设置未能保存，本次仍按所选条件运行。');
        }
        UX.closeModal('panel');
        autoMode = '自定';
        $('auto').textContent = '暂停';
        autoNext();
      },
    ],
  ]);
};
function report36(s) {
  const name = s.species || s.clan || s.route,
    world = paths36(s),
    friend = Object.entries(s.bonds)
      .filter(([n, v]) => v >= 25 && n !== s.path)
      .sort((a, b) => b[1] - a[1])[0]?.[0];
  const grade = s.upper
    ? '破界而行'
    : s.emperor
      ? '万古流芳'
      : s.rank >= 8
        ? '名震中州'
        : s.renown36 >= 3
          ? '初心不负'
          : s.rank >= 5
            ? '名动一方'
            : '浮生一梦';
  const regret =
    s.poisonQuest && !s.skills.some((x) => x.name === '毒丹凝成')
      ? '毒丹未成'
      : s.yanDead
        ? '乌坦故人已逝'
        : s.vocation && s.renown36 < 3
          ? '未竟' + s.vocation + '之志'
          : s.fires.length >= 2 && !s.lotus
            ? '异火未能相融'
            : '此心无憾';
  return {
    legacy: s.ending,
    ancestry: lineageOf(s),
    text: [
      grade + ' · ' + name + ' · ' + (s.age ?? '未知') + '岁',
      W36.realm(s) + '　' + (s.office || s.origin || '漂泊四方'),
      '志向　' + (s.vocation || '随缘') + '　丹术　' + (s.pill ? s.pill + '品' : '未入门'),
      '异火　' + (s.fires.join('、') || '无'),
      '故人　' + (friend || s.friend || '独行') + '　传承　' + (s.protege || '无'),
      '因果　' + (world.join('、') || '随世浮沉'),
      ...(s.oldSect
        ? [
            '旧门　' +
              (s.oldSect.verdict || '未决') +
              ' · 门势 ' +
              s.oldSect.power +
              ' · 信任 ' +
              s.oldSect.trust,
          ]
        : []),
      '回望　' + regret,
      '归宿　' + s.ending,
    ].join('\n'),
  };
}
function after36(before) {
  const s = life.state;
  if (s.ended) {
    book.lives++;
    book.points += Math.max(3, s.rank + 3 * s.renown36 + 2 * s.fires.length);
    book.history.unshift(report36(s));
    book.history.length = Math.min(8, book.history.length);
    for (const [n, ok] of Object.entries({
      丹心: s.pill >= 3,
      余烬: s.fires.length,
      兽魂: W36.beast(s),
      道心: s.rank >= 7,
      故人: s.friend || s.yanFriend || s.successor,
      商印: s.silver >= 40,
    }))
      if (ok && !book.marks.includes(n)) book.marks.push(n);
  }
  for (const [name, , test] of badges)
    if (!book.badges.includes(name) && test(s)) book.badges.push(name);
  for (const n of paths36(s)) if (!book.worlds.includes(n)) book.worlds.push(n);
  persist();
  if (s.ended) {
    stopAuto();
    summary();
    return;
  }
  const newFire = s.fires.length > before.fires.length;
  const awakening = (s.bloodAwake && !before.blood) || (s.form && !before.form);
  if (
    autoMode &&
    autoMode !== '到底' &&
    (autoMode === '自定'
      ? (autoSettings.fire && newFire) || (autoSettings.story && awakening)
      : newFire || awakening)
  )
    stopAuto();
  if (autoMode) timer36 = setTimeout(autoNext, Math.max(85, 660 / UX.speed()));
}
$('goals').onclick = () => {
  const s = life.state,
    v = W36.vocations[s.vocation];
  open36('机缘与志业');
  if(s.den)section36('白耳族谱',denReport(s));
  if (revision(life) >= 46) {
    section36(
      '万里驿书',
      letterReport(s).join('\n') || '安排人生时选择万里驿书。志业一卷，山河六卷，结满三卷可赴终约。',
    );
    buttons36([
      [
        '查阅六方丹谱',
        () => {
          open36('驿站丹谱');
          for (const line of medicineReport(s)) section36(...line.split('\n'));
        },
      ],
    ]);
  }
  if (revision(life) >= 43 && !s.ended) {
    el36('h4', '当前目标');
    if (s.desert && ['survey', 'decision', 'aftermath'].includes(s.desert.stage)) {
      const clues = Math.min(2, s.desert.clues || 0);
      if (s.desert.stage === 'aftermath')
        section36(
          '塔戈尔沙漠 · 调查结束',
          s.desert.branch === 'retreat'
            ? '已退出争夺，保留 ' + (s.desert.clues || 0) + ' 条线索，等待后续消息。'
            : '本次争夺已结束，等待后续消息。',
        );
      else
        goalProgress(
          '塔戈尔沙漠 · 查明火穴',
          clues,
          2,
          s.desert.stage === 'decision' ? '火穴已开启，等待立场抉择' : '调查线索后才能进入异火争夺',
        );
    }
    if (s.vocation && s.chapter36 < 4)
      goalProgress('终身志业 · 历练章节', s.chapter36, 4, `声望 ${s.renown36 || 0} / 3`);
    if (s.rank >= 0 && !s.emperor && !s.upper) {
      const required = Math.max(1, W36.need(s));
      goalProgress(
        '修为 · 下一境界',
        Math.min(required, s.exp),
        required,
        `当前 ${W36.realm(s) || '未入流'}`,
      );
    }
  }
  if (revision(life) >= 43)
    section36(
      '寿元与结束条件',
      `当前${s.age ?? '未知'}岁。${Number.isFinite(lifespan(s)) ? '本局自然寿限' + lifespan(s) + '岁' : '已超出凡俗寿限'}。寿限是游戏平衡参数。归隐、志业完成后退场由你选择；主动险地与其他危险剧情可能遇险身亡。破境进度提醒可以选择继续，不等于寿终。`,
    );
  if (revision(life) >= 41 && s.rank >= 0 && !s.ended)
    section36(
      '人生安排',
      dateLabel(s) +
        '\n' +
        (entry?.slot.id === 'plan'
          ? '本轮可安排事务。关闭面板并进入场景，选择修炼、游历、坊市、炼丹或寄信。'
          : s.roundsLived < (s.planUntil || 0)
            ? '连续修炼安排尚余 ' + (s.planUntil - s.roundsLived) + ' 次，重大抉择仍会暂停。'
            : '完成当前事件后，在下一次修炼前安排事务。') +
        '\n游戏纪年每年360日，每月30日。事务耗时独立累计，随后继续修炼；跨年优先处理剧情。',
    );
  if (s.vocation && revision(life) >= 37)
    section36(
      '山野休整',
      `灵草 ${s.herbs}　灵丹 ${s.elixirs}　山门 ${s.sect} 阶　弟子 ${s.pupil} 阶\n每五次常规修行有一次休整，可炼丹、经营山门或培养弟子。`,
    );
  if (s.vocation && s.chapter36 < 4 && revision(life) >= 40) {
    const a = assessment(s);
    section36(
      '下一章考核 · ' + a.chance + '%',
      a.basis +
        '　加成 ' +
        a.bonus +
        ' 个百分点。商队协助后成功率 ' +
        assessment(s, true).chance +
        '%。',
    );
  }
  section36(
    (s.vocation || (s.chapter36 === 4 ? '随缘' : '尚未立志')) + '　·　商金 ' + s.silver,
    v
      ? `志业 ${s.renown36} / 3　已历 ${s.chapter36} / 4 章\n${s.chapter36 < 4 ? '下一章　' + v[s.chapter36] : '终章已过'}\n${v[5]}。四章历练后立功三次可直接归隐。`
      : s.chapter36 === 4
        ? '已选择精简支线，按地域与年份触发机缘。'
        : '开启旅程，揭晓出身、时代和天赋。选好修炼去处后，可再选一项终身志向。',
  );
  if (s.rank >= 0 && !s.ended)
    section36(
      '修行',
      `${W36.realm(s)}　还需 ${Math.max(0, W36.need(s) - s.exp)} 修为\n${W36.redline(s) ? '破境限龄 ' + W36.redline(s) + ' 岁' : '循序修炼'}　${s.mark ? '前世印记 · ' + s.mark : ''}`,
    );
  if (s.body === '厄难毒体')
    section36(
      '毒丹之法',
      s.skills.some((x) => x.name === '毒丹凝成')
        ? '已凝丹，毒体可控'
        : W36.materials(s)
            .map(
              (v, i) =>
                (v ? '◆ ' : '◇ ') + ['三种异火或借火之约', '七阶天毒蝎龙兽魔核', '菩提化体涎'][i],
            )
            .join('\n') + '\n斗宗后定期寻访，商金可代购。',
    );
  section36(
    '焚诀与火莲',
    `收服 ${s.fires.length} 种　火莲 ${s.lotus} 重\n` +
      (s.mantra
        ? '收服不同异火提升焚诀，融合失败可重试。'
        : '火属性斗者可寻火。焚诀允许收服五种异火。') +
      '\n' +
      s.fires.map((n) => n + ' · ' + (W36.fireInfo[n] || '已炼化')).join('\n'),
  );
  section36(
    '机缘线索',
    [
      s.yunProof ? '云岚密信在手，萧家遇袭前可出示。' : '青山镇或三年之约前留意云韵的消息。',
      '妖火残片 ' +
        s.pieces +
        ' / 4 · ' +
        (s.pieces === 4 ? '可破除妖火幻境。' : '沙漠寻访海波东，或在行商竞宝中补全。'),
      '塔下另有幼生心炎，错过内院之战仍有机会。',
    ].join('\n'),
  );
  buttons36([
    ['前往天下', () => $('ties').click()],
    ['查看成就', collection36],
  ]);
};
$('ties').onclick = () => {
  const s = life.state;
  open36('天下与故人');
  if (s.oldSect) section36('旧门宗谱', houseReport(s.oldSect));
  if (s.route && revision(life) >= 38) {
    section36(
      '驻地 · ' + (s.upper ? '大千世界' : s.region || zone(s)),
      '加玛　沙漠　黑角域　兽域　中州\n选择志向后，异地大事可选择赶路或留在当地。',
    );
    atlas($('panelBody'), s.upper ? '大千世界' : zone(s));
    if (s.world) section36('故人行迹 · 年度推演', worldReport(s));
    if (s.discoveries?.length) section36('沿途奇遇', s.discoveries.join(' · '));
    if (s.visited) section36('山河足迹', s.visited.join(' · '));
    if (s.hero)
      section36(
        '异火行踪',
        Object.entries(s.hero.owners)
          .map(([n, v]) => n + '　' + v)
          .join('\n') || '还没有火种的消息',
      );
  }
  const [arc, plot, track, period] = WheelLife.titleAt(s);
  section36([track, arc].join(' · '), [period, plot, ...paths36(s)].filter(Boolean).join('\n'));
  section36('萧炎行迹 · 按剧情节点推演', WheelLife.yanStatus(s));
  const rows = Object.entries(s.bonds)
    .sort((a, b) => b[1] - a[1])
    .map(
      ([n, v]) => n + '　' + (v >= 60 ? '莫逆' : v >= 30 ? '相知' : v < 0 ? '交恶' : '相识') + '　' + v,
    );
  section36('情分 · 满 30 可获回援', rows.join('\n') || '尚未结交故人');
  section36(
    '此生因缘',
    [
      s.enmity ? '萧炎旧怨 ' + s.enmity + ' 层' : '',
      s.yanFriend ? '萧炎 · 挚友' : '',
      s.disciple ? '药尘 · 师父' : '',
      s.lover,
      s.protege,
      s.friend,
    ]
      .filter(Boolean)
      .join('　') || '缘分未至',
  );
};
const oldCollection = $('collection').onclick;
function collection36() {
  open36('万物图鉴');
  buttons36([
    ['原版藏品 · ' + UX.seen.size, oldCollection],
    ['异火谱', fireList],
    [
      '碧落鼎',
      () => {
        const box = open36('碧落鼎 · 三足丹炉');
        showVessel(box, life.state);
        section36(
          '拖动鼎身或按左右键旋转',
          `丹术 ${life.state.pill} 品　异火 ${life.state.fires.length} 种\n炼丹时在山野休整选择开炉。获得异火后炉光转为赤金。`,
        );
        buttons36([['返回图鉴', collection36]]);
      },
    ],
  ]);
  section36(
    '世界线　' + book.worlds.length + ' / ' + W36.lines36.length,
    W36.lines36.map((n) => (book.worlds.includes(n) ? '◆ ' : '◇ ') + n).join('　'),
  );
  section36(
    '成就　' + book.badges.length + ' / ' + badges.length,
    badges.map(([n, h]) => (book.badges.includes(n) ? '◆ ' + n : '◇ ？？ · ' + h)).join('\n'),
  );
}
function fireList() {
  open36('异火谱');
  const names = [...Object.keys(Library.fires), '帝炎'];
  section36(
    '收录 ' + names.filter((n) => UX.seen.has('异火 · ' + n)).length + ' / ' + names.length,
    names
      .map(
        (n) =>
          (UX.seen.has('异火 · ' + n) ? '◆ ' : '◇ ') +
          n +
          '　' +
          (W36.fireInfo[n] || (n === '帝炎' ? '焚诀成帝后尝试凝聚' : '异火机缘')),
      )
      .join('\n'),
  );
}
$('collection').onclick = collection36;
function renew36(mark = '') {
  if (
    !life.state.ended &&
    life.count &&
    !confirm('本世尚未结束。重开将覆盖当前进度，保留图鉴与历代记录。确定重开？')
  )
    return;
  if (!trial) {
    try {
      if (blocked) {
        const raw = store.getItem(key36);
        if (raw) store.setItem(RECOVERY_KEY, raw);
      } else if (life.count) vault.backup(dump36(), '重开前备份');
    } catch (error) {
      vaultError(error);
      return;
    }
  }
  blocked = false;
  fresh(mark);
  persist();
}
function cycle36() {
  open36('轮回录 · ' + book.lives + ' 世');
  section36(
    '轮回点 ' + book.points,
    '每世可携带一枚已解锁的印记，无需消耗。每满 30 点可永久唤醒一枚未得印记。新一世有机会进入独立的前世秘境。',
  );
  if (book.history[0]?.ancestry)
    section36(
      '上一世留下的传承',
      inscription(book.history[0].ancestry) + '\n立志后可回旧山门，游历古祠可寻遗物。',
    );
  if (life.state.ended) buttons36([['查看此生', summary]]);
  buttons36([['不带印记 · 重开', () => renew36()]]);
  for (const [n, desc] of Object.entries(label36)) {
    if (book.marks.includes(n)) buttons36([[n + ' · ' + desc + '　转生', () => renew36(n)]]);
    else if (book.points >= 30)
      buttons36([
        [
          '解锁 ' + n + ' · ' + desc + '　30 点',
          () => {
            if (book.points >= 30 && !book.marks.includes(n)) {
              book.marks.push(n);
              book.points -= 30;
              persist();
              cycle36();
            }
          },
        ],
      ]);
  }
  section36(
    '印记来源',
    '丹心 · 三品丹师　余烬 · 获得异火\n兽魂 · 魔兽出身　道心 · 七阶或斗宗\n故人 · 挚友或后继　商印 · 留存四十商金',
  );
  for (const [i, h] of book.history.entries()) section36('第 ' + (book.lives - i) + ' 世', h.text);
}
$('cycle').onclick = cycle36;
restart.onclick = () => renew36();
function exportText() {
  download36('人生纪事.txt', [life.lines.join('\n')], 'text/plain;charset=utf-8');
}
function summary() {
  const box = open36('此生终章');
  if(life.state.den)section36('白耳族谱',denReport(life.state));
  if (life.state.letters)
    section36('驿路余音', letterReport(life.state).join('\n') || '药匣随身，信尚未启。');
  if (revision(life) >= 43) {
    section36('本次结束依据', endingReason(life.state));
    const evaluation = evaluateEnding(life.state);
    section36(
      '这一生如何评判',
      `${evaluation.grade} · ${evaluation.score}/100\n${evaluation.reason}\n${evaluation.factors
        .filter((item) => item.points !== 0)
        .map((item) => `${item.points > 0 ? '+' : ''}${item.points} ${item.label} · ${item.detail}`)
        .join('\n')}`,
    );
  }
  const h = report36(life.state),
    c = document.createElement('canvas');
  c.width = 840;
  c.height = 1080;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 840, 1080);
  g.addColorStop(0, '#243647');
  g.addColorStop(1, '#0b1121');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 840, 1080);
  ctx.strokeStyle = '#be985d';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 784, 1024);
  ctx.strokeRect(37, 37, 766, 1006);
  const line = (text, y, size, color) => {
    ctx.font = '600 ' + size + 'px Microsoft YaHei, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, 420, y, 710);
  };
  line('斗 破 苍 穹   ·   万 世 轮 回', 118, 26, '#c1a576');
  line('第 ' + Math.max(1, book.lives) + ' 世', 203, 46, '#ffe2aa');
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(420, 193, 115 + 14 * i, 0, Math.PI * 2);
    ctx.strokeStyle = '#cfa66d29';
    ctx.stroke();
  }
  h.text
    .split('\n')
    .forEach((t, i) =>
      line(
        t,
        327 + i * (life.state.oldSect ? 76 : 86),
        i === 0 || i === 7 ? 37 : 30,
        i === 0 || i === 7 ? '#ffdda1' : '#d7e2e8',
      ),
    );
  line('万 世 轮 回    /    ' + ruleLabel(revision(life)), 1000, 20, '#c9a96e');
  const img = el36('img', '', box);
  img.src = c.toDataURL();
  img.alt = `第 ${Math.max(1, book.lives)} 世\n${h.text}`;
  if (h.ancestry) section36('留给下一世', inscription(h.ancestry));
  buttons36([
    [
      '保存图片',
      () => {
        const a = document.createElement('a');
        if (window.WheelFiles) return window.WheelFiles.save('png', img.src.split(',')[1]);
        a.href = img.src;
        a.download = '此生终章.png';
        document.body.append(a);
        a.click();
        a.remove();
      },
    ],
    ['导出纪事', exportText],
    ['再入轮回', cycle36],
  ]);
}
function files36() {
  if (trial) return sampleMenu();
  stopAuto();
  open36('存档与纪事');
  section36(
    '本机自动续玩',
    '兼容 3.6 至 4.0 存档导入，旧局沿用旧规则，重开切换到 4.1。每轮结算后保存。用相同浏览器从原路径打开可自动恢复。移动文件、清理缓存或更换设备前请导出存档。\n当前 ' +
      life.count +
      ' 轮 · ' +
      $('saved').textContent,
  );
  buttons36([
    [
      '导出存档',
      () => download36('万世轮回-' + ruleLabel(revision(life)) + '.json', dump36(), 'application/json'),
    ],
    ['导入存档', import36],
    ['导出纪事', exportText],
  ]);
  renderVault();
  if (store.getItem(RECOVERY_KEY))
    buttons36([
      [
        '导出保留的损坏原记录',
        () => download36('万世轮回-待修复原记录.json', store.getItem(RECOVERY_KEY), 'application/json'),
      ],
    ]);
  section36(
    '操作提示',
    '轻触场景或按空格继续。由你决定行动，随机结果按原有概率揭晓。自动模式会停在抉择处。\n“天下”看人物与世界变化，“机缘”看志业和材料。“轮回”可查最近八世。',
  );
  if (book.history[0]?.ancestry)
    section36(
      '上一世留下的传承',
      inscription(book.history[0].ancestry) + '\n立志后可回旧山门，游历古祠可寻遗物。',
    );
  if (life.state.ended) buttons36([['人生卡片', summary]]);
}
function saveSummary(data) {
  const s = data.run.state;
  return [
    '规则 ' + ruleLabel(revision(data.run)),
    '第 ' + data.run.count + ' 轮',
    s.age == null ? '尚未降生' : s.age + ' 岁',
    data.rules.realm(s),
    s.region || '',
    s.ended ? '此生已结束' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
function vaultError(error) {
  alert('操作未完成：' + error.message + '。当前进度保留，可先导出文件。');
}
function renderVault() {
  section36('六个人生档位', '档位保存本世、轮回记录和图鉴。载入前会备份当前正式进度。');
  let data;
  try {
    data = vault.read();
  } catch (error) {
    el36('p', error.message + '。仍可导出当前进度。');
    return;
  }
  data.manual.forEach((entry, index) => {
    const card = el36('section', '');
    card.className = 'save-slot';
    el36('h4', '档位 ' + (index + 1) + ' · ' + (entry?.name || '空档位'), card);
    if (entry) {
      try {
        el36('p', saveSummary(decode(entry.text)), card);
        el36('small', new Date(entry.at).toLocaleString(), card);
      } catch {
        el36('p', '此档位内容无法读取，仍可导出原文件。', card);
      }
    }
    const row = el36('div', '', card);
    row.className = 'row36';
    const button = (label, action) => {
      const node = el36('button', label, row);
      node.type = 'button';
      node.onclick = action;
    };
    button(entry ? '覆盖保存' : '保存到此档', () => {
      if (blocked) return alert('原自动存档尚未恢复，请先导出或恢复备份');
      if (entry && !confirm('覆盖档位 ' + (index + 1) + '？')) return;
      const name = prompt('为这段人生命名', entry?.name || '第 ' + life.count + ' 轮');
      if (name === null) return;
      try {
        vault.saveSlot(index, dump36(), name);
        files36();
      } catch (error) {
        vaultError(error);
      }
    });
    if (!entry) return;
    button('预览载入', () => previewLoad(entry.text, entry.name));
    button('导出此档', () =>
      download36('万世轮回-档位' + (index + 1) + '.json', entry.text, 'application/json'),
    );
    button('删除', () => {
      if (!confirm('删除档位 ' + (index + 1) + '？当前人生不会改变。')) return;
      try {
        vault.removeSlot(index);
        files36();
      } catch (error) {
        vaultError(error);
      }
    });
  });
  section36(
    '最近三次备份',
    '每25轮及终局保留检查点，手动载入前也会备份。备份存放在当前浏览器中，重要进度仍建议导出。',
  );
  if (!data.backups.length) el36('p', '尚无备份。');
  data.backups.forEach((entry) => {
    section36(entry.name, new Date(entry.at).toLocaleString());
    buttons36([
      ['预览恢复', () => previewLoad(entry.text, entry.name)],
      ['导出备份', () => download36('万世轮回-备份.json', entry.text, 'application/json')],
    ]);
  });
}
function previewLoad(text, name = '导入文件') {
  stopAuto();
  try {
    const parsed = decode(text);
    open36('载入预览 · ' + name);
    section36('即将载入', saveSummary(parsed));
    section36('轮回记录', '已历 ' + parsed.book.lives + ' 世 · 藏品 ' + parsed.seen.length + ' 项');
    section36('替换范围', '确认后替换当前人生和轮回记录，已有藏品合并。当前正式进度先存入备份。');
    buttons36([
      [
        '确认载入并备份',
        () => {
          try {
            const restored = vault.replaceCurrent(text, blocked ? store.getItem(key36) : dump36());
            install36(restored);
          } catch (error) {
            vaultError(error);
          }
        },
      ],
      ['取消返回', files36],
    ]);
  } catch (error) {
    vaultError(error);
  }
}
function import36() {
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = '.json';
  file.onchange = async () => {
    const f = file.files[0];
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
$('files').onclick = files36;
const samples = {
  summons: '雪夜叩门',
  assembly: '山门大会',
  vote: '门人表决',
  homecoming: '一纸家书',
  explore: '山河游历',
  craft: '开炉炼丹',
  council: '天府急令',
  plan: '安排人生',
  den: '白耳归山',
  letters: '万里驿书',
  letterBrew: '驿站试丹',
  desertDecision: '沙海抉择',
  desertSurvey: '沙海行旅',
  desertCombat: '峡口守卫',
  expeditionChoice: '险地探宝',
};
function sampleMenu() {
  stopAuto();
  open36('浮生一梦 · 试玩');
  if (trial)
    buttons36([
      [
        '返回原进度',
        () => {
          const saved = trial;
          UX.seen.clear();
          install36(decode(saved.text));
          blocked = saved.blocked;
          trial = null;
          $('sample').textContent = '试玩';
          $('saved').textContent = saved.label;
        },
      ],
    ]);
  section36(
    '山河寻踪',
    '旧门只剩十七户人家。留下修补散卷，还是拿走过冬的商金？从雪夜开始，或直接跳到门人表决。',
  );
  const list = el36('div', '');
  list.className = 'samples';
  for (const [id, label] of Object.entries(samples)) {
    const btn = el36('button', label, list);
    btn.onclick = () => {
      const sample = decode(SAMPLE_DATA[id]);
      trial ??= { text: dump36(), blocked, label: $('saved').textContent };
      UX.seen.clear();
      $('sample').textContent = '退出试玩';
      install36(sample);
      if (entry.slot.choose || ['craft', 'letterBrew'].includes(entry.slot.id)) openChoiceModal();
    };
  }
  section36(
    '独立试玩',
    '每个入口都从固定回合开始。试玩期间不会写入正式进度和图鉴。点击顶部退出试玩，再选返回原进度。',
  );
}
$('sample').onclick = sampleMenu;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    stopAuto();
    UX.closeModal('panel');
    UX.closeModal('choiceModal');
    face.focus();
  }
});
for (const id of ['panel', 'choiceModal']) {
  const node = $(id);
  node
    .querySelector('[role=dialog]')
    .setAttribute('aria-labelledby', id === 'panel' ? 'panelTitle' : 'choiceTitle');
  node.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const buttons = node.querySelectorAll(
        'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)',
      ),
      first = buttons[0],
      last = buttons[buttons.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
}
try {
  const raw = store.getItem(key36) || store.getItem(PREVIOUS_SAVE_KEY);
  if (raw) install36(parse36(raw));
  else fresh();
} catch {
  blocked = true;
  fresh();
  $('saved').textContent = '本机存档不可用';
  open36('未能读取本机记录');
  section36(
    '已保留原记录',
    '可从存档面板导入备份，或点击重开启用新的自动存档。浏览器禁用存储时请手动导出。',
  );
}

function redraw() {
  if (!life) return;
  if (mode !== 'ready' && entry)
    paint(life.state, entry.effect, entry.options[entry.index].option.label);
  else paint(life.state);
}
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(redraw).observe(face);
else window.addEventListener('resize', redraw);
