import {handlers} from '../core/handlers.js';
import { activeEncounter } from '../game/state.js';
import { wyvernView } from '../wyvern/view.js';
const views=handlers('boss view');
export const registerView=views.register;
registerView('wyvern',wyvernView);
/** @param {{profile:{model:string,view?:string}}} [pair] */
export function bossView(pair=activeEncounter()){
 return views.get(pair.profile.view??pair.profile.model);
}
