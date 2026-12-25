import { useEffect, useMemo, useRef, useState } from 'react';
import {
  desertRoadCells,
  desertRoads,
  desertSite,
  desertSites,
  type DesertNode,
} from '../data/desert-atlas.ts';
import type { GameState, PendingTurn } from '../engine/types.ts';
import { createDesertMap, type DesertMapHandle } from './desert-map.ts';

const xy = ([x, y]: number[]): [number, number] => [x * 24 + 12, y * 24 + 12];
const DIRS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function nodeStyle(id: DesertNode) {
  const p = desertSite(id)!;
  return {
    left: ((p.x * 24 + 12) / 336) * 100 + '%',
    top: ((p.y * 24 + 12) / 264) * 100 + '%',
  };
}

export function DesertPanel({
  entry,
  actor,
  choose,
}: {
  entry: PendingTurn;
  actor: GameState;
  choose: (index: number) => void;
}) {
  const d = actor.desert!;
  const currentNode = d.node!;
  const mapRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const [mapView, setMapView] = useState<DesertMapHandle | null>(null);
  const [selected, setSelected] = useState<DesertNode | null>(null);
  const [previewCells, setPreviewCells] = useState<number[][]>([]);
  const [walkerCell, setWalkerCell] = useState<number[]>(() => {
    const p = desertSite(currentNode)!;
    return [p.x, p.y];
  });
  const [walking, setWalking] = useState(false);
  const [status, setStatus] = useState('点击相邻地点预览道路，再次点击或按确认行走。下方也可直接选择行程。');

  const destinationItems = useMemo(
    () =>
      entry.options
        .map(({ option }, index) => ({ to: option.f.desertTo, index, option }))
        .filter((a): a is { to: DesertNode; index: number; option: typeof a.option } => Boolean(a.to)),
    [entry.options],
  );

  useEffect(() => {
    let active = true;
    let handle: DesertMapHandle | undefined;
    createDesertMap()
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
    const item = destinationItems.find((a) => a.to === selected);
    if (item) choose(item.index);
  };

  const move = (id: DesertNode) => {
    if (walking) return;
    const item = destinationItems.find((a) => a.to === id);
    if (!item) {
      setStatus(id === currentNode ? '你已在此地，可在下方调查或交谈' : '需要沿道路逐段前往这个地点');
      return;
    }
    if (selected === id) {
      choose(item.index);
      return;
    }
    setSelected(id);
    const cells = desertRoadCells(currentNode, id);
    setPreviewCells(cells);
    setStatus('沿道路查看行程，确认后才推进日期');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setWalkerCell(cells[cells.length - 1]);
      setStatus(item.option.desc + '。预览尚未抵达，确认后存档。');
      return;
    }
    setWalking(true);
    let i = 0;
    const step = () => {
      setWalkerCell(cells[i]);
      i++;
      if (i >= cells.length) {
        timerRef.current = null;
        setWalking(false);
        setStatus(item.option.desc + '。预览尚未抵达，确认后存档。');
        return;
      }
      timerRef.current = window.setTimeout(step, 45);
    };
    step();
  };

  const selectedItem = selected ? destinationItems.find((a) => a.to === selected) : undefined;
  const walkerPos = {
    left: ((walkerCell[0] * 24 + 12) / 336) * 100 + '%',
    top: ((walkerCell[1] * 24 + 12) / 264) * 100 + '%',
  };

  return (
    <section className="desert-scene">
      <p className="desert-status">
        {`塔戈尔沙漠 · ${desertSite(currentNode)!.name}　饮水${d.water}　护持${d.prepared}　线索${d.clues}　行程${d.moves}/14`}
      </p>
      <div
        ref={mapRef}
        className={'desert-map' + (mapView ? ' pixi-ready' : '')}
        tabIndex={0}
        aria-label="塔戈尔沙漠，点击相邻地点沿道路行走，再次确认后消耗日期抵达。方向键选择道路，回车确认"
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          const dir = DIRS[e.key];
          if (dir) {
            e.preventDefault();
            const origin = desertSite(currentNode)!;
            const candidates = destinationItems
              .map((a) => ({ id: a.to, p: desertSite(a.to)! }))
              .filter((a) => (a.p.x - origin.x) * dir[0] + (a.p.y - origin.y) * dir[1] > 0);
            candidates.sort(
              (a, b) =>
                Math.abs(a.p.x - origin.x) +
                Math.abs(a.p.y - origin.y) -
                (Math.abs(b.p.x - origin.x) + Math.abs(b.p.y - origin.y)),
            );
            if (candidates[0]) move(candidates[0].id);
            else setStatus('这个方向没有道路，请选择其他方向');
          } else if (e.key === 'Enter') {
            e.preventDefault();
            confirmChoice();
          }
        }}
      >
        <svg viewBox="0 0 336 264" aria-hidden="true">
          <defs>
            <linearGradient id="sand" x2=".8" y2="1">
              <stop stopColor="#d7ac69" />
              <stop offset="1" stopColor="#65412e" />
            </linearGradient>
          </defs>
          <rect width="336" height="264" fill="url(#sand)" />
          <path
            d="M-30 28Q65 80 147 20T390 40M-20 102Q50 45 161 112T390 110M-20 188Q90 134 181 197T380 185"
            fill="none"
            stroke="#f5d19755"
            strokeWidth={22}
          />
          <path d="M246 0l20 65 48 20-8-63z" fill="#543a31" />
          {desertRoads.map(([a, b]) => (
            <polyline
              key={`${a}-${b}`}
              points={desertRoadCells(a, b)
                .map(xy)
                .map((p) => p.join(','))
                .join(' ')}
              fill="none"
              stroke="#fbe2a088"
              strokeWidth={2}
              strokeDasharray="3 3"
            />
          ))}
          <ellipse cx={156} cy={133} rx={17} ry={10} fill="#457c7b" />
          <polyline
            className="desert-path"
            points={previewCells.map(xy).map((p) => p.join(',')).join(' ')}
            fill="none"
            stroke="#fff2b5"
            strokeWidth={4}
          />
        </svg>
        <span className="desert-walker" style={walkerPos}>
          ◆
        </span>
        {desertSites.map((p) => {
          const isCurrent = currentNode === p.id;
          const isReachable = destinationItems.some((a) => a.to === p.id);
          const isVisited = d.visited?.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              className={
                'desert-node ' +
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
        {selectedItem ? '确认' + selectedItem.option.label : '选择相邻地点'}
      </button>
    </section>
  );
}
