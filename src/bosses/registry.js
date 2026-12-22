import {handlers,requireHooks} from '../core/handlers.js';
import { dummy } from './dummy.js';
import { activeEncounter,session } from '../game/state.js';
import { wyvern } from '../wyvern/anatomy.js';

const models=handlers('boss model');
export const registerModel=models.register;
registerModel('wyvern',wyvern);
registerModel('dummy',dummy);
/** @param {{profile:{model:string}}} [pair] */
export function bossModel(pair=activeEncounter()){
 return models.get(pair.profile.model);
}

export function rebuildRig(){
 const {boss,time}=session;
 return session.rig=bossModel().skeleton(boss,time);
}

export function checkModel(pair,practice=false){
 const model=bossModel(pair);
 requireHooks(pair.profile.id,model,['create','skeleton','zones','head','spineWaypoints']);
 if(!practice)requireHooks(pair.profile.id,model,['grip','detachPart','interrupt','finish','serialize','restore','danger']);
 model.validate?.(pair.profile);
}
