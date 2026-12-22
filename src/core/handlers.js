import {assertId} from '../content/core/registry.ts';

// Runtime adapters contain functions and stay outside the frozen data catalog.
export function handlers(kind){
 const entries=new Map();
 function register(id,entry){
  assertId(kind,id);
  if(entries.has(id))throw new RangeError('Duplicate '+kind+': '+id);
  if(!entry)throw new RangeError('Missing '+kind+': '+id);
  entries.set(id,entry);
 }
 function get(id){
  const entry=entries.get(id);
  if(!entry)throw new RangeError('Unknown '+kind+': '+id);
  return entry;
 }
 return {register,get};
}
export function requireHooks(id,handler,names){
 for(const key of names)if(typeof handler[key]!=='function')throw new RangeError(id+': missing hook '+key);
}
