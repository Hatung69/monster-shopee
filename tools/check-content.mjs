// Provide the same inert browser surface as integration tests. No rendering or network.
import '../tests/support/surface.mjs';
import { catalog } from '../src/content/catalog.ts';
import { checkBindings } from '../src/game/content-check.js';

import {checkGeometry} from '../src/game/check-geometry.js';
checkBindings();
for(const pair of catalog.encounters.all())checkGeometry(pair.id);
checkGeometry(undefined,true);
console.log(
  'Content OK',
  Object.entries(catalog)
    .map(([key, table]) => key + '=' + table.all().length)
    .join(' '),
);
