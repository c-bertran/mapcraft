<template><div class="top"><div class="controls"><span>{{ $t('builtin.cutscene.seq.topView') }} · X / Z</span> <label><input v-model="showRelief" type="checkbox" /> {{ $t('builtin.cutscene.seq.relief') }}</label> <button :disabled="!showRelief || loading" @click="refresh">{{ $t('builtin.cutscene.seq.refresh') }}</button><div v-if="showRelief">{{ $t('builtin.cutscene.seq.reliefHint') }}</div><div v-if="showRelief && area?.capped">{{ $t('builtin.cutscene.seq.reliefCapped') }}</div><div v-if="showRelief && error" class="error">{{ $t('builtin.cutscene.seq.reliefError') }}: {{ error }}</div></div><svg v-if="bounds" :viewBox="`${bounds.x} ${bounds.z} ${bounds.w} ${bounds.h}`" preserveAspectRatio="xMidYMid meet" role="img" :aria-label="$t('builtin.cutscene.seq.topView')">
 <defs><pattern id="chunk-grid" patternUnits="userSpaceOnUse" width="16" height="16"><path d="M16 0H0V16" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width=".18" /></pattern></defs><image v-if="showRelief && image && imageArea" :href="image" :x="imageArea.x0" :y="imageArea.z0" :width="imageArea.x1-imageArea.x0+1" :height="imageArea.z1-imageArea.z0+1" style="image-rendering:pixelated" /><rect :x="bounds.x" :y="bounds.z" :width="bounds.w" :height="bounds.h" fill="url(#chunk-grid)" />
 <polyline v-for="(shot,i) in paths" :key="i" :points="shot" fill="none" stroke="#ff9d40" stroke-width=".8" />
 <polyline v-for="(actor,i) in cutscene.actors" :key="actor.id" :points="actor.keys.map(k=>`${k.x},${k.z}`).join(' ')" fill="none" :stroke="colors[i % colors.length]" stroke-width=".7" stroke-dasharray="2 1" />
 <circle v-for="(key,i) in cutscene.camera.keys" :key="'c'+i" :cx="key.x" :cy="key.z" r="1.4" fill="#ff9d40" @click="$emit('select',{kind:'key',key})" />
 <g v-for="(actor,i) in cutscene.actors" :key="'a'+actor.id"><circle v-for="(key,j) in actor.keys" :key="j" :cx="key.x" :cy="key.z" r="1.2" :fill="colors[i % colors.length]" @click="$emit('select',{kind:'key',key,actor})"/><rect v-if="actorPose(actor)" :x="actorPose(actor)![0]-1.3" :y="actorPose(actor)![2]-1.3" width="2.6" height="2.6" :fill="colors[i % colors.length]" @click="$emit('select',{kind:'actor',actor})" /></g>
 <polygon v-if="pose" :points="triangle" fill="#fff" stroke="#ff9d40" stroke-width=".5" />
 </svg><div v-else class="empty">{{ $t('builtin.cutscene.seq.noKeys') }}</div></div></template>
<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { frames, prepare, sample } from '@/app/core/gen/cutscene';
import { mapStore } from '@/store/map';
import type { Actor, Cutscene, Selection } from '../interface';
import { reliefArea, renderRelief } from '../relief';
const props = defineProps<{cutscene:Cutscene,time:number}>();
defineEmits<{select:[selection:Selection]}>();
const colors=['#55bbff','#80d67d','#d895ff','#f5d762'];
const showRelief=ref(false), loading=ref(false), error=ref(''), image=ref('');
const area=computed(()=>reliefArea(props.cutscene));
const imageArea=ref<ReturnType<typeof reliefArea>>();
let timer: ReturnType<typeof setTimeout> | undefined, generation=0;
async function loadRelief(refresh=false){
 const current=area.value, id=++generation;
 if(!showRelief.value || !current){loading.value=false; image.value=''; return;}
 loading.value=true; error.value='';
 try {
  const mapDir=mapStore().getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '');
  const result=await renderRelief(mapDir,current,refresh);
  if(id===generation){image.value=result;imageArea.value=current;}
 } catch(e){if(id===generation){image.value='';error.value=String(e);}}
 finally{if(id===generation)loading.value=false;}
}
function refresh(){clearTimeout(timer);void loadRelief(true);}
watch(()=>[showRelief.value,JSON.stringify(area.value)] as const,()=>{clearTimeout(timer);generation++;if(!showRelief.value){image.value='';loading.value=false;return;}timer=setTimeout(()=>void loadRelief(),250);},{immediate:true});
onUnmounted(()=>{clearTimeout(timer);generation++;});
const bounds=computed(()=>{const all=[...props.cutscene.camera.keys,...props.cutscene.actors.flatMap(a=>a.keys)];if(!all.length)return null;const xs=all.map(k=>k.x),zs=all.map(k=>k.z);const x=Math.min(...xs)-32,z=Math.min(...zs)-32;return {x,z,w:Math.max(64,Math.max(...xs)-x+32),h:Math.max(64,Math.max(...zs)-z+32)};});
const allFrames=computed(()=>props.cutscene.camera.keys.length ? frames(props.cutscene) : []);
const paths=computed(()=>{const cuts=new Set(props.cutscene.camera.keys.filter(k=>k.cut).map(k=>Math.round(k.t*20)));const shots:string[][]=[[]];allFrames.value.forEach((p,i)=>{if(cuts.has(i)&&i) shots.push([]);shots.at(-1)!.push(`${p[0]},${p[2]}`);});return shots.map(s=>s.join(' '));});
const pose=computed(()=>allFrames.value[Math.min(allFrames.value.length-1,Math.max(0,Math.round(props.time*20)))]);
const triangle=computed(()=>{if(!pose.value)return '';const [x,,z,yaw]=pose.value;const a=yaw*Math.PI/180,dx=-Math.sin(a),dz=Math.cos(a);return `${x+dx*3},${z+dz*3} ${x-dx*2-dz*1.5},${z-dz*2+dx*1.5} ${x-dx*2+dz*1.5},${z-dz*2-dx*1.5}`;});
function actorPose(actor:Actor){if(!actor.keys.length || props.time<(actor.from??0) || (typeof actor.to==='number'&&props.time>actor.to) || props.time<Math.min(...actor.keys.map(k=>k.t))) return undefined;return sample(prepare(actor.keys),props.time,false);}
</script>
<style scoped>.top{height:100%;position:relative;background:#202a2c;color:#8ba5a0}.controls{position:absolute;top:8px;left:10px;font-size:12px;z-index:1;max-width:80%;background:#202a2cdd;padding:4px}.controls label,.controls button{margin-left:8px}.error{color:#ff9d9d}.top svg{width:100%;height:100%}circle{cursor:pointer}.empty{display:grid;place-items:center;height:100%}</style>
