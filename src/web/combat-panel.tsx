import { useEffect, useRef } from 'react';
import { getActiveBattle, type Battle, type CombatAction } from '../engine/skirmish.ts';
import type { GameState, PendingTurn } from '../engine/types.ts';
import { arenaFrame, screenPoint, tileSize } from '../render/arena.ts';
import { mountBattlefield } from './battlefield.ts';
import { animateCombat } from './combat-motion.ts';

export type CombatTransition = { before: Battle; action: CombatAction | undefined } | null;

const KEY_MAP: Record<string, CombatAction> = {
  ArrowLeft: 'left',
  a: 'left',
  ArrowRight: 'right',
  d: 'right',
  ArrowUp: 'up',
  w: 'up',
  ArrowDown: 'down',
  s: 'down',
  j: 'attack',
  k: 'skill',
  f: 'flame',
  g: 'guard',
  l: 'dodge',
  ' ': 'rest',
};

const BASE_LABELS: [CombatAction, string][] = [
  ['left', '← 左'],
  ['right', '右 →'],
  ['up', '↑ 上'],
  ['down', '↓ 下'],
  ['attack', '攻击 J'],
  ['skill', '冲击 K'],
  ['dodge', '闪避 L'],
  ['rest', '调息'],
  ['escape', '撤离'],
];

const INTENT_INFO: Record<Battle['enemy']['phase'], { badge: string; detail: string }> = {
  hunt: { badge: '逼近中', detail: '正在逼近' },
  windup: { badge: '蓄力预警 · 下拍落钳', detail: '正在蓄力，下一拍落钳' },
  recover: { badge: '破绽窗口 · 可进攻', detail: '正在收招，可趁机行动' },
};

export function CombatPanel({
  entry,
  actor,
  transition,
  choose,
}: {
  entry: PendingTurn;
  actor: GameState;
  transition: CombatTransition;
  choose: (index: number) => void;
}) {
  const boardRef = useRef<HTMLDivElement>(null);
  const battle = getActiveBattle(actor)!;
  const frame = arenaFrame(battle);
  const heroPoint = screenPoint(frame.hero);
  const multiEnemy = frame.enemies.length > 1 || (battle.enemies?.length ?? 0) > 1;
  const living = frame.enemies;
  const anyWindup = living.some((e) => e.phase === 'windup');
  const anyRecover = living.some((e) => e.phase === 'recover');
  const headlinePhase: Battle['enemy']['phase'] = anyWindup ? 'windup' : anyRecover ? 'recover' : 'hunt';
  const intent = INTENT_INFO[headlinePhase];
  const minGap = living.length
    ? Math.min(...living.map((e) => Math.abs(battle.hero.x - e.x) + Math.abs(battle.hero.y - e.y)))
    : 99;
  const showAdvanced =
    multiEnemy ||
    Boolean(battle.hero.hasFlame) ||
    entry.options.some(({ option }) => option.f.combatAction === 'flame' || option.f.combatAction === 'guard');
  const buttons: [CombatAction, string][] = showAdvanced
    ? [...BASE_LABELS.slice(0, 6), ['flame', '异火 F'], ['guard', '护铠 G'], ...BASE_LABELS.slice(6)]
    : BASE_LABELS;

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const dispose = mountBattlefield(board, frame, battle, transition);
    if (transition) animateCombat(board, transition.before, battle, transition.action);
    board.focus();
    return () => {
      dispose();
    };
  }, [battle.tick, transition]);

  const statusText =
    `斗气 ${battle.hero.energy}/3　击伤 ${battle.damage}　冲击 ${battle.damage + 7}　第${battle.tick}拍` +
    (multiEnemy ? `　余敌 ${living.length}` : '') +
    `\n` +
    battle.log.join('。');
  const reasonText =
    `敌人${intent.detail}。冲击` +
    (battle.hero.skill
      ? '冷却' + battle.hero.skill + '拍'
      : battle.hero.energy < 2
        ? '缺少斗气'
        : minGap > 3
          ? '距离超过三格'
          : '可用') +
    '，闪避' +
    (battle.hero.dodge ? '冷却' + battle.hero.dodge + '拍' : battle.hero.energy < 1 ? '缺少斗气' : '可用') +
    '。';

  const arenaTitle =
    frame.layout === 'magma'
      ? '天焚炼气塔底战场，方向键或WASD移动，J攻击，K冲击，F异火，G护铠，L闪避，空格调息'
      : frame.layout === 'canyon'
        ? '赤砂峡谷战场，方向键或WASD移动，J攻击，K冲击，L闪避，空格调息'
        : '精英首领战场，方向键或WASD移动，J攻击，K冲击，F异火，G护铠，L闪避，空格调息';

  return (
    <section className="combat-scene">
      <div className="combat-gauges">
        <label>
          {`你 ${battle.hero.hp}/${battle.hero.max}`}
          <meter min={0} max={battle.hero.max} value={battle.hero.hp} aria-label="你气血" />
        </label>
        {multiEnemy ? (
          living.map((e) => (
            <label key={e.id} className={e.elite ? 'combat-elite' : undefined}>
              {`${e.elite ? '★ ' : ''}${e.name} ${e.hp}/${e.max}`}
              <meter min={0} max={e.max} value={e.hp} aria-label={e.name + '气血'} />
            </label>
          ))
        ) : (
          <label>
            {`${living[0]?.name || '赤砂蝎'} ${battle.enemy.hp}/${battle.enemy.max}`}
            <meter min={0} max={battle.enemy.max} value={battle.enemy.hp} aria-label="赤砂蝎气血" />
          </label>
        )}
      </div>
      <div className={'combat-intent ' + headlinePhase}>
        {frame.layout !== 'canyon' && anyWindup ? '蓄力预警 · 下拍重击' : intent.badge}
      </div>
      <p className="combat-status" aria-live="polite">
        {statusText}
      </p>
      <div
        ref={boardRef}
        className="combat-board"
        tabIndex={0}
        aria-label={arenaTitle}
        onKeyDown={(e) => {
          const id = KEY_MAP[e.key];
          if (!id) return;
          e.preventDefault();
          if (e.repeat) return;
          const idx = entry.options.findIndex(({ option }) => option.f.combatAction === id);
          if (idx >= 0) choose(idx);
        }}
      >
        <svg viewBox="0 0 360 240" aria-hidden="true">
          <defs>
            <linearGradient id="arenaSand" x2=".8" y2="1">
              <stop stopColor={frame.layout === 'magma' ? '#6c241f' : '#8d6445'} />
              <stop offset="1" stopColor={frame.layout === 'magma' ? '#2c1118' : '#39272b'} />
            </linearGradient>
          </defs>
          <rect className="combat-base" width="360" height="240" fill="url(#arenaSand)" />
          {frame.cells.map(({ x, y, danger }) => (
            <rect
              key={`${x}-${y}`}
              className={danger ? 'combat-warning' : 'combat-base'}
              x={x * tileSize + 1}
              y={y * tileSize + 1}
              width={38}
              height={38}
              rx={3}
              fill={danger ? '#ed733977' : '#e6bb8711'}
              stroke={danger ? '#ffb88d' : '#d3ad6b22'}
            />
          ))}
          <g className="combat-base">
            {frame.rocks.map(({ x, y }) => (
              <g key={`r-${x}-${y}`}>
                <path
                  d={`M${x * tileSize + 3} ${y * tileSize + 34}l7-22 13-8 13 20-3 10z`}
                  fill={frame.layout === 'magma' ? '#2d2428' : '#493f3c'}
                  stroke={frame.layout === 'magma' ? '#ff8b4d' : '#a58d75'}
                />
                <path d={`M${x * tileSize + 10} ${y * tileSize + 12}l13-8 2 18z`} fill={frame.layout === 'magma' ? '#513c3f' : '#877363'} />
              </g>
            ))}
            <path d="M5 125l9-10v6h13v9H14v6z" fill="#9fcdad" />
            <g transform={`translate(${heroPoint.x} ${heroPoint.y})`}>
              <g className="combat-hero-motion">
                <g className="combat-hero-body">
                  <ellipse cy={13} rx={13} ry={5} fill="#0005" />
                  <path d="M-7 12l2-16h10l8 16z" fill="#78b9bd" />
                  <circle cy={-9} r={6} fill="#edd8af" />
                  <path d="M-7-10q7-15 14 0" fill="#27272c" />
                  <path d="M8 5l13-15" stroke="#f9e0a0" strokeWidth={3} />
                </g>
              </g>
            </g>
            {living.map((enemy) => {
              const p = screenPoint(enemy);
              return (
                <g key={enemy.id} transform={`translate(${p.x} ${p.y})`}>
                  <g className="combat-enemy-motion">
                    <g className="combat-enemy-body">
                      <ellipse cy={12} rx={16} ry={5} fill="#0005" />
                      <ellipse
                        rx={enemy.elite ? 11 : 9}
                        ry={enemy.elite ? 13 : 12}
                        fill={enemy.kind === 'scorpion' ? '#c46b41' : enemy.elite ? '#8f1d21' : '#b33827'}
                        stroke={enemy.elite ? '#ffd580' : '#e9ac69'}
                      />
                      <path
                        d="M-7-6l-9-6-3 8M7-6l9-6 3 8M-9 2l-10 5M9 2l10 5M-7 8l-9 10M7 8l9 10M0 10q19 16 16-3q-2-9-7-4"
                        fill="none"
                        stroke={enemy.elite ? '#ff9f43' : '#c98d5d'}
                        strokeWidth={3}
                      />
                    </g>
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <div className="combat-controls">
        {buttons.map(([id, label]) => {
          const index = entry.options.findIndex(({ option }) => option.f.combatAction === id);
          return (
            <button
              key={id}
              type="button"
              disabled={index < 0}
              title={index >= 0 ? entry.options[index].option.desc : '距离、斗气、冷却或障碍条件不足'}
              onClick={() => {
                if (index >= 0) choose(index);
              }}
            >
              {label}
            </button>
          );
        })}
      </div>
      <p className="combat-status">{reasonText}</p>
      <p className="combat-status">
        {frame.layout !== 'canyon'
          ? '橙色格是下一拍攻击范围。方向键/WASD移动，J攻击，K冲击，F异火莲华，G斗气护铠，L闪避。西侧可撤离。'
          : '橙色格是下一拍落钳范围。方向键 / WASD移动，J攻击，K冲击，L闪避。调息恢复1斗气。西侧可撤离，48拍后自动退场。'}
      </p>
    </section>
  );
}
