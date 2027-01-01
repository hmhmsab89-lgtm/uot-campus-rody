// Generic, engine-independent lazy chunk lifecycle. No live game changes.
export function rectDistance(x, z, bounds) {
  const dx = Math.max(bounds.minX - x, 0, x - bounds.maxX);
  const dz = Math.max(bounds.minZ - z, 0, z - bounds.maxZ);
  return Math.hypot(dx, dz);
}
export class ChunkManager {
  constructor({scene, loadRadius=36, unloadRadius=52}) {
    if (!scene || typeof scene.add !== 'function' || typeof scene.remove !== 'function') throw new TypeError('scene adapter required');
    if (!Number.isFinite(loadRadius) || !Number.isFinite(unloadRadius) || loadRadius < 0 || unloadRadius <= loadRadius) throw new RangeError('unload radius must exceed load radius');
    this.scene=scene; this.loadRadius=loadRadius; this.unloadRadius=unloadRadius;
    this.chunks=new Map(); this.active=new Map(); this.disposed=false;
  }
  register({id,bounds,build,release=()=>{}}) {
    if(this.disposed) throw new Error('manager disposed');
    if(typeof id!=='string'||!id.trim()||this.chunks.has(id)) throw new Error('invalid or duplicate chunk id');
    if(!bounds||!['minX','minZ','maxX','maxZ'].every(k=>Number.isFinite(bounds[k]))||bounds.minX>=bounds.maxX||bounds.minZ>=bounds.maxZ) throw new TypeError('invalid bounds');
    if(typeof build!=='function'||typeof release!=='function') throw new TypeError('invalid chunk factory');
    this.chunks.set(id,{id,bounds:{...bounds},build,release});
    return this;
  }
  sync(x,z) {
    if(this.disposed) throw new Error('manager disposed');
    if(!Number.isFinite(x)||!Number.isFinite(z)) throw new TypeError('invalid observer position');
    const loaded=[],unloaded=[];
    for(const [id,c] of this.chunks) {
      const d=rectDistance(x,z,c.bounds);
      if(this.active.has(id)) {
        if(d>this.unloadRadius) {this.unload(id); unloaded.push(id);}
      } else if(d<=this.loadRadius) {
        const group=c.build();
        if(!group || typeof group!=='object' || typeof group.then==='function') throw new TypeError('chunk factory must return a synchronous group');
        this.scene.add(group); this.active.set(id,group); loaded.push(id);
      }
    }
    return {loaded,unloaded,active:[...this.active.keys()]};
  }
  unload(id) {
    if(!this.active.has(id)) return false;
    const group=this.active.get(id);
    this.scene.remove(group);
    this.active.delete(id);
    this.chunks.get(id).release(group);
    return true;
  }
  dispose() {
    if(this.disposed) return;
    for(const id of [...this.active.keys()]) this.unload(id);
    this.chunks.clear(); this.disposed=true;
  }
}
