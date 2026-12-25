import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { cell, route } from '../engine/routes.ts';
import type { GameState, PendingTurn } from '../engine/types.ts';
import { AcademyPanel } from './academy-panel.tsx';
import { CombatPanel, type CombatTransition } from './combat-panel.tsx';
import { DesertPanel } from './desert-panel.tsx';
import { RegionPanel } from './region-panel.tsx';
import { jiamaRoadCells, jiamaRoads, jiamaSite, jiamaSites } from '../data/jiama-atlas.ts';
import { beastRoadCells, beastRoads, beastSite, beastSites } from '../data/beast-atlas.ts';
import { centralRoadCells, centralRoads, centralSite, centralSites } from '../data/central-atlas.ts';
import { upperRoadCells, upperRoads, upperSite, upperSites } from '../data/upper-atlas.ts';
import { OddsList } from './panels.tsx';
import { fallback, xy } from './terrain.ts';
import { createValley } from './valley.ts';
import { VesselCanvas } from './vessel-canvas.tsx';

type Point = { x: number; y: number };
export type Travel = {
  start: Point;
  points: (Point & { name: string; side: boolean; visited?: boolean; hint: string })[];
  identity: string;
  silver: number;
  herbs: number;
  armor: number;
};
export type ChoiceRow = { label: string; description: string; meta: string[]; balance?: number };

export type ChoiceMountProps = {
  entry: PendingTurn;
  actor: GameState;
  rows: ChoiceRow[];
  map?: Travel;
  combatTransition?: CombatTransition;
  showCampVessel?: boolean;
  furnaceMode?: boolean;
  choose: (index?: number) => void;
};

const position = (i: number) => ({ left: xy(i)[0] / 3.6 + '%', top: xy(i)[1] / 2.6 + '%' });
const directions: Record<string, number[]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function Terrain({ path, current, here }: { path: number[]; current: number; here: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<Awaited<ReturnType<typeof createValley>>>();
  useEffect(() => {
    let active = true;
    let cleanup: (() => void) | undefined;
    createValley()
      .then((scene) => {
        if (!active) {
          scene.dispose();
          return;
        }
        cleanup = scene.dispose;
        host.current!.append(scene.canvas);
        setView(scene);
      })
      .catch(() => {
        /* 无画布支持时保留矢量地图。 */
      });
    return () => {
      active = false;
      cleanup?.();
    };
  }, []);
  useEffect(() => {
    view?.draw(path, current, here);
  }, [view, path, current, here]);
  return (
    <>
      <div aria-hidden="true" ref={host} style={{ pointerEvents: 'none' }} />
      {!view && (
        <>
          <div
            aria-hidden="true"
            dangerouslySetInnerHTML={{
              __html: fallback().replace(
                '<polyline ',
                '<polyline points="' + path.map(xy).join(' ') + '" ',
              ),
            }}
          />
          <span className="walker" style={position(current)}>
            ◆
          </span>
        </>
      )}
    </>
  );
}

function Choices({
  entry,
  actor,
  map,
  rows,
  combatTransition = null,
  showCampVessel,
  furnaceMode,
  choose,
}: ChoiceMountProps) {
  const [current, setCurrent] = useState(map ? cell(map.start.x, map.start.y) : 0);
  const [path, setPath] = useState<number[]>([]);
  const [message, setMessage] = useState('');
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  if (furnaceMode) {
    return (
      <>
        <VesselCanvas state={actor} />
        <small className="craft-tip">拖动药鼎或按左右键旋转</small>
        <div className="craft-stats">
          {`丹术 ${actor.pill}　灵魂 ${actor.soul}　异火 ${actor.fires.length}　余草 ${actor.herbs ?? 0}`}
        </div>
        <OddsList options={entry.options} />
        <button type="button" className="open-furnace" onClick={() => choose()}>
          开鼎收丹
        </button>
      </>
    );
  }

  if (entry.slot.scene?.type === 'combat') {
    return <CombatPanel entry={entry} actor={actor} transition={combatTransition} choose={choose} />;
  }

  const here = map?.points.findIndex((p) => cell(p.x, p.y) === current) ?? -1;
  function go(x: number, y: number, confirm = false) {
    if (timer.current !== null || x < 0 || x >= 9 || y < 0 || y >= 5) return;
    const goal = cell(x, y);
    if (goal === current && confirm && here >= 0) return choose(here);
    const steps = route(current, goal);
    if (!steps.length) {
      setMessage('前方山势陡峭，请绕行');
      return;
    }
    setPath(steps);
    let i = matchMedia('(prefers-reduced-motion: reduce)').matches ? steps.length - 1 : 1;
    function next() {
      setCurrent(steps[Math.min(i, steps.length - 1)]);
      if (++i >= steps.length) {
        timer.current = null;
        setMessage('');
        return;
      }
      setMessage('行进中 · ' + (steps.length - i) + ' 步');
      timer.current = window.setTimeout(next, 125);
    }
    next();
  }

  return (
    <>
      {showCampVessel && <VesselCanvas state={actor} />}
      {entry.slot.scene?.type === 'desert' && <DesertPanel entry={entry} actor={actor} choose={choose} />}
      {entry.slot.scene?.type === 'academy' && <AcademyPanel entry={entry} actor={actor} choose={choose} />}
      {entry.slot.scene?.type === 'region' && entry.slot.scene.theme === 'jiama' && (() => {
        const j = actor.jiama!;
        const cur = j.node || 'wutan';
        return (
          <RegionPanel
            theme="jiama"
            regionName="加玛·云岚圣山"
            statusLine={`加玛·云岚 · ${jiamaSite(cur)!.name}　灵气${j.energy ?? 0}　剑意${j.ward ?? 0}　线索${j.clues}　行程${j.moves ?? 0}/12`}
            sites={jiamaSites}
            roads={jiamaRoads}
            roadCells={(a, b) => jiamaRoadCells(a as never, b as never)}
            currentNode={cur}
            visited={j.visited || []}
            destKey="jiamaTo"
            entry={entry}
            choose={choose}
          />
        );
      })()}
      {entry.slot.scene?.type === 'region' && entry.slot.scene.theme === 'beast' && (() => {
        const b = actor.beastRealm!;
        const cur = b.node || 'border';
        return (
          <RegionPanel
            theme="beast"
            regionName="兽域·龙凰遗迹"
            statusLine={`兽域·遗迹 · ${beastSite(cur)!.name}　威压${b.energy ?? 0}　护持${b.ward ?? 0}　线索${b.clues}　行程${b.moves ?? 0}/12`}
            sites={beastSites}
            roads={beastRoads}
            roadCells={(a, c) => beastRoadCells(a as never, c as never)}
            currentNode={cur}
            visited={b.visited || []}
            destKey="beastTo"
            entry={entry}
            choose={choose}
          />
        );
      })()}
      {entry.slot.scene?.type === 'region' && entry.slot.scene.theme === 'central' && (() => {
        const c = actor.central!;
        const cur = c.node || 'outerCity';
        return (
          <RegionPanel
            theme="central"
            regionName="中州·丹塔星域"
            statusLine={`中州·星域 · ${centralSite(cur)!.name}　魂力${c.energy ?? 0}　控火${c.ward ?? 0}　线索${c.clues}　行程${c.moves ?? 0}/12`}
            sites={centralSites}
            roads={centralRoads}
            roadCells={(a, b) => centralRoadCells(a as never, b as never)}
            currentNode={cur}
            visited={c.visited || []}
            destKey="centralTo"
            entry={entry}
            choose={choose}
          />
        );
      })()}
      {entry.slot.scene?.type === 'region' && entry.slot.scene.theme === 'upper' && (() => {
        const u = actor.upperRealm!;
        const cur = u.node || 'portal';
        return (
          <RegionPanel
            theme="upper"
            regionName="大千世界·大千天域"
            statusLine={`大千·天域 · ${upperSite(cur)!.name}　灵力${u.energy ?? 0}　诛魔印${u.ward ?? 0}　线索${u.clues}　行程${u.moves ?? 0}/12`}
            sites={upperSites}
            roads={upperRoads}
            roadCells={(a, b) => upperRoadCells(a as never, b as never)}
            currentNode={cur}
            visited={u.visited || []}
            destKey="upperTo"
            entry={entry}
            choose={choose}
          />
        );
      })()}
      {map && (
        <>
          <div className="travel-info">
            <strong>{map.identity}</strong>
            <span>
              防御 {map.armor ?? 0}　灵草 {map.herbs ?? 0}　商金 {map.silver ?? 0}
            </span>
          </div>
          <div
            className="valley"
            tabIndex={0}
            aria-label="山河图，方向键移动，回车探访"
            onClick={(e) => {
              if (e.target !== e.currentTarget) return;
              const r = e.currentTarget.getBoundingClientRect();
              go(
                Math.floor(((e.clientX - r.left) * 9) / r.width),
                Math.floor(((e.clientY - r.top) * 5) / r.height),
              );
            }}
            onKeyDown={(e) => {
              const d = directions[e.key];
              if (d) {
                e.preventDefault();
                e.currentTarget.focus();
                go((current % 9) + d[0], Math.floor(current / 9) + d[1]);
              } else if (
                e.key === 'Enter' &&
                e.target === e.currentTarget &&
                timer.current === null &&
                here >= 0
              ) {
                e.preventDefault();
                choose(here);
              }
            }}
          >
            <Terrain path={path} current={current} here={here >= 0} />
            {map.points.map((p, i) => (
              <button
                type="button"
                key={p.name}
                title={p.hint}
                style={position(cell(p.x, p.y))}
                className={
                  'landmark' +
                  (p.side ? ' sideQuest' : '') +
                  (p.visited ? ' visited' : '') +
                  (here === i ? ' here' : '')
                }
                onClick={() => go(p.x, p.y, true)}
              >
                {p.name}
              </button>
            ))}
          </div>
          <div className="routeHint" aria-live="polite">
            {message ||
              (here < 0
                ? '点击地名自动寻路 · 山峰不可通行'
                : '抵达' + map.points[here].name + ' · 再点地名或按回车探访')}
          </div>
        </>
      )}
      {rows.map((row, i) => (
        <button
          key={i}
          type="button"
          className={'choice-btn' + (here === i ? ' arrived' : '')}
          onClick={() => choose(i)}
        >
          <strong>{row.label}</strong>
          <small>{row.description}</small>
          {row.meta.length > 0 && <span className="choice-meta">{row.meta.join('　')}</span>}
          {row.balance !== undefined && <span className="balance">交易后余 {row.balance} 商金</span>}
        </button>
      ))}
    </>
  );
}

let root: Root | undefined;
export function clearChoices() {
  root?.unmount();
  root = undefined;
}
export function mountChoices(list: HTMLElement, props: ChoiceMountProps) {
  clearChoices();
  const host = document.createElement('div');
  host.className = 'choice-root';
  list.append(host);
  const instance = createRoot(host);
  root = instance;
  flushSync(() => instance.render(<Choices {...props} />));
}
