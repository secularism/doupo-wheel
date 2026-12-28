import type { DialogueState, NpcDef, QuestProgress } from './types.ts';

export function initialQuest(): QuestProgress {
  return {
    stage: 'yaolao',
    forestKills: 0,
    herbsPicked: 0,
    lionDefeated: false,
    yunshanDefeated: false,
    medusaDefeated: false,
    flameBossDefeated: false,
    yixianStage: 'idle',
    yixianHerbs: 0,
    qinglinStage: 'idle',
    qinglinKills: 0,
    ziyanStage: 'idle',
    openedChests: [],
    flags: [],
    visitedMaps: ['wutan'],
  };
}

export function questSummary(q: QuestProgress): { title: string; detail: string } {
  switch (q.stage) {
    case 'yaolao':
      return { title: '主线 · 拜见药老', detail: '前往乌坦城中央广场与药老交谈' };
    case 'forest_hunt':
      return {
        title: '主线 · 山脉历练',
        detail: `击杀魔兽 ${Math.min(3, q.forestKills)}/3 · 采灵草 ${Math.min(2, q.herbsPicked)}/2`,
      };
    case 'lion_boss':
      return { title: '主线 · 紫晶幼狮', detail: '前往魔兽山脉北部洞窟击败精英幼狮' };
    case 'yunshan':
      return { title: '主线 · 云岚之巅', detail: '经东北传送阵登云岚圣山，击败云山' };
    case 'desert_medusa':
      return { title: '二章 · 青莲地心火', detail: '经乌坦城南门入塔戈尔沙漠，击败美杜莎女王' };
    case 'academy_tower':
      return { title: '二章 · 陨落心炎', detail: '进迦南内院天焚塔，击败炎蜥统领' };
    case 'clear':
      return { title: '双章已通关', detail: '三火齐聚！可自由探索或重战各域 Boss' };
  }
}

export function npcHasMarker(npc: NpcDef, q: QuestProgress): boolean {
  if (npc.id === 'yaolao' && q.stage === 'yaolao') return true;
  if (npc.id === 'yixian' && (q.yixianStage === 'idle' || (q.yixianStage === 'active' && q.yixianHerbs >= 3))) {
    return true;
  }
  if (npc.id === 'qinglin' && (q.qinglinStage === 'idle' || (q.qinglinStage === 'active' && q.qinglinKills >= 3))) {
    return true;
  }
  if (npc.id === 'haibodong' && q.stage === 'desert_medusa') return true;
  if (npc.id === 'suqian' && q.stage === 'academy_tower') return true;
  return false;
}

export function buildDialogue(npc: NpcDef, q: QuestProgress, hasFlameSkill: boolean): DialogueState {
  if (npc.id === 'yaolao') {
    if (q.stage === 'yaolao') {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: [
          '小家伙，骨龄不大，根骨倒是坚韧。三年之约将至，只凭乌坦城的静修可不够。',
          '为师传你一道【异火莲华】火种心法，先去东门外的魔兽山脉历练吧！',
        ],
        choices: [{ label: '拜谢师父，领受异火莲华', action: 'accept_yaolao' }],
      };
    }
    if (q.stage === 'forest_hunt') {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: [
          `出东门便是魔兽山脉。再击杀 ${Math.max(0, 3 - q.forestKills)} 只魔兽、采回 ${Math.max(0, 2 - q.herbsPicked)} 株灵草即可夯实根基。`,
          '别忘了广场右侧的药鼎可以炼制【回气丹】与【聚气散】。',
        ],
        choices: [
          { label: '打开炼丹药鼎', action: 'open_alchemy' },
          { label: '弟子这就出发', action: 'close' },
        ],
      };
    }
    if (q.stage === 'lion_boss') {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: [
          '不错！斗气凝练了不少。魔兽山脉北部洞窟盘踞着一头【紫晶幼狮】，击退它方能拿到通行云岚山的印记。',
          '危机时刻记得开启【斗气护铠】减伤反震，配合【雷弧三段舞】闪避！',
        ],
        choices: [{ label: '谨记师父教诲', action: 'close' }],
      };
    }
    if (q.stage === 'yunshan') {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: [
          '紫晶幼狮已退，云岚圣山就在魔兽山脉东北角。云山突破斗宗不久，切忌贪刀硬抗他的大风手印！',
          '修为满了记得随时点左上角【突破】，稳固境界再上山。',
        ],
        choices: [{ label: '前往云岚圣山', action: 'enter_yunlan' }, { label: '稍作整备', action: 'close' }],
      };
    }
    if (q.stage === 'desert_medusa') {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: [
          '云岚一战大快人心！如今该去南门外的【塔戈尔沙漠】寻觅【青莲地心火】了。',
          '吞噬第二种异火后，你的【异火莲华】将蜕变为双火莲华！',
        ],
        choices: [{ label: '启程前往塔戈尔沙漠', action: 'enter_desert' }, { label: '稍作整备', action: 'close' }],
      };
    }
    if (q.stage === 'academy_tower') {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: [
          '青莲地心火已归位！下一站是【迦南内院 · 天焚炼气塔】，塔底【陨落心炎】正等你降服。',
          '集齐三火后，你的修为与回气速度都将暴涨。',
        ],
        choices: [{ label: '传送至迦南内院', action: 'enter_academy' }, { label: '稍作整备', action: 'close' }],
      };
    }
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: [
        '哈哈，三火齐聚、双章通明，放眼加玛与黑角域已罕逢敌手！',
        hasFlameSkill ? '想重温哪一战，随时从右上角【地图】传送回去切磋。' : '去城外继续磨砺吧！',
      ],
      choices: [
        { label: '重战云山', action: 'enter_yunlan' },
        { label: '重返塔戈尔沙漠', action: 'enter_desert' },
        { label: '重返迦南内院', action: 'enter_academy' },
        { label: '打开炼丹药鼎', action: 'open_alchemy' },
      ],
    };
  }

  if (npc.id === 'yafei') {
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: ['欢迎光临米特尔商行。魔核和商金可以锻造神兵、护甲，还能精研【焚诀心法】强化技能威力。'],
      choices: [{ label: '锻造与精研焚诀', action: 'open_shop' }, { label: '先逛逛', action: 'close' }],
    };
  }

  if (npc.id === 'xuner') {
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: [
        '萧炎哥哥，外面风浪大，气血亏损就随时回来找我调息复原。',
        '右上方【地图】还可以快速传送到去过的区域哦。',
      ],
      choices: [{ label: '请薰儿帮忙调息（回满血气）', action: 'heal_free' }, { label: '多谢薰儿', action: 'close' }],
    };
  }

  if (npc.id === 'yixian') {
    if (q.yixianStage === 'idle') {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: [
          '我是青山镇的采药师小医仙。山脉魔兽躁动，你能顺手帮我采 3 株灵草吗？',
          '我这里可以免费为你疗伤回满气血，事成后送你丰厚酬谢。',
        ],
        choices: [
          { label: '接下采药委托', action: 'accept_yixian' },
          { label: '先帮忙调息回血', action: 'heal_free' },
          { label: '稍后再说', action: 'close' },
        ],
      };
    }
    if (q.yixianStage === 'active' && q.yixianHerbs >= 3) {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: ['太好了，这 3 株灵草成色极佳！这是酬谢：80 商金、3 枚回气丹和 100 修为。'],
        choices: [{ label: '收下酬谢', action: 'complete_yixian' }],
      };
    }
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: [q.yixianStage === 'active' ? `灵草进度 ${q.yixianHerbs}/3，需要回血随时找我。` : '多亏有你，山脉里的伤者都有药用了。'],
      choices: [{ label: '免费调息回血', action: 'heal_free' }, { label: '打开野营药鼎', action: 'open_alchemy' }, { label: '告辞', action: 'close' }],
    };
  }

  if (npc.id === 'haibodong') {
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: [
        '老夫冰皇海波东，已为你标出东侧【青莲火穴】的路线。美杜莎女王善用毒针与蛇阵，注意看红圈并善用【护铠】！',
        q.medusaDefeated ? '想不到你真收服了青莲地心火，东南方已开启通往【迦南内院】的通道。' : '需要歇息的话，老夫可为你稳住气血。',
      ],
      choices: [
        { label: '调息恢复全满', action: 'heal_free' },
        ...(q.medusaDefeated ? [{ label: '前往迦南内院', action: 'enter_academy' as const }] : []),
        { label: '多谢冰皇前辈', action: 'close' },
      ],
    };
  }

  if (npc.id === 'qinglin') {
    if (q.qinglinStage === 'idle') {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: ['少爷，沙漠里的赤砂蝎和蛇人卫兵一直拦路，能帮我击退 3 只吗？我愿意把积攒的魔核和商金都送给你！'],
        choices: [{ label: '接下清剿委托', action: 'accept_qinglin' }, { label: '稍后再来', action: 'close' }],
      };
    }
    if (q.qinglinStage === 'active' && q.qinglinKills >= 3) {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: ['少爷好厉害！这是谢礼：120 商金、2 颗魔核和 160 修为。'],
        choices: [{ label: '收下谢礼', action: 'complete_qinglin' }],
      };
    }
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: [q.qinglinStage === 'active' ? `沙漠清剿进度：${q.qinglinKills}/3，少爷加油！` : '石漠城安宁多了，多谢少爷！'],
      choices: [{ label: '好的', action: 'close' }],
    };
  }

  if (npc.id === 'suqian') {
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: [
        '欢迎来到迦南内院！北侧天焚炼气塔底岩浆沸腾，【炎蜥统领】正率部守在心炎核心处。',
        q.flameBossDefeated ? '陨落心炎已被你收服，三火归一，可称一代奇才！' : '塔底熔岩喷发范围较大，多用【闪避】与【护铠】周旋。',
      ],
      choices: [
        { label: '大长老帮忙调息回满', action: 'heal_free' },
        { label: '打开内院药鼎', action: 'open_alchemy' },
        { label: '弟子去塔底一战', action: 'close' },
      ],
    };
  }

  if (npc.id === 'ziyan') {
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: ['哼，你身上有没有好吃的灵草？拿 3 株给我当零食，我分你 180 修为和 2 枚回气丹！'],
      choices: [
        { label: '用 3 株灵草交换（+180修为 / +2回气丹）', action: 'ziyan_trade' },
        { label: '下次带给你', action: 'close' },
      ],
    };
  }

  return {
    speaker: npc.name,
    title: npc.title,
    kind: npc.kind,
    lines: ['东门通往魔兽山脉；击败云岚宗主云山后，南门即可通往塔戈尔沙漠！'],
    choices: [{ label: '知道了', action: 'close' }],
  };
}
