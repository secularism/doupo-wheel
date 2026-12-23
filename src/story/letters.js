import { soulLimit, pillLimit } from './treasure.js';
import { trades, roads, formulas } from '../data/letters.js';
import { o, buff, q, qChoice, skill, die } from '../engine/options.js';
import { B, statsText, learnt } from '../engine/stats.js';
const stories = { ...trades, ...roads };
const record = (s, patch) => ({ set: { letters: { ...s.letters, ...patch } } });
const keys = Object.keys(roads);
const done = (s) => Object.keys(s.letters?.ends || {});
const chapters = (s) =>
  [...(trades[s.vocation] ? [s.vocation] : []), ...keys].filter((k) => !done(s).includes(k));
const stock = (s, key, n) => ({ ...s.letters?.stock, [key]: (s.letters?.stock?.[key] || 0) + n });
function capped(s, d) {
  if (
    (d.soul && s.soul >= soulLimit(s)) ||
    (d.pill && (B(s) || !s.pill || s.pill >= Math.min(7, pillLimit(s))))
  )
    return { sense: 2 };
  return d;
}
export function letterReport(s) {
  const a = s.letters || {},
    rows = [];
  if (a.waiting)
    rows.push(
      '待回信 · ' + stories[a.waiting.key][0] + (s.ended ? '，此生未等到回音' : '，下次修炼后送达'),
    );
  for (const [k, v] of Object.entries(a.ends || {}))
    rows.push(k + ' · ' + stories[k][0] + ' · ' + v.art + '\n' + v.text);
  if (a.post) rows.push('断桥寻人 · ' + a.post);
  if (a.final) rows.push('驿路终章 · ' + a.final);
  return rows;
}
export function medicineReport(s) {
  return keys.map((k) => {
    const [name, cost, level, d, material, action] = formulas[k];
    return (
      name +
      ' ×' +
      (s.letters?.stock?.[k] || 0) +
      ' · ' +
      material +
      '与灵草×' +
      cost +
      ' · 丹术' +
      level +
      '品或委托代炼' +
      (8 + level * 4) +
      '商金\n服用：' +
      statsText(capped(s, d)) +
      '。' +
      (s.letters?.ends?.[k] ? '此地故事已结。' : k + '：' + action + '。')
    );
  });
}
function formulaOptions(s) {
  const list = [];
  for (const key of keys) {
    const [name, cost, level, d, material, action] = formulas[key];
    const a = s.letters || {};
    const use = capped(s, d);
    if (a.stock?.[key]) {
      list.push(
        buff(
          '服用' + name,
          use,
          1,
          record(s, { stock: stock(s, key, -1) }),
          a.ends?.[key] ? '丹药入体，药力自行散开' : '将消耗唯一一枚，失去本卷的用丹机会',
        ),
      );
      continue;
    }
    if (a.brewed?.includes(key)) continue;
    const fee = 8 + level * 4,
      can = s.pill >= level && !B(s);
    const chance = Math.min(
      98,
      72 + 6 * (s.pill - level) + s.soul * 4 + s.fires.length * 5 + (s.vocation === '丹道' ? 8 : 0),
    );
    const tip =
      key +
      ' · ' +
      material +
      '由驿站备好。' +
      (a.ends?.[key] ? '可自服' : action) +
      '。自服' +
      statsText(use);
    if (s.herbs >= cost && can)
      list.push(
        buff(
          '自炼' + name,
          { herbs: -cost },
          1,
          { recipe: key, chance },
          '成丹率' + chance + '%，失手损失药材，可再试。' + tip,
        ),
      );
    if (s.herbs >= cost && s.silver >= fee)
      list.push(
        buff(
          '委托炼制' + name,
          { herbs: -cost, silver: -fee },
          1,
          { ...record(s, { stock: stock(s, key, 1), brewed: [...(a.brewed || []), key] }) },
          '驿站包成丹。' + tip,
        ),
      );
  }
  return list;
}
export function letterAction(s) {
  if (s.letters?.waiting) return false;
  const n = done(s).length;
  return o(
    '万里驿书 · ' + (n >= 3 && !s.letters?.final ? '旧信重逢' : n + ' 卷已结'),
    { next: 'letters', days: 6 },
    1,
    '借驿印远赴旧事，驻地不变。另可按方炼丹、托人代炼或服丹',
  );
}
export function* letters(s, parent) {
  const a = s.letters || {},
    finished = done(s);
  const list = chapters(s).map((key) =>
    o(
      key + ' · ' + stories[key][0],
      { chapter: key },
      1,
      formulas[key]
        ? a.stock?.[key]
          ? '已备' + formulas[key][0] + '，可另寻出路'
          : a.brewed?.includes(key)
            ? '本世已服用' + formulas[key][0] + '，仍有两种选择'
            : '携' + formulas[key][0] + '可多一种选择'
        : '你的志业专属来信',
    ),
  );
  if (finished.length >= 3 && !a.final)
    list.unshift(
      o(
        '签收第七封空信',
        { finale: true },
        1,
        '三卷可赴约，寻回驿卒、六地齐聚或三次以丹济人另有出路。终章只能选一次，不会结束人生',
      ),
    );
  if (finished.length >= 2 && !a.post && !a.final)
    list.unshift(
      o('循墨迹寻找老驿卒', { post: true }, 1, '驿桥已断，可求援或冒险。寻回驿卒将改变终章。'),
    );
  const pick = yield qChoice(
    'letters',
    '万里驿书 · 见字如面',
    [
      ...list,
      o(
        '翻开驿站丹谱',
        { pharmacy: true },
        1,
        '每方本世仅可成丹一次，药引由驿站提供。丹术或灵魂未达进阶条件时改增感知',
      ),
      o('放回信匣，继续修炼', {}, 1, '保留未读信件'),
    ],
    parent,
    (finished.length === 0
      ? '老驿卒把铜印放进你手心，指节上绕着半截红绳。“替我跑一趟吧。盖下这枚印，你就能回到寄信的那一刻。”'
      : finished.length === 1
        ? '老驿卒把干粮塞进你的信囊。他吹了两短一长的哨音，说过断桥时，听到这声就知道是自己人。'
        : a.post || a.final || '驿站的门虚掩着，桌上只剩一段沾了泥的红绳。') +
      ' 每次接一封，下一轮修炼后收回信。',
  );
  if (pick.f.post) {
    yield* rescue(s, pick.round);
    return;
  }
  if (pick.f.pharmacy) {
    const options = formulaOptions(s);
    const item = yield qChoice(
      'letterPharmacy',
      '驿站丹谱 · 一方一炉',
      [
        ...options,
        o('帮药师晒药', { d: { herbs: 1 } }, 1, '换一份灵草，下次再来'),
        o('替驿站誊写药方', { d: { silver: 6 } }, 1, '领取六商金工钱'),
      ],
      pick.round,
      '灵草' +
        s.herbs +
        ' · 商金' +
        s.silver +
        ' · 丹术' +
        s.pill +
        '品。只列出可支付的委托、可自炼或持有的丹药。完整丹谱见机缘。',
    );
    const k = item.f.recipe;
    if (!k) return;
    yield q(
      'letterBrew',
      formulas[k][0] + ' · 封炉',
      [
        o(
          '丹成入匣',
          record(s, { stock: stock(s, k, 1), brewed: [...(a.brewed || []), k] }),
          item.f.chance,
          '留给驿书或回丹谱服用',
        ),
        o('药性相冲，炉中只余残灰', {}, 100 - item.f.chance, '药材已耗尽，本方仍可再炼'),
      ],
      item.round,
      '成丹率' + item.f.chance + '%，药材已经投入',
    );
    return;
  }
  if (pick.f.finale) {
    yield* finale(s, pick.round);
    return;
  }
  const key = pick.f.chapter;
  if (!key) return;
  const [title, body, left, right] = stories[key];
  const answer = (route, label, d, tip, extra = {}) =>
    buff(label, d, 1, record(s, { waiting: { key, route }, ...extra }), tip);
  yield qChoice(
    'letterChoice',
    title,
    [
      answer(
        0,
        left[0],
        { herbs: 1 },
        '回信可悟' + left[2] + '（当前可得' + statsText(capped(s, left[3])) + '）',
      ),
      answer(
        1,
        right[0],
        { silver: 6 },
        '回信可悟' + right[2] + '（当前可得' + statsText(capped(s, right[3])) + '）',
      ),
      a.stock?.[key] &&
        answer(2, formulas[key][5], {}, '用去' + formulas[key][0] + '，两门心得任选其一', {
          stock: stock(s, key, -1),
        }),
    ],
    pick.round,
    body,
  );
}
export function* deliver(s, parent) {
  const a = s.letters;
  if (!a?.waiting) return;
  const { key, route } = a.waiting;
  const [title, , left, right] = stories[key];
  const text = route === 2 ? formulas[key][6] : [left, right][route][4];
  const finish = (art) => record(s, { waiting: null, ends: { ...a.ends, [key]: { art, route, text } } });
  const learn = ([, , art, d]) =>
    skill(
      art,
      capped(s, d),
      1,
      finish(art),
      capped(s, d) !== d ? '未达进阶条件或已至上限，转为感知心得' : '参悟此法，收入人物能力',
    );
  yield qChoice(
    'letterReplySeal',
    key + ' · ' + title + ' · 回信',
    [
      ...(route === 2 ? [learn(left), learn(right)] : [learn([left, right][route])]),
      buff('把原卷交给驿站传抄', { silver: 14 }, 1, finish('传抄留世'), '放弃本人修习，换取润笔费'),
    ],
    parent,
    (route === 2 ? '药匣随信归来，里面有两份谢礼。' : [left, right][route][1]) + ' ' + text,
  );
}
function* finale(s, parent) {
  const a = s.letters,
    all = done(s),
    saved = all.filter((k) => a.ends[k].route === 2).length;
  const ending = (name, d, final) => skill(name, d, 1, record(s, { final }), final);
  yield qChoice(
    'letterFinal',
    '第七封空信 · 谁来送最后一程',
    [
      a.rescued &&
        ending(
          '归鸿双行步',
          { rate: 5, pass: 5 },
          '老驿卒拄着拐杖推开门。你们约好一人去程，一人回程，从此无人独走夜路。',
        ),
      ending('雁回千里诀', { rate: 8 }, '你将铜印交给下一位送信人。多年后，陌生的笔迹又写下你的地址。'),
      ending(
        '断简归藏印',
        { armor: 12 },
        '你封存驿印，把来信一本本誊好。来借书的人里，有几张信中提过的面孔。',
      ),
      saved >= 3 &&
        ending('万家灯火阵', { ward: 1 }, '三只空药匣盛满灯油，夜里赶路的人从此能看见下一座驿站。'),
      keys.every((k) => all.includes(k)) &&
        ending(
          '六合渡虚经',
          { power: 2, pass: 5 },
          '六地的信纸在桌上拼成一张路图。最后一道折痕指向你自己家门。',
        ),
    ],
    parent,
    (a.post || '老驿卒没有回来。') +
      '空信背面只写着你的名字。已结' +
      all.length +
      '卷，以丹济人' +
      saved +
      '次。' +
      all.map((k) => a.ends[k].text).join(''),
  );
}

function* rescue(s, parent) {
  const danger = s.difficulty === '闲游' ? 4 : s.difficulty === '逆境' ? 22 : 12;
  const odds = 100 - danger - 25;
  const help = ['一苇截江身', '借翎御风法', '踏苔回风步', '折界寸行诀', '无灯潜行步', '踏露追风诀'].find(
    (n) => learnt(s, n),
  );
  const found = (post) => record(s, { post, rescued: true });
  const decision = yield qChoice(
    'postBridge',
    '断桥下的第三声哨响',
    [
      o(
        '放下信囊，沿残索下崖',
        { next: 'risk' },
        1,
        '救人并取回遗失的原卷' +
          odds +
          '%，受伤25%，致命险情' +
          danger +
          '%。免死剩余' +
          s.ward +
          '次。',
      ),
      help &&
        buff(
          '施展' + help + '，踏过断桥',
          { herbs: 2 },
          1,
          found('你飞身落在桥桩上，背回了驿卒和他护了一夜的药囊。'),
          '凭身法直接救人，不必涉险',
        ),
      s.silver >= 24 &&
        buff(
          '雇山民在下游张网',
          { silver: -24 },
          1,
          found('山民用三张渔网接住了驿卒。他醒来第一句话是问有没有误了送信。'),
          '花费24商金，确保救回驿卒',
        ),
      o(
        '守住上游的孩子们，点烽火求援',
        record(s, { post: '救援队到得太迟，桥下只剩一只破哨。孩子们把哨子系在新桥上。' }),
        1,
        '没有生命危险，驿卒从此失踪',
      ),
    ],
    parent,
    '断桥下传来两短一长的哨音。孩子们说，最后一趟送信的老人还在下面。会轻身功法的人能越过这道裂谷。',
  );
  if (!decision.f.next) return;
  const fatal = die(s, '山洪卷走索桥', danger);
  yield q(
    'postFall',
    '山洪撞上断桥',
    [
      skill(
        '悬丝渡厄经',
        { power: 1, pass: 6 },
        odds,
        found('老驿卒把你拽上岸，笑着说这一趟总算两清。'),
        '救回驿卒，从遗失的原卷中悟得悬丝渡厄经',
      ),
      buff(
        '绳断坠水，孤身获救',
        { scars: 1 },
        25,
        record(s, { post: '救援队只找到了你。半截红绳被系在了驿站门口。' }),
        '旧伤留身，驿卒下落不明',
      ),
      { ...fatal, f: { ...fatal.f, ...record(s, { post: '山洪抹平了山道，驿卒的哨声从此消失。' }) } },
    ],
    decision.round,
    '崖壁在脚下碎裂，只有一次机会。',
  );
}
