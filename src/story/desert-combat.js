import { qChoice, o } from '../engine/options.ts';
import { startSkirmish, combatActions, skirmishStep } from '../engine/skirmish.ts';
export function* desertCombat(s, parent) {
  let anchor = parent;
  s.desert = { ...s.desert, battle: startSkirmish(s) };
  while (!s.desert.battle.outcome) {
    const b = s.desert.battle;
    const options = combatActions(b).map((a) => {
      const next = skirmishStep(b, a.id);
      return o(
        a.label,
        { combatAction: a.id, set: { desert: { ...s.desert, battle: next } } },
        1,
        a.description,
      );
    });
    const card = qChoice(
      'desertCombat',
      '赤砂峡谷 · 守住退路',
      options,
      anchor,
      `气血${b.hero.hp}/${b.hero.max}，斗气${b.hero.energy}/3。冲击冷却${b.hero.skill}拍，闪避冷却${b.hero.dodge}拍。\n` +
        b.log.join('。') +
        '\n每次行动推进一拍，敌人随后行动。没有操作时暂停。可从西侧撤离。',
    );
    card.scene = { type: 'combat' };
    const choice = yield card;
    anchor = choice.round;
  }
  const result = s.desert.battle.outcome;
  const extra =
    result === 'won'
      ? { xp: 20, d: { herbs: 2 } }
      : result === 'lost'
        ? { d: { scars: 1, armor: -2 } }
        : {};
  const next = {
    ...s.desert,
    guard: result,
    ...(result === 'won' ? { clues: s.desert.clues + 1 } : {}),
    battle: { ...s.desert.battle, settled: true },
  };
  yield qChoice(
    'desertCombatResult',
    result === 'won'
      ? '峡口清静 · 守卫已退'
      : result === 'lost'
        ? '负伤撤回 · 仍有退路'
        : '避开守卫 · 保全行程',
    [
      o(
        '清点行囊，继续调查',
        { ...extra, set: { desert: next } },
        1,
        result === 'won'
          ? '修为＋20，灵草＋2，线索＋1，只结算一次'
          : result === 'lost'
            ? '暗伤＋1，防御－2。本次遭遇不致死，可用祭坛药物疗伤'
            : '没有守卫奖励，保留已经取得的线索',
      ),
      o(
        '结束调查，护送同伴撤离',
        {
          ...extra,
          set: {
            desert: {
              ...next,
              stage: 'aftermath',
              branch: 'retreat',
              owner: '萧炎',
              success: result === 'won',
            },
          },
        },
        1,
        '先按战斗结果结算，再放弃本源争夺',
      ),
    ],
    anchor,
    '这是可操作的同人遭遇战。其他危险剧情与险地探宝仍保留原有致命风险。',
  );
}
