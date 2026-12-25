import { useEffect, useMemo, useRef, useState } from 'react';
import {
  academyRoadCells,
  academyRoads,
  academySite,
  academySites,
  type AcademyNode,
} from '../data/academy-atlas.ts';
import type { GameState, PendingTurn } from '../engine/types.ts';
import { createAcademyMap, type AcademyMapHandle } from './academy-map.ts';

const xy = ([x, y]: number[]): [number, number] => [x * 24 + 12, y * 24 + 12];
const DIRS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function nodeStyle(id: AcademyNode) {
  const p = academySite(id)!;
  return {
    left: ((p.x * 24 + 12) / 336) * 100 + '%',
    top: ((p.y * 24 + 12) / 264) * 100 + '%',
  };
}

export function AcademyPanel({
  entry,
  actor,
  choose,
}: {
  entry: PendingTurn;
  actor: GameState;
  choose: (index: number) => void;
}) {
  const a = actor.academy!;
  const currentNode = a.node || 'gate';
  const mapRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const [mapView, setMapView] = useState<AcademyMapHandle | null>(null);
  const [selected, setSelected] = useState<AcademyNode | null>(null);
  const [previewCells, setPreviewCells] = useState<number[][]>([]);
  const [walkerCell, setWalkerCell] = useState<number[]>(() => {
    const p = academySite(currentNode)!;
    return [p.x, p.y];
  });
  const [walking, setWalking] = useState(false);
  const [status, setStatus] = useState('点击相邻地标预览路线，再次点击或按确认前往。');

  const destinationItems = useMemo(
    () =>
      entry.options
        .map(({ option }, index) => ({ to: option.f.academyTo, index, option }))
        .filter((item): item is { to: AcademyNode; index: number; option: typeof item.option } =>
          Boolean(item.to),
        ),
    [entry.options],
  );

  useEffect(() => {
    let active = true;
    let handle: AcademyMapHandle | undefined;
    createAcademyMap()
      .then((view) => {
        if (!active) {
          view.dispose();
          return;
        }
        handle = view;
        view.canvas.setAttribute('aria-hidden', 'true');
        mapRef.current?.prepend(view.canvas);
        setMapView(view);
      })
      .catch(() => {
        /* 无 Canvas 2D 支持时平滑降级到 SVG 地图。 */
      });
    return () => {
      active = false;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (handle) {
        handle.canvas.remove();
        handle.dispose();
      }
      setMapView(null);
    };
  }, []);

  useEffect(() => {
    mapView?.draw(previewCells, walkerCell);
  }, [mapView, previewCells, walkerCell]);

  const confirmChoice = () => {
    if (walking || !selected) return;
    const item = destinationItems.find((x) => x.to === selected);
    if (item) choose(item.index);
  };

  const move = (id: AcademyNode) => {
    if (walking) return;
    const item = destinationItems.find((x) => x.to === id);
    if (!item) {
      setStatus(id === currentNode ? '你已在此地，可在下方交谈或参悟' : '需要沿石道逐段前往这个地标');
      return;
    }
    if (selected === id) {
      choose(item.index);
      return;
    }
    setSelected(id);
    const cells = academyRoadCells(currentNode, id);
    setPreviewCells(cells);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setWalkerCell(cells[cells.length - 1]);
      setStatus(item.option.desc + '。预览尚未动身，确认后存档。');
      return;
    }
    setWalking(true);
    setStatus('沿石道查看行程，确认后才推进日期');
    let i = 0;
    const step = () => {
      setWalkerCell(cells[i]);
      i++;
      if (i >= cells.length) {
        timerRef.current = null;
        setWalking(false);
        setStatus(item.option.desc + '。预览尚未动身，确认后存档。');
        return;
      }
      timerRef.current = window.setTimeout(step, 45);
    };
    step();
  };

  const selectedItem = selected ? destinationItems.find((x) => x.to === selected) : undefined;
  const walkerPos = {
    left: ((walkerCell[0] * 24 + 12) / 336) * 100 + '%',
    top: ((walkerCell[1] * 24 + 12) / 264) * 100 + '%',
  };

  return (
    <section className="academy-scene">
      <p className="desert-status">
        {`迦南内院 · ${academySite(currentNode)!.name}　火能${a.fireEnergy ?? 0}　抗性${a.wardHeat ?? 0}　线索${a.clues}　行程${a.moves ?? 0}/12`}
      </p>
      <div
        ref={mapRef}
        className={'academy-map' + (mapView ? ' pixi-ready' : '')}
        tabIndex={0}
        aria-label="迦南学院内院地图，点击相邻地标预览路线，再次确认后消耗火能抵达。方向键选路，回车确认"
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          const dir = DIRS[e.key];
          if (dir) {
            e.preventDefault();
            const origin = academySite(currentNode)!;
            const candidates = destinationItems
              .map((item) => ({ id: item.to, p: academySite(item.to)! }))
              .filter((item) => (item.p.x - origin.x) * dir[0] + (item.p.y - origin.y) * dir[1] > 0);
            candidates.sort(
              (u, v) =>
                Math.abs(u.p.x - origin.x) +
                Math.abs(u.p.y - origin.y) -
                (Math.abs(v.p.x - origin.x) + Math.abs(v.p.y - origin.y)),
            );
            if (candidates[0]) move(candidates[0].id);
            else setStatus('这个方向没有石道，请选择其他方向');
          } else if (e.key === 'Enter') {
            e.preventDefault();
            confirmChoice();
          }
        }}
      >
        <svg viewBox="0 0 336 264" aria-hidden="true">
          <defs>
            <linearGradient id="academyBg" x2=".6" y2="1">
              <stop stopColor="#213b46" />
              <stop offset="1" stopColor="#3c242a" />
            </linearGradient>
          </defs>
          <rect width="336" height="264" fill="url(#academyBg)" />
          <ellipse cx={276} cy={194} rx={52} ry={30} fill="#b23a2288" />
          <polygon points="202,152 212,34 228,24 244,34 254,152" fill="#1b2230" />
          {academyRoads.map(([u, v]) => (
            <polyline
              key={`${u}-${v}`}
              points={academyRoadCells(u, v)
                .map(xy)
                .map((p) => p.join(','))
                .join(' ')}
              fill="none"
              stroke="#a7dfd888"
              strokeWidth={2}
              strokeDasharray="3 3"
            />
          ))}
          <polyline
            className="academy-path"
            points={previewCells.map(xy).map((p) => p.join(',')).join(' ')}
            fill="none"
            stroke="#ffdf8c"
            strokeWidth={4}
          />
        </svg>
        <span className="desert-walker" style={walkerPos}>
          ◆
        </span>
        {academySites.map((p) => {
          const isCurrent = currentNode === p.id;
          const isReachable = destinationItems.some((item) => item.to === p.id);
          const isVisited = a.visited?.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              className={
                'academy-node ' +
                p.kind +
                (isVisited ? ' visited' : '') +
                (isCurrent ? ' current' : '') +
                (isReachable ? ' reachable' : '')
              }
              style={nodeStyle(p.id)}
              aria-label={p.name + (isCurrent ? '，当前位置' : isReachable ? '，可前往' : '，需要绕行')}
              onClick={() => move(p.id)}
            >
              {p.name}
            </button>
          );
        })}
      </div>
      <p className="desert-status" aria-live="polite">
        {status}
      </p>
      <button type="button" disabled={walking || !selectedItem} onClick={confirmChoice}>
        {selectedItem ? '确认' + selectedItem.option.label : '选择相邻地标'}
      </button>
    </section>
  );
}
