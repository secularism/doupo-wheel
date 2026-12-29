import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { Library } from '../data/library.js';
import { assessment } from '../engine/assessment.ts';
import { dateLabel } from '../engine/calendar.ts';
import { evaluateEnding } from '../engine/ending.ts';
import { endingSummary, inscription, MARK_LABELS } from '../engine/heritage.ts';
import { lifespan } from '../engine/longevity.ts';
import type { BookRecord, GameState, HistoryEntry, OptionItem, PendingTurn } from '../engine/types.ts';
import { worldReport } from '../engine/world.ts';
import { denReport } from '../story/den.js';
import { letterReport, medicineReport } from '../story/letters.js';
import { houseReport } from '../story/school.js';
import { zone } from '../story/timeline.js';
import { createEndingCardDataUrl, downloadImage } from './ending-card.ts';
import { atlas } from './landscapes.js';
import { numZh, pathsOf, type BadgeDef, type WebRules } from './view-model.ts';

let panelRoot: Root | undefined;

export function clearPanel(): void {
  panelRoot?.unmount();
  panelRoot = undefined;
}

export function renderPanel(title: string, content: ReactNode): void {
  const titleEl = document.getElementById('panelTitle')!;
  const bodyEl = document.getElementById('panelBody')!;
  const scroller = bodyEl.parentElement;
  if (scroller) scroller.scrollTop = 0;
  titleEl.textContent = title;
  if (!panelRoot) panelRoot = createRoot(bodyEl);
  flushSync(() => panelRoot!.render(content));
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h4>{title}</h4>
      <section>{children}</section>
    </>
  );
}

function ActionRow({ items }: { items: [string, () => void][] }) {
  return (
    <div className="row36">
      {items.map(([label, onClick]) => (
        <button key={label} type="button" onClick={onClick}>
          {label}
        </button>
      ))}
    </div>
  );
}

function GoalProgress({
  title,
  value,
  max,
  detail,
}: {
  title: string;
  value: number;
  max: number;
  detail: string;
}) {
  return (
    <section className="goal-progress">
      <div className="goal-progress-head">{title}</div>
      <meter min={0} max={Math.max(1, max)} value={Math.max(0, Math.min(max, value))} aria-label={title} />
      <small>{`${Math.max(0, value)} / ${max} · ${detail}`}</small>
    </section>
  );
}

function AtlasView({ region }: { region: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = '';
    atlas(el, region);
    return () => {
      el.innerHTML = '';
    };
  }, [region]);
  return <div ref={ref} />;
}

export function OddsList({ options }: { options: { option: OptionItem; weight: number }[] }) {
  const total = options.reduce((n, x) => n + x.weight, 0);
  return (
    <>
      {options.map(({ option, weight }) => {
        const pct = (weight / total) * 100;
        const text = weight / total < 0.0005 ? '<0.1%' : Number(pct.toFixed(1)) + '%';
        return (
          <div
            key={option.label}
            className="craft-chance"
            style={{ ['--chance' as string]: pct + '%' }}
          >
            {option.label}
            <strong>{text}</strong>
          </div>
        );
      })}
    </>
  );
}

export function ProfilePanel({
  state: s,
  rules,
  rounds,
}: {
  state: GameState;
  rules: WebRules;
  rounds: number;
}) {
  const isBeast = rules.beast(s);
  const lines = [
    '【身份】' +
      (s.species || s.clan || s.route || '未定') +
      (isBeast && s.sex ? '（' + s.sex + '）' : '') +
      (s.era ? ' · ' + s.era : ''),
    '【境界】' + (rules.realm(s) || '未入流') + (s.age == null ? '' : ' · ' + s.age + '岁'),
    s.mark ? '【前世印记】' + s.mark + ' · ' + MARK_LABELS[s.mark] : '',
    s.origin ? '【出身/栖息】' + s.origin : '',
    s.office ? '【身份地位】' + s.office + '（声望 ' + s.standing + '）' : '',
    s.body ? '【特殊体质】' + s.body : '',
    s.method ? '【主修功法】' + s.method : '',
    s.pill ? '【炼药术】' + numZh(s.pill) + '品炼药师' : '',
    s.soul ? '【灵魂境界】' + rules.spirit(s) : '',
    s.upper
      ? '【大千履历】' +
        (s.house || '散修') +
        (s.avatar ? ' · ' + s.avatar : '') +
        ' · 诛魔点 ' +
        s.merit
      : '',
    '【核心属性】修炼 ' +
      rules.rate(s) +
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
    '【行动次数】' + rounds + ' 轮',
    s.ending ? '【最终归宿】' + s.ending : '',
  ].filter(Boolean);
  return <>{lines.join('\n')}</>;
}

export function JournalPanel({ logs }: { logs: string[] }) {
  return <>{logs.join('\n\n') || '命运尚未展开'}</>;
}

export function LegacyCollectionPanel({ seen }: { seen: Set<string> }) {
  const groups: Record<string, string[]> = { 结局: [], 异火: [], 境界: [], 能力: [], 宝物: [] };
  for (const item of [...seen].sort()) {
    const [k, v] = item.split(' · ');
    if (groups[k]) groups[k].push(v);
  }
  const sections = Object.entries(groups).map(
    ([k, arr]) => `■ ${k}（已解锁 ${arr.length} 项）\n${arr.length ? arr.join('、') : '暂无'}`,
  );
  return <>{sections.join('\n\n')}</>;
}

export function GoalsPanel({
  state: s,
  rev,
  entry,
  rules,
  onOpenFormulas,
  onOpenTies,
  onOpenCollection,
}: {
  state: GameState;
  rev: number;
  entry: PendingTurn | null;
  rules: WebRules;
  onOpenFormulas: () => void;
  onOpenTies: () => void;
  onOpenCollection: () => void;
}) {
  const v = s.vocation ? rules.vocations[s.vocation] : undefined;
  return (
    <>
      {s.den && <Section title="白耳族谱">{denReport(s)}</Section>}
      {rev >= 46 && (
        <>
          <Section title="万里驿书">
            {letterReport(s).join('\n') || '修炼途中有机会收到万里驿书。志业一卷，山河六卷，结满三卷可赴终约。'}
          </Section>
          <ActionRow items={[['查阅六方丹谱', onOpenFormulas]]} />
        </>
      )}
      {rev >= 43 && !s.ended && (
        <>
          <h4>当前目标</h4>
          {s.desert && ['survey', 'decision', 'aftermath'].includes(s.desert.stage || '') &&
            (s.desert.stage === 'aftermath' ? (
              <Section title="塔戈尔沙漠 · 调查结束">
                {s.desert.branch === 'retreat'
                  ? '已退出争夺，保留 ' + (s.desert.clues || 0) + ' 条线索，等待后续消息。'
                  : '本次争夺已结束，等待后续消息。'}
              </Section>
            ) : (
              <GoalProgress
                title="塔戈尔沙漠 · 查明火穴"
                value={Math.min(2, s.desert.clues || 0)}
                max={2}
                detail={
                  s.desert.stage === 'decision'
                    ? '火穴已开启，等待立场抉择'
                    : '调查线索后才能进入异火争夺'
                }
              />
            ))}
          {s.upperRealm &&
            (s.upperRealm.stage === 'complete' ? (
              <Section title="大千世界 · 大千天域已结">
                {`结局：${s.upperRealm.branch || '已离开'}${s.upperRealm.bossDefeated ? ' · 已击败天魔帝影' : ''}`}
              </Section>
            ) : (
              <GoalProgress
                title="大千世界 · 大千天域"
                value={Math.min(2, s.upperRealm.clues || 0)}
                max={2}
                detail={s.upperRealm.bossDefeated ? '魔影已退，可定夺终章' : '收集线索并赴天邪王座决战'}
              />
            ))}
          {s.central &&
            (s.central.stage === 'complete' ? (
              <Section title="中州 · 丹塔星域已结">
                {`结局：${s.central.branch || '已离开'}${s.central.bossDefeated ? ' · 已击败慕骨老人' : ''}`}
              </Section>
            ) : (
              <GoalProgress
                title="中州 · 丹塔星域"
                value={Math.min(2, s.central.clues || 0)}
                max={2}
                detail={s.central.bossDefeated ? '慕骨已退，可定夺归宿' : '收集线索并赴三千星域伏魔'}
              />
            ))}
          {s.beastRealm &&
            (s.beastRealm.stage === 'complete' ? (
              <Section title="兽域 · 龙凰遗迹已结">
                {`结局：${s.beastRealm.branch || '已离开'}${s.beastRealm.bossDefeated ? ' · 已击败妖凰圣子' : ''}`}
              </Section>
            ) : (
              <GoalProgress
                title="兽域 · 龙凰遗迹"
                value={Math.min(2, s.beastRealm.clues || 0)}
                max={2}
                detail={s.beastRealm.bossDefeated ? '圣子已退，可定夺造化' : '收集线索并赴造化圣殿决战'}
              />
            ))}
          {s.jiama &&
            (s.jiama.stage === 'complete' ? (
              <Section title="加玛 · 云岚圣山已结">
                {`结局：${s.jiama.branch || '已离开'}${s.jiama.bossDefeated ? ' · 已击败云山' : ''}`}
              </Section>
            ) : (
              <GoalProgress
                title="加玛 · 云岚圣山"
                value={Math.min(2, s.jiama.clues || 0)}
                max={2}
                detail={s.jiama.bossDefeated ? '云山已退，可定夺归宿' : '收集线索并登云岚之巅迎战云山'}
              />
            ))}
          {s.academy &&
            (s.academy.stage === 'complete' ? (
              <Section title="迦南内院 · 天焚塔已结">
                {`结局：${s.academy.branch === 'seal' ? '重铸封印' : s.academy.branch === 'temper' ? '心炎淬体' : '携众撤离'}${s.academy.bossDefeated ? ' · 已击败炎蜥统领' : ''}`}
              </Section>
            ) : (
              <GoalProgress
                title="迦南内院 · 天焚炼气塔"
                value={Math.min(2, s.academy.clues || 0)}
                max={2}
                detail={
                  s.academy.bossDefeated
                    ? '炎蜥统领已伏，心炎归属未定'
                    : '收集线索并深入塔底迎战炎狱双卫'
                }
              />
            ))}
          {s.vocation && s.chapter36 < 4 && (
            <GoalProgress
              title="终身志业 · 历练章节"
              value={s.chapter36}
              max={4}
              detail={`声望 ${s.renown36 || 0} / 3`}
            />
          )}
          {s.rank >= 0 && !s.emperor && !s.upper && (
            <GoalProgress
              title="修为 · 下一境界"
              value={Math.min(Math.max(1, rules.need(s)), s.exp)}
              max={Math.max(1, rules.need(s))}
              detail={`当前 ${rules.realm(s) || '未入流'}`}
            />
          )}
        </>
      )}
      {rev >= 43 && (
        <Section title="寿元与结束条件">
          {`当前${s.age ?? '未知'}岁。${Number.isFinite(lifespan(s)) ? '本局自然寿限' + lifespan(s) + '岁' : '已超出凡俗寿限'}。寿限是游戏平衡参数。归隐、志业完成或遇险都可能提前结束一世。`}
        </Section>
      )}
      {rev >= 41 && s.rank >= 0 && !s.ended && (
        <Section title="人生安排">
          {dateLabel(s) +
            '\n' +
            (entry?.slot.id === 'plan'
              ? '本轮随机安排修炼、游历、坊市、炼丹或寄信等事务。'
              : s.roundsLived < (Number(s.planUntil) || 0)
                ? '连续修炼安排尚余 ' + ((Number(s.planUntil) || 0) - s.roundsLived) + ' 次。'
                : '完成当前事件后，在下一次修炼前安排事务。') +
            '\n游戏纪年每年360日，每月30日。事务耗时独立累计，随后继续修炼；跨年优先处理剧情。'}
        </Section>
      )}
      {s.vocation && rev >= 37 && (
        <Section title="山野休整">
          {`灵草 ${s.herbs}　灵丹 ${s.elixirs}　山门 ${s.sect} 阶　弟子 ${s.pupil} 阶\n每五次常规修行有一次休整，可炼丹、经营山门或培养弟子。`}
        </Section>
      )}
      {s.vocation && s.chapter36 < 4 && rev >= 40 && (() => {
        const a = assessment(s);
        return (
          <Section title={'下一章考核 · ' + a.chance + '%'}>
            {a.basis + '　加成 ' + a.bonus + ' 个百分点。商队协助后成功率 ' + assessment(s, true).chance + '%。'}
          </Section>
        );
      })()}
      <Section title={(s.vocation || (s.chapter36 === 4 ? '随缘' : '尚未立志')) + '　·　商金 ' + s.silver}>
        {v
          ? `志业 ${s.renown36} / 3　已历 ${s.chapter36} / 4 章\n${s.chapter36 < 4 ? '下一章　' + v[s.chapter36] : '终章已过'}\n${v[5]}。四章历练后立功三次可直接归隐。`
          : s.chapter36 === 4
            ? '随缘修行，按地域与年份触发机缘。'
            : '开启旅程，揭晓出身、时代和天赋。选好修炼去处后，可再选一项终身志向。'}
      </Section>
      {s.rank >= 0 && !s.ended && (
        <Section title="修行">
          {`${rules.realm(s)}　还需 ${Math.max(0, rules.need(s) - s.exp)} 修为\n${rules.redline(s) ? '破境限龄 ' + rules.redline(s) + ' 岁' : '循序修炼'}　${s.mark ? '前世印记 · ' + s.mark : ''}`}
        </Section>
      )}
      {s.body === '厄难毒体' && (
        <Section title="毒丹之法">
          {s.skills.some((x) => x.name === '毒丹凝成')
            ? '已凝丹，毒体可控'
            : rules
                .materials(s)
                .map(
                  (vItem, i) =>
                    (vItem ? '◆ ' : '◇ ') + ['三种异火或借火之约', '七阶天毒蝎龙兽魔核', '菩提化体涎'][i],
                )
                .join('\n') + '\n斗宗后定期寻访，商金可代购。'}
        </Section>
      )}
      <Section title="焚诀与火莲">
        {`收服 ${s.fires.length} 种　火莲 ${s.lotus} 重\n` +
          (s.mantra
            ? '收服不同异火提升焚诀，融合失败可重试。'
            : '火属性斗者可寻火。焚诀允许收服五种异火。') +
          '\n' +
          s.fires.map((n) => n + ' · ' + (rules.fireInfo[n] || '已炼化')).join('\n')}
      </Section>
      <Section title="机缘线索">
        {[
          s.yunProof ? '云岚密信在手，萧家遇袭前可出示。' : '青山镇或三年之约前留意云韵的消息。',
          '妖火残片 ' +
            s.pieces +
            ' / 4 · ' +
            (s.pieces === 4 ? '可破除妖火幻境。' : '沙漠寻访海波东，或在行商竞宝中补全。'),
          '塔下另有幼生心炎，错过内院之战仍有机会。',
        ].join('\n')}
      </Section>
      <ActionRow
        items={[
          ['前往天下', onOpenTies],
          ['查看成就', onOpenCollection],
        ]}
      />
    </>
  );
}

export function FormulasPanel({ state }: { state: GameState }) {
  return (
    <>
      {medicineReport(state).map((line) => {
        const [title, ...rest] = line.split('\n');
        return (
          <Section key={title} title={title}>
            {rest.join('\n')}
          </Section>
        );
      })}
    </>
  );
}

export function TiesPanel({
  state: s,
  rev,
  rules,
  lines36,
}: {
  state: GameState;
  rev: number;
  rules: WebRules;
  lines36: string[];
}) {
  const [arc, plot, track, period] = rules.titleAt(s);
  const rows = Object.entries(s.bonds)
    .sort((a, b) => b[1] - a[1])
    .map(
      ([n, v]) => n + '　' + (v >= 60 ? '莫逆' : v >= 30 ? '相知' : v < 0 ? '交恶' : '相识') + '　' + v,
    );
  return (
    <>
      {s.oldSect && <Section title="旧门宗谱">{houseReport(s.oldSect)}</Section>}
      {s.upperRealm && (
        <Section title="大千因果">
          {[s.upperRealm.fireBanner ? '无尽火域战旗' : '', s.upperRealm.sealArray ? '诛魔阵眼已成' : '', s.upperRealm.bossDefeated ? '击败天魔帝影' : '', s.upperRealm.stage === 'complete' ? '天域已定' : '探索中'].filter(Boolean).join(' · ')}
        </Section>
      )}
      {s.central && (
        <Section title="丹塔因果">
          {[s.central.yeAlly ? '叶家盟约已结' : '', s.central.soulMap ? '魂殿暗图在手' : '', s.central.bossDefeated ? '击败慕骨老人' : '', s.central.stage === 'complete' ? '星域已定' : '探索中'].filter(Boolean).join(' · ')}
        </Section>
      )}
      {s.beastRealm && (
        <Section title="遗迹因果">
          {[s.beastRealm.dragonPact ? '古龙盟约已结' : '', s.beastRealm.palmInsight ? '造化掌意' : '', s.beastRealm.bossDefeated ? '击败妖凰圣子' : '', s.beastRealm.stage === 'complete' ? '造化已定' : '探索中'].filter(Boolean).join(' · ')}
        </Section>
      )}
      {s.jiama && (
        <Section title="云岚因果">
          {[s.jiama.yunAlly ? '云韵善缘已结' : '', s.jiama.xiaoGuard ? '护佑萧家' : '', s.jiama.bossDefeated ? '击败云山' : '', s.jiama.stage === 'complete' ? '圣山已定' : '探索中'].filter(Boolean).join(' · ')}
        </Section>
      )}
      {s.academy && (
        <Section title="内院因果">
          {[
            s.academy.panmenAlly ? '磐门盟约已结' : '',
            s.academy.sealHeld ? '天焚封印已加固' : '',
            s.academy.bossDefeated ? '击败精英炎蜥统领' : '',
            s.academy.stage === 'complete' ? '已定夺心炎去向' : '探索进行中',
          ]
            .filter(Boolean)
            .join(' · ')}
        </Section>
      )}
      {s.route && rev >= 38 && (
        <>
          <Section title={'驻地 · ' + (s.upper ? '大千世界' : s.region || zone(s))}>
            {'加玛　沙漠　黑角域　兽域　中州\n立志后遇到异地大事，可能赶路或留在当地。'}
          </Section>
          <AtlasView region={s.upper ? '大千世界' : zone(s)} />
          {s.world && <Section title="故人行迹 · 年度推演">{worldReport(s)}</Section>}
          {s.discoveries?.length ? <Section title="沿途奇遇">{s.discoveries.join(' · ')}</Section> : null}
          {s.visited && <Section title="山河足迹">{s.visited.join(' · ')}</Section>}
          {s.hero && (
            <Section title="异火行踪">
              {Object.entries(s.hero.owners)
                .map(([n, v]) => n + '　' + v)
                .join('\n') || '还没有火种的消息'}
            </Section>
          )}
        </>
      )}
      <Section title={[track, arc].join(' · ')}>
        {[period, plot, ...pathsOf(s, lines36)].filter(Boolean).join('\n')}
      </Section>
      <Section title="萧炎行迹 · 按剧情节点推演">{rules.yanStatus(s)}</Section>
      <Section title="情分 · 满 30 可获回援">{rows.join('\n') || '尚未结交故人'}</Section>
      <Section title="此生因缘">
        {[
          s.enmity ? '萧炎旧怨 ' + s.enmity + ' 层' : '',
          s.yanFriend ? '萧炎 · 挚友' : '',
          s.disciple ? '药尘 · 师父' : '',
          s.lover,
          s.protege,
          s.friend,
        ]
          .filter(Boolean)
          .join('　') || '缘分未至'}
      </Section>
    </>
  );
}

export function CollectionPanel({
  seenCount,
  book,
  lines36,
  badges,
  onOpenLegacy,
  onOpenFires,
}: {
  seenCount: number;
  book: BookRecord;
  lines36: string[];
  badges: BadgeDef[];
  onOpenLegacy: () => void;
  onOpenFires: () => void;
}) {
  return (
    <>
      <ActionRow
        items={[
          ['原版藏品 · ' + seenCount, onOpenLegacy],
          ['异火谱', onOpenFires],
        ]}
      />
      <Section title={'世界线　' + book.worlds.length + ' / ' + lines36.length}>
        {lines36.map((n) => (book.worlds.includes(n) ? '◆ ' : '◇ ') + n).join('　')}
      </Section>
      <Section title={'成就　' + book.badges.length + ' / ' + badges.length}>
        {badges
          .map(([n, h]) => (book.badges.includes(n) ? '◆ ' + n : '◇ ？？ · ' + h))
          .join('\n')}
      </Section>
    </>
  );
}

export function FireListPanel({ seen, fireInfo }: { seen: Set<string>; fireInfo: Record<string, string> }) {
  const names = [...Object.keys(Library.fires), '帝炎'];
  return (
    <Section title={'收录 ' + names.filter((n) => seen.has('异火 · ' + n)).length + ' / ' + names.length}>
      {names
        .map(
          (n) =>
            (seen.has('异火 · ' + n) ? '◆ ' : '◇ ') +
            n +
            '　' +
            (fireInfo[n] || (n === '帝炎' ? '焚诀成帝后尝试凝聚' : '异火机缘')),
        )
        .join('\n')}
    </Section>
  );
}

export function CyclePanel({
  book,
  ended,
  onSummary,
  onOpenGoals,
  onOpenTies,
  onOpenCollection,
}: {
  book: BookRecord;
  ended: boolean;
  onSummary: () => void;
  onOpenGoals: () => void;
  onOpenTies: () => void;
  onOpenCollection: () => void;
}) {
  return (
    <>
      <Section title={'轮回点 ' + book.points}>
        每世结束时，从本世所得和历世解锁的印记中选择一枚转生。
      </Section>
      {book.history[0]?.ancestry && (
        <Section title="上一世留下的传承">
          {inscription(book.history[0].ancestry) + '\n立志后可回旧山门，游历古祠可寻遗物。'}
        </Section>
      )}
      {ended && <ActionRow items={[['查看此生', onSummary]]} />}
      <ActionRow items={[['机缘', onOpenGoals], ['天下', onOpenTies], ['图鉴', onOpenCollection]]} />
      {book.marks.length > 0 && (
        <Section title="已解锁印记">
          {book.marks.map((name) => name + ' · ' + MARK_LABELS[name]).join('\n')}
        </Section>
      )}
      <Section title="印记来源">
        {'丹心 · 三品丹师　余烬 · 获得异火\n兽魂 · 魔兽出身　道心 · 七阶或斗宗\n故人 · 挚友或后继　商印 · 留存四十商金'}
      </Section>
      {book.history.map((h, i) => (
        <Section key={i} title={'第 ' + (book.lives - i) + ' 世'}>
          {h.text}
        </Section>
      ))}
    </>
  );
}

export function EndingSummaryPanel({
  state: s, rev, book, summary, ruleLabelText, report, onExportText, onInherit,
}: {
  state: GameState;
  rev: number;
  book: BookRecord;
  summary: ReturnType<typeof endingSummary>;
  ruleLabelText: string;
  report: HistoryEntry;
  onExportText: () => void;
  onInherit: (name: string) => void;
}) {
  const [selected, setSelected] = useState('');
  const imageSrc = useMemo(() => createEndingCardDataUrl(s, book.lives, ruleLabelText, report),
    [s, book.lives, ruleLabelText, report]);
  const evaluation = rev >= 43 ? evaluateEnding(s) : null;
  const lives = Math.max(1, book.lives);
  return (
    <div className="ending">
      <div className="ending-hero" data-death={summary.died}>
        <div className="ending-kicker">第 {lives} 世　·　{summary.kind}</div>
        <h3>{summary.cause}</h3>
        <div>{summary.identity}{s.vocation && ' · ' + s.vocation}</div>
        <div className="ending-stats">
          <div><small>{summary.died ? '享年' : '归隐时'} </small><strong>{s.age == null ? '未知' : s.age + '岁'}</strong></div>
          <div><small>最终境界</small><strong>{summary.realm}</strong></div>
          {evaluation && <div><small>{evaluation.grade}</small><strong>{evaluation.score} 分</strong></div>}
        </div>
      </div>
      {summary.highlights.length > 0 && (
        <ul className="ending-highlights">
          {summary.highlights.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
      <div className="inherit-heading"><b>选择传承</b><span>下一世可携带一枚</span></div>
      <div className="inherit-options" role="group" aria-label="传承印记">
        {summary.options.map(({ name, effect, source }) => (
          <button key={name} type="button" aria-pressed={selected === name} onClick={() => setSelected(name)}>
            <strong>{name}</strong><span>{effect}</span><small>{source}</small>
          </button>
        ))}
      </div>
      {report.ancestry && <p className="lineage-note">山门传承随前世因缘保留 · {inscription(report.ancestry)}</p>}
      <details>
        <summary>查看人生卡与评分明细</summary>
        {evaluation && <Section title="评分明细">
          {evaluation.factors.filter((item) => item.points !== 0)
            .map((item) => (item.points > 0 ? '+' : '') + item.points + '　' + item.label + ' · ' + item.detail).join('\n') || evaluation.grade}
        </Section>}
        {s.den && <Section title="白耳族谱">{denReport(s)}</Section>}
        {s.letters && <Section title="驿路余音">{letterReport(s).join('\n') || '药匣随身，信尚未启。'}</Section>}
        {imageSrc ? <img src={imageSrc} alt={'第 ' + lives + ' 世\n' + report.text} /> : <section>{report.text}</section>}
        <ActionRow items={[
          ['保存图片', () => downloadImage('此生终章.png', imageSrc)],
          ['导出纪事', onExportText],
        ]} />
      </details>
      <div className="inherit-footer">
        <button type="button" disabled={!selected} onClick={() => onInherit(selected)}>
          {selected ? '继承「' + selected + '」并转生' : '请先选择一枚印记'}
        </button>
      </div>
    </div>
  );
}
