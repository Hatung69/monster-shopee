import { handlers } from '../../core/handlers.js';
import { showHazards } from '../arenas/verdant/objects.js';

const views = handlers('environment view');
export function registerEnvironmentView(id, draw) {
  if (typeof draw !== 'function') throw new RangeError('Invalid environment view: ' + id);
  views.register(id, draw);
}
registerEnvironmentView('none', () => {});
registerEnvironmentView('fallingObjects', showHazards);
export const environmentView = views.get;
