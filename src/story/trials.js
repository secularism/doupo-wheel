import { finish, parting } from './milestones.js';
import { buff, o, die, q } from './../engine/options.ts';
import { B, flag, S } from './../engine/stats.ts';
function* ordeal(s, parent) {
  const high = s.rank >= (B(s) ? 6 : 7);
  if (s.fails < 2 && !high) return;
  const k = s.rank,
    opts = [
      s.owned &&
        buff(
          '舍弃' + s.owned + '换灵药',
          { pass: 4, ward: 1 },
          3,
          { set: { owned: '' } },
          '失去原有供奉，可重新争夺',
        ),
      s.pathRank >= 2 &&
        s.standing >= 4 &&
        buff('动用门下供奉', { pass: 5 }, 3, { renown: -4 }, '消耗四点声望'),
      buff('重塑经脉', { pass: 4 }, 5),
      buff('根基受损', { scars: 1, rate: -7 }, 4),
      !flag(s, '破境丹') && o('求得破境丹', { add: '破境丹' }, 3, '下次冲关加15点，失败保留八成修为'),
      s.scars > 0 && buff('灵药疗伤', { scars: -1 }, 3),
      s.successor && buff(s.protege + '护法', { ward: 1 }, 4),
      s.friend && buff(s.friend + '护法', { ward: 1 }, 3),
      s.lover && buff('道侣渡气', { rate: 18 }, 3),
      o('另择出路', { next: 'legacy' }, s.fails >= 4 ? 10 : high ? 5 : 3, '转归宿盘'),
      k >= 3 && die(s, '心魔反噬', s.fails >= 4 ? 4 : high ? 2 : 1),
      high &&
        finish(
          B(s)
            ? {
                太虚古龙: '开辟虚空龙岛',
                天妖凰: '执掌妖凰祖地',
                九幽地冥蟒: '潜修九幽黄泉',
                七彩吞天蟒: '重开吞天蟒祖地',
              }[s.species] || '独占一域，开辟洞府'
            : s.pill >= 5
              ? '封鼎收徒，传承丹术'
              : s.clan && !S.broken(s)
                ? S.oldClan(s) && k < 9
                  ? '分脉授徒'
                  : '退居族老，传承族学'
                : s.lover
                  ? '与道侣共建洞府'
                  : s.fires.length
                    ? '以异火开辟炼火宗'
                    : '经脉受损，开宗授徒',
          s.fails >= 2 ? 4 : 2,
        ),
    ];
  const d = yield q(
    'setback',
    '破境反噬',
    opts,
    parent,
    high ? '高阶冲关失败，可能根基受损或退出修炼' : '同阶连续冲关失败，暗伤降低成功率，护法可救命',
  );
  if (d.f.next) yield* parting(s, d.round, '破境受挫，可开宗或闭关再战');
}

export { ordeal };
