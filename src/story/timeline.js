import { travel, destination } from './travel.js';
import { duel } from './choices.js';
import { storyScene } from './mainland.js';
import { fireThief } from './market.js';
import { extraScene } from './choices.js';
import { episodesByYear } from './../data/episodes.ts';
import { faction36 } from './factions.js';
import { personal } from './paths.js';
import { rival } from './rival.js';
import { have } from './birth.js';
import { bonded, bloodRise } from './lineage.js';
import { snake, flag, B, H, str, J } from './../engine/stats.ts';
function zone(s) {
  if (s.region) return s.region;
  if (s.origin === '丹界') return '中州';
  const home = s.origin;
  if (
    ['乌坦城', '青山镇', '加玛圣城', '魔兽山脉', '加玛皇宫'].includes(home) ||
    (s.clan === '萧族' && !s.clanSafe && s.kin >= 2)
  )
    return '加玛';
  if (snake(s) || ['石漠城', '塔戈尔沙漠', '地底岩浆'].includes(home)) return '沙漠';
  if (['黑角域', '迦南城'].includes(home) || s.path === '学院' || flag(s, '内院')) return '黑角域';
  if (
    (B(s) && !s.form) ||
    [
      '兽域',
      '天目山脉',
      '骸骨山脉',
      '莽荒古域',
      '兽域边境',
      '古龙岛',
      '天妖凰族地',
      '冥蛇地脉',
      '九幽黄泉',
    ].includes(home)
  )
    return '兽域';
  return '中州';
}
function promised(s, t) {
  if (H.canon(s) && s.vocation && [0, 1, 2, 3, 4, 5, 7, 8, 10, 11, 13, 15, 19, 20, 21].includes(t))
    return true;
  if (s.yanDead)
    return (
      [21, 22, 37].includes(t) ||
      (t === 3 && s.deadAt < 3) ||
      (t === 8 && s.yunGuard) ||
      (t === 9 && s.serpentAlly) ||
      (t === 14 && ['魂殿', '封存'].includes(s.yaoDest)) ||
      (t === 18 && (s.caoWin || s.hall || s.desertPact || s.coalition || s.jade === '自持'))
    );
  if (t < -15) return t <= -1100 || (s.clan === '萧族' && !s.clanSafe && (t === -1000 || t === -999));
  if (s.enmity && s.seekAt === t) return true;
  if (!H.canon(s))
    return (
      !s.order &&
      ((t === -15 && s.clanSafe && s.clan === '萧族') ||
        (t === 0 && s.birthFavor) ||
        (t === 14 && s.ringOwner && s.disciple) ||
        ([21, 22].includes(t) &&
          (s.takenPill ||
            s.sealedJade ||
            (s.clanSafe && s.clan === '萧族') ||
            (s.ringOwner && s.rank >= 7))))
    );
  if (t === 22 && s.vocation && H.canon(s) && s.hero?.progress < 100) return true;
  if (t === 22) return !!((s.enmity && s.hall) || (bonded(s) && str(s) >= 7) || flag(s, '炎盟庇护'));
  if (
    (t === -4 && s.guardXiao) ||
    (t === 1 && flag(s, '药老认可')) ||
    (t === 2 && flag(s, '萧炎旧识')) ||
    (t === 3 && (flag(s, '押萧炎') || flag(s, '押纳兰')))
  )
    return true;
  if (
    (t === 8 && ['磐门援手', '云岚宗通缉', '萧家仇敌'].some((x) => flag(s, x))) ||
    (t === 9 && flag(s, '萧家恩人')) ||
    (t === 14 && flag(s, '救援药老'))
  )
    return true;
  return !!(
    (t === 18 && (flag(s, '天府援军') || (s.yanFriend && str(s) >= 6))) ||
    (t === 19 && flag(s, '菩提心印')) ||
    (t === 20 && flag(s, '药族引荐')) ||
    (t === 21 && (flag(s, '古帝玉线索') || s.fatherSaved || s.yaoSaved))
  );
}
function localOpportunity(s, t) {
  if (!J.visits[t] || s.order || t - (s.window ?? -Infinity) < 3 || t - (s.lastTrip ?? -Infinity) < 6)
    return false;
  const z = zone(s),
    p = str(s),
    traveller = ['佣兵团', '散修'].includes(s.path) && s.pathRank >= 1;
  if (t < -15) {
    if (t <= -999) return !s.clanSafe && (!!s.clan || p >= 6 || s.path === '远古遗种');
    if (t === -90) return z === '中州' || s.path === '丹坊' || s.pill;
    return (
      !s.ringTried &&
      (!B(s) || s.form) &&
      (z === '加玛' || z === '中州' || s.path === '丹坊' || s.pill || traveller)
    );
  }
  if (s.yanDead)
    return (
      [1, 2, 4, 5, 8, 9, 11, 13, 14, 16, 17, 18, 19, 20].includes(t) &&
      (s.hall || s.coalition || s.jade === '自持' || p >= 5)
    );
  if (!H.canon(s))
    return (
      [-15, -4, 0, 3, 5, 9, 14, 16, 19, 21, 22].includes(t) && (s.clanSafe || s.ringOwner || p >= 7)
    );
  if (t === -15 || t === -4 || t === -3 || t === 0) return z === '加玛' || s.guardXiao;
  if (t === 1) return z === '加玛' || traveller || s.origin === '魔兽山脉';
  if (t === 2) return z === '沙漠' || traveller || s.fires.length > 0;
  if (t === 3 || t === 4) return z === '加玛' || s.clan === '萧族' || (s.path === '佣兵团' && p >= 3);
  if ([5, 6, 7, 10].includes(t)) return z === '黑角域' || flag(s, '外院') || (p >= 5 && traveller);
  if (t === 8 || t === 9) return z === '加玛' || z === '沙漠' || s.yanFriend;
  if (t === 11)
    return s.origin === '天目山脉' || s.species === '噬金鼠' || (p >= 5 && (z === '中州' || traveller));
  if (t === 12 || t === 13)
    return s.path === '丹坊' || s.pill >= 2 || s.clan === '药族' || s.origin === '圣丹城';
  if (t === 14 || t === 18)
    return p >= 6 && (z === '中州' || s.clan === '魂族' || s.yanFriend || s.hall);
  if (t === 15)
    return p >= 5 && (z === '兽域' || s.species === '太虚古龙' || s.species === '天妖凰' || traveller);
  if (t === 16) return p >= 6 && s.clan && s.clan !== '灵族';
  if (t === 17) return p >= 6 && (traveller || s.origin === '莽荒古域' || z === '兽域');
  if (t === 19)
    return p >= 7 && (s.fires.length || s.clan === '炎族' || s.clan === '魂族' || have(s, '残图'));
  if (t === 20) return s.clan === '药族' || (p >= 6 && (s.pill >= 4 || s.clan === '魂族'));
  if (t === 21) return p >= 8 && (s.clan || s.mantra || s.emperorMark);
  return t === 22 && p >= 8 && z === '中州' && !s.enmity;
}
import { lastStand } from './council.js';
const bloodDue = (s, t) => t === 22 && H.canon(s) && s.clan === '萧族' && !s.bloodAwake;
const nextStop = (s) =>
  H.nodes.find(([t]) => t > s.year && (bloodDue(s, t) || promised(s, t) || localOpportunity(s, t)));
function* timeline(s, parent) {
  const t = s.year;
  if (H.id(t) === undefined) return false;
  if (t === 22 && s.world?.standoff && H.canon(s) && !s.warResolved) {
    yield* lastStand(s, parent);
    return true;
  }
  if (t >= 22 && s.clan === '萧族' && !s.bloodAwake && H.yan(s)) {
    yield* bloodRise(s, parent);
    if (s.ended) return true;
  }
  if (
    s.enmity &&
    t === s.seekAt &&
    t < 22 &&
    !s.yanDead &&
    !(t === 3 && (flag(s, '押萧炎') || flag(s, '押纳兰'))) &&
    !(t === 8 && flag(s, '萧家仇敌'))
  ) {
    yield* rival(s, parent, true);
    return true;
  }
  if (!promised(s, t)) {
    if (!localOpportunity(s, t)) return false;
    const offer = s.yanDead
      ? '追查古玉下落'
      : t >= -15 && !H.canon(s)
        ? s.clanSafe
          ? '萧界历练'
          : '追寻药尘传承'
        : J.visits[t];
    const card = yield* personal(s, parent, offer);
    if (!card || s.ended) return true;
    parent = card.round;
  }
  if (s.vocation && H.canon(s) && destination(t)) {
    const attend = yield* travel(s, zone(s), parent);
    if (!attend) {
      if (t === 3) yield* duel(s, parent);
      return true;
    }
    s.region = destination(t);
  }
  if (s.vocation && H.canon(s) && t === 11) yield* faction36(s, parent);
  if (s.vocation && !s.ended && H.canon(s) && episodesByYear[t]) yield* extraScene(s, parent, t);
  if (!s.ended && s.vocation && H.canon(s) && [2, 7, 19].includes(t)) yield* fireThief(s, parent);
  if (!s.ended) yield* storyScene(s, parent);
  return true;
}

export { nextStop, timeline, zone, localOpportunity };
