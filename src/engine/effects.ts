import type { GameState, OptionItem, StatKey } from './types.ts';
import { ageHouse } from '../story/school.js';
import { advanceCalendar, dateLabel } from './calendar.ts';
import { worldStep } from './world.ts';
import { heroStep } from './progress.ts';
import { bonded } from './../story/lineage.js';
import { prop, updateOffice, trialChance } from './odds.ts';
import { clamp, J, need, learnt, statsText, B, realm, H, large, plus, capRank } from './stats.ts';
function apply(s: GameState, o: OptionItem): GameState {
  const f = o.f;
  const a = { ...s, flags: [...s.flags], skills: [...s.skills], fires: [...s.fires] };
  const calendar = advanceCalendar(s, f);
  if (f.dt || f.days) a.day = calendar.day;
  const elapsedYears = calendar.years;
  if (elapsedYears) {
    a.year! += elapsedYears;
    a.age! += elapsedYears;
    a.roundsLived++;
    const until: Record<string, number> = {
      药老认可: 1,
      萧炎旧识: 2,
      云岚宗通缉: 8,
      萧家恩人: 9,
      萧家仇敌: 8,
      磐门援手: 8,
      救援药老: 14,
      天府援军: 18,
      菩提心印: 19,
      药族引荐: 20,
      古帝玉线索: 21,
      炎盟庇护: 22,
    };
    a.flags = a.flags.filter((x) => !(x in until) || a.year! <= until[x]);
  }
  if (f.jump) {
    if (f.jump <= s.year!) throw Error('逆行');
    const elapsed = f.jump - s.year!;
    a.age! += f.stasis ? Math.min(1, elapsed) : elapsed;
    if (f.stasis) a.sealedYears = (s.sealedYears || 0) + Math.max(0, elapsed - 1);
    a.year = f.jump;
    a.day = 0;
  }
  if (f.set) Object.assign(a, f.set);
  if (elapsedYears && s.sect && a.roundsLived % 5 === 2) a.silver += 5 * s.sect;
  const ties = { ...f.ties };
  if (f.encounter) ties[f.encounter.name] = f.encounter.repeat ? 20 : 12;
  if (a.friend && a.friend !== s.friend) ties[a.friend] = 45;
  if (a.yanFriend && !s.yanFriend) ties.萧炎 = 45;
  if (a.disciple && !s.disciple) ties.药尘 = 60;
  if (f.feud) ties.萧炎 = -30 * f.feud;
  if (f.renown && s.path) ties[s.path] = Math.sign(f.renown) * 5;
  if (f.add === '萧家恩人') ties.萧炎 = 25;
  if (f.set?.fatherSaved && !s.fatherSaved) ties.萧炎 = 35;
  if (Object.keys(ties).length) {
    a.bonds = { ...s.bonds };
    for (const [name, v] of Object.entries(ties))
      a.bonds[name] = clamp((s.bonds[name] || 0) + v, -100, 100);
  }
  if (f.loot === '残破古图' || (f.set?.map36 && !s.map36)) a.pieces = Math.min(4, s.pieces + 1);
  if (f.fire === '青莲地心火' && s.year! <= 2) a.yanDelta -= 3;
  if (f.fire === '陨落心炎' && s.year === 10) a.youngOwned = true;
  if (f.fire === '净莲妖火') a.scars = 0;
  if (f.fire === '生灵之焱') a.extraYears = (s.extraYears || 0) + 8;
  if (elapsedYears && s.fires.includes('陨落心炎')) a.exp += prop(s, 4);
  if (elapsedYears && s.fires.includes('虚无吞炎')) a.exp += prop(s, 6);
  if (f.renown) a.standing = Math.max(0, s.standing + f.renown);
  if (f.newPath) {
    a.path = f.newPath;
    a.office = J.paths[a.path as keyof typeof J.paths].start;
    a.pathRank = 0;
    a.standing = 0;
    a.owned = '';
    a.past = [...s.past, a.path];
  }
  if (f.encounter) {
    a.contacts = [...s.contacts, f.encounter];
    if (f.encounter.repeat) a.returned = f.encounter.name;
  }
  if (f.excursion) {
    a.lastTrip = s.year;
    a.travels++;
    a.trip = s.year;
  }
  if (f.loot) a.loot = [...s.loot, f.loot];
  if (f.merit) {
    a.merit += f.merit;
    if (a.merit < 0) throw Error('诛魔点透支');
  }
  if (f.feud) {
    a.enmity = Math.max(0, s.enmity + f.feud);
    if (a.enmity || a.yanDead) {
      a.yanFriend = false;
      a.arrayKey = false;
      a.guardXiao = false;
      a.flags = a.flags.filter(
        (k) =>
          ![
            '药老认可',
            '萧炎旧识',
            '炎盟庇护',
            '磐门援手',
            '萧家恩人',
            '救援药老',
            '天府援军',
            '菩提心印',
            '古帝玉线索',
          ].includes(k),
      );
    }
  }
  if (f.feud! > 0 && !s.enmity) a.seekAt = [0, 2, 4, 8, 13, 18, 21].find((y) => y > s.year! + 1) ?? null;
  if (f.feud! < 0 && !a.enmity) a.seekAt = null;
  if (f.feud! < 0 && !a.enmity) a.flags = a.flags.filter((k) => k !== '萧家仇敌' && k !== '云岚宗通缉');
  if (a.yanDead) {
    a.enmity = 0;
    a.yanFriend = false;
    a.arrayKey = false;
    a.flags = a.flags.filter((k) => !['押萧炎', '押纳兰', '萧家仇敌', '云岚宗通缉'].includes(k));
  }
  if (f.failed) {
    a.fails++;
    a.losses++;
  }
  if (f.bloodJump) {
    if (f.bloodJump.rank !== s.rank) a.since = a.age;
    a.bloodAwake = true;
    a.rank = f.bloodJump.rank;
    a.exp = f.bloodJump.exp;
    a.fails = 0;
  }
  if (f.upperGain) a.exp += f.upperGain;
  if (f.upperTime) {
    a.age! += f.upperTime;
    a.upperYears = (s.upperYears || 0) + f.upperTime;
  }
  if (f.upperUp) {
    a.exp -= need(s);
    a.upperRank!++;
  }
  if (f.add) {
    if (a.flags.includes(f.add)) throw Error('重复资格 ' + f.add);
    a.flags.push(f.add);
  }
  if (f.remove) {
    if (!a.flags.includes(f.remove)) throw Error('资格不足 ' + f.remove);
    a.flags = a.flags.filter((x) => x !== f.remove);
  }
  if (f.d) for (const [k, v] of Object.entries(f.d)) a[k as StatKey]! += v;
  if (f.skill === '佛怒火莲') a.lotus = Math.max(2, a.lotus);
  if (f.skill) {
    if (learnt(a, f.skill)) throw Error('重复能力 ' + f.skill);
    a.skills.push({ name: f.skill, effect: statsText(f.d) || o.desc });
  }
  if (f.fire && a.yanDead && a.flameDest === '散落' && a.year === a.deadAt) a.flameDest = '自持';
  if (f.fire) {
    if (a.fires.includes(f.fire)) throw Error('重复异火');
    a.fires.push(f.fire);
  }
  if (f.xp) a.exp += f.xp;
  if (f.up) {
    a.since = a.age;
    a.fails = 0;
    a.exp -= need(s);
    a.rank++;
    if (!B(s) && a.rank === 5) a.armor += 10;
    if (!B(s) && a.rank === 7) a.armor += 12;
    if (!B(s) && a.rank === 8) a.power++;
  }
  if (f.newPath || f.up || f.bloodJump || elapsedYears || f.jump) updateOffice(a);
  if (f.oldAge) {
    const elapsed = Math.max(8, Math.floor(78 + a.rank * 20 - a.age!));
    a.age! += elapsed;
    a.year! += elapsed;
    a.day = 0;
  }
  if (f.death) {
    a.dead = true;
    a.ending = f.death + '，止步' + realm(a);
  }
  if (f.emperor) {
    a.emperor = true;
    a.exp = 0;
    if (a.year! < 22 && !(a.year === 21 && a.oath && bonded(a) && H.canon(a))) {
      if (a.clan === '萧族') a.ownEmpire = true;
      else if (!a.ringOwner) a.otherEmperor = true;
    }
  }
  if (f.finish) a.ending = f.finish;
  if (a.ending) a.ended = true;
  if (a.exp < 0 || a.ward < 0 || !Number.isFinite(a.exp)) throw Error('结算越界 ' + o.label);
  a.hero = heroStep(s, a);
  if (s.oldSect && a.age! > s.age!) a.oldSect = ageHouse(s.oldSect, a.age! - s.age!, a.age);
  a.world = worldStep(s, a);
  return a;
}
function consequence(s: GameState, a: GameState, o: OptionItem) {
  const f = o.f,
    parts = [];
  if (f.days) parts.push('耗时' + f.days + '日 · ' + dateLabel(a));
  if (f.up) {
    parts.push('突破' + large(a) + '，余下修为' + a.exp);
    if (!B(s) && a.rank === 5) parts.push('斗气化翼，防御＋10');
    if (!B(s) && a.rank === 7) parts.push('踏空，防御＋12');
    if (!B(s) && a.rank === 8) parts.push('空间之力，战力＋1');
  }
  if (f.dt && a.silver > s.silver) parts.push('山门商金＋' + (a.silver - s.silver));
  if (f.dt && a.exp !== s.exp + (f.xp || 0)) parts.push('异火温养' + plus(a.exp - s.exp - (f.xp || 0)));
  for (const [n, v] of Object.entries(a.bonds))
    if (v !== s.bonds[n]) parts.push(n + '情分' + plus(v - (s.bonds[n] || 0)));
  if (f.dt) parts.push(a.age + '岁');
  if (f.renown && s.standing !== a.standing) parts.push('声望' + plus(a.standing - s.standing));
  if (f.newPath || (a.office && a.office !== s.office && (f.up || f.bloodJump || a.path !== s.path)))
    parts.push('成为' + a.office);
  if (f.merit) parts.push('诛魔点' + plus(f.merit));
  if (f.feud)
    parts.push(
      a.enmity ? '与萧炎结怨' + a.enmity + '层' + (s.yanFriend ? '，挚友决裂' : '') : '与萧炎和解',
    );
  if (f.xp) parts.push('修为' + plus(f.xp));
  if (f.d && !(o.desc && o.desc.includes('免死次数'))) parts.push(statsText(f.d));
  if (f.d?.sense && !o.desc) parts.push('修炼' + plus(3 * f.d.sense) + '%');
  if (f.d?.pass && s.rank >= 0 && !f.bloodJump && !s.emperor) {
    const before = trialChance(s),
      after = trialChance(a);
    if (before !== after) parts.push((capRank(s) ? '冲帝' : '冲关') + before + '%→' + after + '%');
  }
  if (f.jump) parts.push('出关时' + a.age + '岁');
  if (f.stasis) parts.push('封存期间寿元停滞，历法跨过' + (f.jump! - s.year!) + '年');
  if (f.bloodJump) {
    parts.unshift(realm(s) + '→' + realm(a));
    parts.push((capRank(a) ? '冲帝' : '下次冲关') + trialChance(a) + '%');
  }
  if (f.upperTime) parts.push('潜修' + f.upperTime + '年');
  if (f.upperGain) parts.push('灵力＋' + f.upperGain);
  if (f.upperUp) parts.push('晋升' + realm(a));
  if (o.desc && !f.bloodJump) parts.push(o.desc);
  if (f.death && !o.desc) parts.push('身亡');
  if (f.emperor) parts.push('突破斗帝');
  if (f.finish) parts.push(f.finish);
  return parts.filter(Boolean).join(' · ');
}

export { apply, consequence };
