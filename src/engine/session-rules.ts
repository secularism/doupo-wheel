import type { RulesModule } from './types.ts';
import { WheelLife } from './index.ts';
import { WheelLife as v40 } from '../compat/v40.js';
import { WheelLife as v41 } from '../compat/v41.js';
import { WheelLife as v42 } from '../compat/v42.js';
import { WheelLife as v43 } from '../compat/v43.js';
import { WheelLife as v46 } from '../compat/v46.js';
import { WheelLife as v47 } from '../compat/v47.js';
import { WheelLife as v48 } from '../compat/v48.js';
import { WheelLife as v49 } from '../compat/v49.js';
import { WheelLife as v50 } from '../compat/v50.js';
import { WheelLife as v52 } from '../compat/v52.js';
import { WheelLife as v51 } from '../compat/v51.js';
import { WheelLife as v45 } from '../compat/v45.js';
import { WheelLife as v44 } from '../compat/v44.js';
import { CURRENT_REVISION } from './revision.ts';

// 小程序只加载支持单局回放的版本，避免引入更早的网页快照。
export const sessionRules = new Map<number, RulesModule>([
  [40, v40],
  [41, v41],
  [42, v42],
  [43, v43],
  [44, v44],
  [45, v45],
  [46, v46],
  [47, v47],
  [48, v48],
  [49, v49],
  [50, v50],
  [51, v51],
  [52, v52],
  [CURRENT_REVISION, WheelLife],
]);
