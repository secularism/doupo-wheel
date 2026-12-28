import { useEffect, useRef, useState } from 'react';
import { RpgAudio } from './audio.ts';
import { RpgEngine } from './engine.ts';
import { MAPS } from './maps.ts';
import { RECIPES, UPGRADES, upgradeCost } from './realms.ts';
import { createRpgRenderer, type RpgRendererHandle } from './renderer.ts';
import type { HudSnapshot, InputState, MapId, RpgSaveData } from './types.ts';

const SAVE_KEY = 'doupo_rpg_v1_save';

const MAP_LIST: { id: MapId; chapter: string; bossKey?: 'lion' | 'yunshan' | 'medusa' | 'flameboss'; bossName?: string }[] = [
  { id: 'wutan', chapter: '安全区' },
  { id: 'forest', chapter: '一章 · 紫晶洞窟', bossKey: 'lion', bossName: '紫晶幼狮' },
  { id: 'yunlan', chapter: '一章 · 终战', bossKey: 'yunshan', bossName: '云山' },
  { id: 'desert', chapter: '二章 · 青莲火穴', bossKey: 'medusa', bossName: '美杜莎女王' },
  { id: 'academy', chapter: '二章 · 天焚塔', bossKey: 'flameboss', bossName: '炎蜥统领' },
];

function loadSave(): RpgSaveData | undefined {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return undefined;
    const data = JSON.parse(raw) as RpgSaveData;
    return data?.version === 1 || data?.version === 2 ? data : undefined;
  } catch {
    return undefined;
  }
}

function writeSave(engine: RpgEngine) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(engine.exportSave()));
  } catch {
    /* ignore quota errors */
  }
}

function Minimap({ data }: { data: HudSnapshot['minimap'] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0e1726';
    ctx.fillRect(0, 0, w, h);
    const sx = w / data.width;
    const sy = h / data.height;
    for (const p of data.portals) {
      ctx.fillStyle = '#72efdd';
      ctx.fillRect(p.x * sx - 3, p.y * sy - 3, 6, 6);
    }
    for (const n of data.npcs) {
      ctx.fillStyle = n.marker ? '#ffd166' : '#ffe8a3';
      ctx.fillRect(n.x * sx - 2, n.y * sy - 2, 4, 4);
    }
    for (const e of data.enemies) {
      ctx.fillStyle = e.boss ? '#c77dff' : '#ff5c77';
      const sz = e.boss ? 6 : 3;
      ctx.fillRect(e.x * sx - sz / 2, e.y * sy - sz / 2, sz, sz);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(data.heroX * sx - 3, data.heroY * sy - 3, 6, 6);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1;
    ctx.strokeRect(data.heroX * sx - 3, data.heroY * sy - 3, 6, 6);
  }, [data]);
  return <canvas ref={ref} width={76} height={58} className="rpg-minimap" aria-hidden="true" />;
}

type ModalTab = 'none' | 'bag' | 'alchemy' | 'shop' | 'map';

export function RpgApp() {
  const stageRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RpgEngine | null>(null);
  const audioRef = useRef<RpgAudio | null>(null);
  const inputRef = useRef<InputState>({ moveX: 0, moveY: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const joyPtrRef = useRef<number | null>(null);
  const joyCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });

  const [started, setStarted] = useState(false);
  const [hasSave, setHasSave] = useState(() => Boolean(loadSave()));
  const [muted, setMuted] = useState(() => {
    const a = new RpgAudio();
    audioRef.current = a;
    return a.isMuted;
  });
  const [modal, setModal] = useState<ModalTab>('none');
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const e = new RpgEngine(loadSave());
    engineRef.current = e;
    return e.hud();
  });

  useEffect(() => {
    const engine = engineRef.current!;
    const audio = audioRef.current!;
    engine.onSaveRequest = () => {
      writeSave(engine);
      setHasSave(true);
    };
    engine.onSound = (sfx) => audio.play(sfx);

    (window as unknown as Record<string, unknown>).__rpgDebug = {
      engine,
      saveNow: () => writeSave(engine),
    };

    let active = true;
    let renderer: RpgRendererHandle | null = null;
    let raf = 0;
    let last = performance.now();
    let hudTick = 0;
    let saveTick = 0;

    const host = stageRef.current!;
    const rect = host.getBoundingClientRect();

    createRpgRenderer(rect.width || 390, rect.height || 844)
      .then((handle) => {
        if (!active) {
          handle.dispose();
          return;
        }
        renderer = handle;
        host.append(handle.canvas);
        handle.render(engine);
      })
      .catch((err) => {
        engine.showToast('画布初始化失败：' + (err instanceof Error ? err.message : String(err)), 6);
        setHud(engine.hud());
      });

    const ro = new ResizeObserver(() => {
      const r = host.getBoundingClientRect();
      renderer?.resize(r.width, r.height);
    });
    ro.observe(host);

    const loop = (now: number) => {
      if (!active) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      let mx = inputRef.current.moveX;
      let my = inputRef.current.moveY;
      if (joyPtrRef.current === null) {
        const ks = keysRef.current;
        mx = (ks.has('ArrowRight') || ks.has('KeyD') ? 1 : 0) - (ks.has('ArrowLeft') || ks.has('KeyA') ? 1 : 0);
        my = (ks.has('ArrowDown') || ks.has('KeyS') ? 1 : 0) - (ks.has('ArrowUp') || ks.has('KeyW') ? 1 : 0);
      }
      engine.step(dt, { moveX: mx, moveY: my });
      renderer?.render(engine);

      hudTick += dt;
      if (hudTick >= 0.08) {
        hudTick = 0;
        const snap = engine.hud();
        setHud(snap);
        if (started) {
          audio.setBgm(snap.boss ? 'boss' : snap.mapId === 'wutan' ? 'town' : 'wild');
        }
      }
      saveTick += dt;
      if (saveTick >= 10) {
        saveTick = 0;
        writeSave(engine);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!started) return;
      audio.unlock();
      if (e.code === 'KeyJ') engine.attack();
      else if (e.code === 'KeyK') engine.skill1();
      else if (e.code === 'KeyF' || e.code === 'KeyU') engine.skill2();
      else if (e.code === 'KeyR' || e.code === 'KeyG') engine.skill3();
      else if (e.code === 'KeyL' || e.code === 'ShiftLeft') engine.dodge(inputRef.current);
      else if (e.code === 'KeyQ') engine.usePotion();
      else if (e.code === 'KeyB') setModal((m) => (m === 'none' ? 'bag' : 'none'));
      else if (e.code === 'KeyM') setModal((m) => (m === 'none' ? 'map' : 'none'));
      else if (e.code === 'KeyE' || e.code === 'Space') {
        const res = engine.interact();
        if (res === 'alchemy') setModal('alchemy');
        else if (res === 'shop') setModal('shop');
        setHud(engine.hud());
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    const onVis = () => {
      if (document.visibilityState === 'hidden') writeSave(engine);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('visibilitychange', onVis);

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVis);
      renderer?.dispose();
      renderer?.canvas.remove();
    };
  }, [started]);

  useEffect(
    () => () => {
      audioRef.current?.dispose();
    },
    [],
  );

  const startNew = () => {
    audioRef.current?.unlock();
    const engine = engineRef.current!;
    engine.importSave({
      version: 2,
      mapId: 'wutan',
      hero: {
        x: 512,
        y: 410,
        dir: 'down',
        hp: 120,
        qi: 60,
        exp: 0,
        realmIndex: 0,
        silver: 40,
        herbs: 2,
        cores: 0,
        potions: 3,
        weaponLevel: 0,
        armorLevel: 0,
        skillLevel: 0,
        hasFlameSkill: false,
        flameLevel: 0,
        fires: [],
        kills: 0,
      },
      quest: {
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
      },
      chapterCleared: false,
    });
    writeSave(engine);
    setHasSave(true);
    setModal('none');
    setStarted(true);
    setHud(engine.hud());
  };

  const continueGame = () => {
    audioRef.current?.unlock();
    setModal('none');
    setStarted(true);
    setHud(engineRef.current!.hud());
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPtrRef.current !== null) return;
    audioRef.current?.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPtrRef.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyCenterRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoy(e.clientX, e.clientY);
  };
  const updateJoy = (clientX: number, clientY: number) => {
    const maxR = 42;
    const dx = clientX - joyCenterRef.current.x;
    const dy = clientY - joyCenterRef.current.y;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, d);
    const nx = d > 0 ? dx / d : 0;
    const ny = d > 0 ? dy / d : 0;
    inputRef.current = { moveX: nx * (clamped / maxR), moveY: ny * (clamped / maxR) };
    setJoyKnob({ x: nx * clamped, y: ny * clamped, active: true });
  };
  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPtrRef.current !== e.pointerId) return;
    updateJoy(e.clientX, e.clientY);
  };
  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPtrRef.current !== e.pointerId) return;
    joyPtrRef.current = null;
    inputRef.current = { moveX: 0, moveY: 0 };
    setJoyKnob({ x: 0, y: 0, active: false });
  };

  const onAction = (fn: (eng: RpgEngine) => void) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    audioRef.current?.unlock();
    fn(engineRef.current!);
    setHud(engineRef.current!.hud());
  };

  const overlayHidden = !hud.dialogue && modal === 'none';

  return (
    <div className="rpg-root">
      <div ref={stageRef} className="rpg-canvas-host" />

      {!started && (
        <div className="rpg-title-overlay">
          <div className="rpg-title-card">
            <div className="rpg-title-tag">5.1 像素俯视角动作 RPG</div>
            <h1>斗破苍穹 · 万世轮回</h1>
            <p>五域连城：乌坦 / 山脉 / 云岚 / 沙漠 / 迦南内院</p>
            <div className="rpg-title-actions">
              {hasSave && (
                <button type="button" className="btn-gold" onClick={continueGame}>
                  继续修行
                </button>
              )}
              <button type="button" className={hasSave ? 'btn-sub' : 'btn-gold'} onClick={startNew}>
                {hasSave ? '重新开局' : '开始冒险'}
              </button>
            </div>
            <small>摇杆走位 · 斩/八极/异火/护铠/闪避 · 合成音效与震动</small>
          </div>
        </div>
      )}

      {started && (
        <>
          <div className="hud-top-left">
            <div className="hero-badge">
              <div className="hero-realm-row">
                <span className="hero-realm">{hud.realmName}</span>
                {hud.canBreakthrough && (
                  <button
                    type="button"
                    className="btn-break"
                    onClick={() => {
                      engineRef.current!.tryBreakthrough();
                      setHud(engineRef.current!.hud());
                    }}
                  >
                    突破
                  </button>
                )}
              </div>
              <div className="bar hp">
                <span style={{ width: `${Math.min(100, (hud.hp / hud.maxHp) * 100)}%` }} />
                <label>{`${hud.hp}/${hud.maxHp}`}</label>
              </div>
              <div className="bar qi">
                <span style={{ width: `${Math.min(100, (hud.qi / hud.maxQi) * 100)}%` }} />
                <label>{`斗气 ${hud.qi}`}</label>
              </div>
              <div className="bar exp">
                <span style={{ width: `${Math.min(100, (hud.exp / hud.needExp) * 100)}%` }} />
                <label>{`修为 ${hud.exp}/${hud.needExp}`}</label>
              </div>
            </div>
            <div className="quest-pill">
              <strong>{hud.questTitle}</strong>
              <span>{hud.questDetail}</span>
            </div>
          </div>

          <div className="hud-top-right">
            <div className="minimap-box" onClick={() => setModal('map')} role="button" tabIndex={0}>
              <div className="minimap-title">{hud.mapName}</div>
              <Minimap data={hud.minimap} />
            </div>
            <div className="top-btns">
              <button type="button" onClick={() => setModal('map')}>地图</button>
              <button type="button" onClick={() => setModal('bag')}>人物</button>
              <button type="button" onClick={() => setModal('alchemy')}>炼丹</button>
              <button
                type="button"
                className={muted ? 'btn-muted' : ''}
                onClick={() => setMuted(audioRef.current!.toggleMute())}
              >
                {muted ? '静' : '音'}
              </button>
            </div>
          </div>

          {hud.boss && (
            <div className="boss-bar">
              <div className="boss-head">
                <strong>{`★ ${hud.boss.name}`}</strong>
                <span>{`${hud.boss.title} · ${hud.boss.phase === 2 ? '二阶段狂暴' : '一阶段'}`}</span>
              </div>
              <div className="bar boss-hp">
                <span style={{ width: `${Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }} />
                <label>{`${hud.boss.hp} / ${hud.boss.maxHp}`}</label>
              </div>
            </div>
          )}

          {hud.toast && <div className="rpg-toast">{hud.toast}</div>}

          {overlayHidden && (
            <div
              className="joystick-zone"
              onPointerDown={handleJoyDown}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyUp}
              onPointerCancel={handleJoyUp}
            >
              <div className="joystick-base">
                <div
                  className={'joystick-knob' + (joyKnob.active ? ' active' : '')}
                  style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
                />
              </div>
            </div>
          )}

          {overlayHidden && (
            <div className="action-cluster">
              {hud.interactLabel && (
                <button
                  type="button"
                  className="btn-interact"
                  onPointerDown={onAction((eng) => {
                    const res = eng.interact();
                    if (res === 'alchemy') setModal('alchemy');
                    else if (res === 'shop') setModal('shop');
                  })}
                >
                  {hud.interactLabel}
                </button>
              )}

              <button
                type="button"
                className="act-btn act-potion"
                onPointerDown={onAction((eng) => eng.usePotion())}
                disabled={hud.potions <= 0}
              >
                <strong>丹</strong>
                <small>{hud.potions}</small>
              </button>

              <button
                type="button"
                className={'act-btn act-shield' + (hud.shieldActive ? ' active' : '')}
                onPointerDown={onAction((eng) => eng.skill3())}
              >
                <strong>护铠</strong>
                {hud.shieldCd > 0 && <span className="cd">{hud.shieldCd}</span>}
              </button>

              <button
                type="button"
                className="act-btn act-dodge"
                onPointerDown={onAction((eng) => eng.dodge(inputRef.current))}
              >
                <strong>闪</strong>
                {hud.dodgeCd > 0 && <span className="cd">{hud.dodgeCd}</span>}
              </button>

              <button
                type="button"
                className={'act-btn act-skill2' + (hud.hasFlameSkill ? '' : ' locked')}
                onPointerDown={onAction((eng) => eng.skill2())}
              >
                <strong>{hud.flameLevel >= 3 ? '三火' : hud.flameLevel === 2 ? '双火' : '异火'}</strong>
                {hud.skill2Cd > 0 && <span className="cd">{hud.skill2Cd}</span>}
              </button>

              <button
                type="button"
                className="act-btn act-skill1"
                onPointerDown={onAction((eng) => eng.skill1())}
              >
                <strong>八极</strong>
                {hud.skill1Cd > 0 && <span className="cd">{hud.skill1Cd}</span>}
              </button>

              <button
                type="button"
                className="act-btn act-attack"
                onPointerDown={onAction((eng) => eng.attack())}
              >
                <strong>斩</strong>
              </button>
            </div>
          )}
        </>
      )}

      {started && hud.dialogue && (
        <div className="rpg-modal-mask">
          <div className="rpg-modal dialogue-box">
            <div className="dlg-head">
              <strong>{hud.dialogue.speaker}</strong>
              <span>{hud.dialogue.title}</span>
            </div>
            <div className="dlg-lines">
              {hud.dialogue.lines.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
            <div className="dlg-choices">
              {hud.dialogue.choices.map((ch, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    const next = engineRef.current!.chooseDialogue(ch);
                    if (next === 'alchemy') setModal('alchemy');
                    else if (next === 'shop') setModal('shop');
                    setHud(engineRef.current!.hud());
                  }}
                >
                  {ch.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {started && modal !== 'none' && (
        <div className="rpg-modal-mask" onClick={() => setModal('none')}>
          <div className="rpg-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-tabs">
              <button type="button" className={modal === 'map' ? 'on' : ''} onClick={() => setModal('map')}>
                地图
              </button>
              <button type="button" className={modal === 'bag' ? 'on' : ''} onClick={() => setModal('bag')}>
                人物
              </button>
              <button type="button" className={modal === 'alchemy' ? 'on' : ''} onClick={() => setModal('alchemy')}>
                炼丹
              </button>
              <button type="button" className={modal === 'shop' ? 'on' : ''} onClick={() => setModal('shop')}>
                锻造
              </button>
              <button type="button" className="modal-close" onClick={() => setModal('none')}>
                关闭
              </button>
            </div>

            {modal === 'map' && (
              <div className="modal-body">
                <div className="res-strip">点击已解锁区域即可快速传送</div>
                {MAP_LIST.map((item) => {
                  const m = MAPS[item.id];
                  const unlocked = hud.unlockedMaps.includes(item.id);
                  const current = hud.mapId === item.id;
                  const beaten = item.bossKey ? hud.defeatedBosses[item.bossKey] : false;
                  return (
                    <div key={item.id} className="item-card">
                      <div>
                        <strong>{`${m.name}${current ? '（当前）' : ''}`}</strong>
                        <p>{`${item.chapter}${item.bossName ? ` · ${item.bossName}${beaten ? '（已击败）' : ''}` : ''}`}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked || current}
                        onClick={() => {
                          if (engineRef.current!.fastTravel(item.id)) {
                            setModal('none');
                            setHud(engineRef.current!.hud());
                          }
                        }}
                      >
                        {current ? '在此' : unlocked ? '传送' : '封印'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {modal === 'bag' && (
              <div className="modal-body">
                <div className="stat-grid">
                  <div><span>境界</span><strong>{hud.realmName}</strong></div>
                  <div><span>攻击</span><strong>{hud.atk}</strong></div>
                  <div><span>防御</span><strong>{hud.def}</strong></div>
                  <div><span>击杀</span><strong>{hud.kills}</strong></div>
                  <div><span>商金</span><strong>{hud.silver}</strong></div>
                  <div><span>灵草</span><strong>{hud.herbs}</strong></div>
                  <div><span>魔核</span><strong>{hud.cores}</strong></div>
                  <div><span>回气丹</span><strong>{hud.potions}</strong></div>
                </div>
                <div className="fire-strip">
                  <span>异火：</span>
                  <strong>{hud.fires.length ? hud.fires.join(' · ') : hud.hasFlameSkill ? '基础异火莲华' : '尚未获取'}</strong>
                </div>
                <div className="tip-row">
                  操作：左下摇杆（WASD）移动，J/斩 普攻，K/八极 突进重击，F/异火 群伤莲华，R/护铠 减伤反震，L/闪 雷弧无敌闪避，Q/丹 回血，E/交互，M/地图传送。
                </div>
              </div>
            )}

            {modal === 'alchemy' && (
              <div className="modal-body">
                <div className="res-strip">{`灵草 ${hud.herbs} · 魔核 ${hud.cores} · 商金 ${hud.silver}`}</div>
                {RECIPES.map((rec) => {
                  const can = hud.herbs >= rec.herbs && hud.cores >= rec.cores && hud.silver >= rec.silver;
                  return (
                    <div key={rec.id} className="item-card">
                      <div>
                        <strong>{rec.name}</strong>
                        <p>{rec.desc}</p>
                        <small>{`消耗：灵草×${rec.herbs}${rec.cores ? ` 魔核×${rec.cores}` : ''}${rec.silver ? ` 商金${rec.silver}` : ''}`}</small>
                      </div>
                      <button
                        type="button"
                        disabled={!can}
                        onClick={() => {
                          engineRef.current!.craft(rec.id);
                          setHud(engineRef.current!.hud());
                        }}
                      >
                        炼制
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {modal === 'shop' && (
              <div className="modal-body">
                <div className="res-strip">{`商金 ${hud.silver} · 魔核 ${hud.cores}`}</div>
                {UPGRADES.map((u) => {
                  const lv = u.id === 'ruler' ? hud.weaponLevel : u.id === 'armor' ? hud.armorLevel : hud.skillLevel;
                  const cost = upgradeCost(u, lv);
                  const maxed = lv >= u.maxLevel;
                  const can = !maxed && hud.silver >= cost.silver && hud.cores >= cost.cores;
                  return (
                    <div key={u.id} className="item-card">
                      <div>
                        <strong>{`${u.name} +${lv}`}</strong>
                        <p>{u.desc}</p>
                        <small>{maxed ? '已达最高阶' : `消耗：商金${cost.silver} 魔核×${cost.cores}`}</small>
                      </div>
                      <button
                        type="button"
                        disabled={!can}
                        onClick={() => {
                          engineRef.current!.buyUpgrade(u.id);
                          setHud(engineRef.current!.hud());
                        }}
                      >
                        {maxed ? '满阶' : '锻造'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {started && hud.victory && (
        <div className="rpg-modal-mask">
          <div className="rpg-modal victory-box">
            <h2>{hud.victoryTitle}</h2>
            <p>{`${hud.victoryText}\n当前境界【${hud.realmName}】，累计击杀 ${hud.kills}。`}</p>
            <div className="dlg-choices">
              <button
                type="button"
                className="btn-gold"
                onClick={() => {
                  engineRef.current!.victory = false;
                  setHud(engineRef.current!.hud());
                }}
              >
                继续自由探索
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current!.respawnCurrentBoss();
                  setHud(engineRef.current!.hud());
                }}
              >
                重战此域 Boss
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
