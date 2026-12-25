import type { GameState, OptionItem } from './types.ts';
import { consequence, apply } from './effects.ts';
import { random, need, realm, rate, spirit, titleAt, B, redline, yearsLeft } from './stats.ts';
import { world36 } from './world-event.ts';
import { yanStatus } from './hero.ts';
import { vocations } from './../data/vocations.js';
import { marks, lines36, fireInfo, materials } from './../story/alchemy.js';
import { Life } from './life.ts';
const WheelLife = {
  Life,
  marks,
  lines36,
  fireInfo,
  materials,
  vocations,
  yanStatus,
  world36,
  random,
  need,
  realm,
  rate,
  spirit,
  titleAt,
  beast: B,
  redline,
  yearsLeft,
  preview: (st: GameState, opt: OptionItem) => consequence(st, apply(st, opt), opt),
};

export { WheelLife };
