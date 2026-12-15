import { consequence, apply } from './effects.js';
import { random, need, realm, rate, spirit, titleAt, B, redline, yearsLeft } from './stats.js';
import { world36 } from './../story/choices.js';
import { yanStatus } from './hero.js';
import { vocations } from './../data/vocations.js';
import { marks, lines36, fireInfo, materials } from './../story/alchemy.js';
import { Life } from './life.js';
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
  preview: (st, opt) => consequence(st, apply(st, opt), opt),
};

export { WheelLife };
