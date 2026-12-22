import {wyvernActions} from '../wyvern/controller.js';
import {updateBoss} from './controller.js';
import {registerActions,bossActions} from './behavior.js';
export {registerActions,bossActions,checkBehavior} from './behavior.js';

registerActions('cindercrest',wyvernActions);

export function bossStep(dt){
 updateBoss(dt,bossActions());
}
