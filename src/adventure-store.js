import { newAdventure } from "./adventure.js";

// A read/modify/write on one IndexedDB transaction serializes two tabs racing or building.
export function adventureStore(seed=()=>null) {
  const cache=new Map(), volatile=new Set();
  let dbPromise;
  function database() {
    if (!dbPromise) dbPromise=new Promise((resolve,reject)=>{
      const request=indexedDB.open("dino-trail-expeditions",1);
      request.onupgradeneeded=()=>request.result.createObjectStore("profiles");
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    return dbPromise;
  }
  const initial=(key,racer)=>structuredClone(cache.get(key) || seed(key) || newAdventure(racer));
  async function change(key,racer,edit=()=>{}) {
    if(!volatile.has(key)){
      let next, editError;
      try {
        const db=await database();
        const state=await new Promise((resolve,reject)=>{
          const tx=db.transaction("profiles","readwrite"), store=tx.objectStore("profiles");
          const read=store.get(key);
          read.onsuccess=()=>{
            next=read.result || initial(key,racer);
            try{edit(next);}catch(err){editError=err;tx.abort();return;}
            store.put(next,key);
          };
          tx.oncomplete=()=>resolve(next);
          tx.onabort=()=>reject(editError || tx.error || Error("Storage interrupted"));
          tx.onerror=()=>{};
        });
        cache.set(key,state);
        return {state,saved:true};
      }catch(err){
        if(editError) throw editError;
        volatile.add(key);
        if(next){cache.set(key,next);return {state:next,saved:false};}
      }
    }
    const next=initial(key,racer);
    edit(next);cache.set(key,next);
    return {state:next,saved:false};
  }
  async function snapshot(key) {
    if(volatile.has(key))return cache.get(key);
    try{
      const db=await database();
      return await new Promise((resolve,reject)=>{
        const read=db.transaction("profiles").objectStore("profiles").get(key);
        read.onsuccess=()=>resolve(read.result||seed(key));
        read.onerror=()=>reject(read.error);
      });
    }catch(error){if(cache.has(key))return cache.get(key);if(seed(key))return seed(key);throw error;}
  }
  return {change,snapshot};
}

