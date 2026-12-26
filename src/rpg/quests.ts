import type { DialogueState, NpcDef, QuestProgress } from './types.ts';

export function initialQuest(): QuestProgress {
  return {
    stage: 'yaolao',
    forestKills: 0,
    herbsPicked: 0,
    lionDefeated: false,
    yunshanDefeated: false,
    yixianStage: 'idle',
    yixianHerbs: 0,
    openedChests: [],
    flags: [],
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
    case 'clear':
      return { title: '首章已通关', detail: '可自由修炼、炼丹或重战云山' };
  }
}

export function npcHasMarker(npc: NpcDef, q: QuestProgress): boolean {
  if (npc.id === 'yaolao' && q.stage === 'yaolao') return true;
  if (npc.id === 'yixian' && (q.yixianStage === 'idle' || (q.yixianStage === 'active' && q.yixianHerbs >= 3))) {
    return true;
  }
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
          '紫晶幼狮扑击前地面会有红圈预警，记得用【雷弧三段舞】闪避！',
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
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: [
        '哈哈，云岚之巅一战已震动整个加玛帝国！',
        hasFlameSkill ? '你我师徒还有中州、兽域与大千世界等着去闯，想再切磋随时重上云岚山。' : '去城外继续磨砺吧！',
      ],
      choices: [
        { label: '再上云岚山重战云山', action: 'enter_yunlan' },
        { label: '打开炼丹药鼎', action: 'open_alchemy' },
        { label: '告辞', action: 'close' },
      ],
    };
  }

  if (npc.id === 'yafei') {
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: [
        '欢迎光临米特尔商行，萧家小少爷。魔核和商金在我这儿都能换成最趁手的神兵与护甲。',
      ],
      choices: [
        { label: '锻造与采购装备', action: 'open_shop' },
        { label: '先逛逛', action: 'close' },
      ],
    };
  }

  if (npc.id === 'xuner') {
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: [
        '萧炎哥哥，去山脉历练一定要当心。若是气血亏损，随时回来找我帮你调息复原。',
        '西南角的蒲团也可打坐回气，修为攒满别忘了点击【突破】哦。',
      ],
      choices: [
        { label: '请薰儿帮忙调息（回满血气）', action: 'heal_free' },
        { label: '多谢薰儿', action: 'close' },
      ],
    };
  }

  if (npc.id === 'yixian') {
    if (q.yixianStage === 'idle') {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: [
          '我是青山镇的采药师小医仙。这片山脉灵气充裕，只是魔兽躁动，你能顺手帮我采 3 株灵草吗？',
          '我这里可以免费为你包扎回满气血，事成后送你几枚上好丹药和商金。',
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
        lines: ['太好了，这 3 株灵草成色极佳！这是答应你的酬谢：80 商金、3 枚回气丹和 100 修为。'],
        choices: [{ label: '收下酬谢', action: 'complete_yixian' }],
      };
    }
    if (q.yixianStage === 'active') {
      return {
        speaker: npc.name,
        title: npc.title,
        kind: npc.kind,
        lines: [`山脉里发光的小草就是灵草，目前进度 ${q.yixianHerbs}/3。需要回血随时来找我。`],
        choices: [
          { label: '免费调息回血', action: 'heal_free' },
          { label: '打开野营药鼎', action: 'open_alchemy' },
          { label: '继续采药', action: 'close' },
        ],
      };
    }
    return {
      speaker: npc.name,
      title: npc.title,
      kind: npc.kind,
      lines: ['多亏有你，山脉里的伤者都有药用了。若想炼丹或疗伤，随时停下来歇息。'],
      choices: [
        { label: '免费调息回血', action: 'heal_free' },
        { label: '打开野营药鼎', action: 'open_alchemy' },
        { label: '告辞', action: 'close' },
      ],
    };
  }

  return {
    speaker: npc.name,
    title: npc.title,
    kind: npc.kind,
    lines: [
      '城外便是魔兽山脉，赤炎狼和青鳞蟒近来常在官道附近出没。',
      '往东一直走穿过发光阵纹就能出城，祝少爷武运昌隆！',
    ],
    choices: [{ label: '知道了', action: 'close' }],
  };
}
