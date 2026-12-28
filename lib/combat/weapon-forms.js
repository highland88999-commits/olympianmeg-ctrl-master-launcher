// Universal wielding forms, every weapon type/character.
import { swordPose, swordFormFor } from './sword-forms.js';
export const WEAPON_FORM_CLASSES = Object.freeze(['native','firearm','bow','spear','blade','saber','axe','blunt','staff','cane','unarmed','builtin','chain']);
const FORMS = {
 axe:['shoulder-ready','overhead-chop','side-cleave','tool-split','hook-pull'],
 firearm:['low-ready','ads','recoil','reload'], native:['low-ready','ads','recoil','reload'],
 bow:['carry','draw','loose','nock'], spear:['guard','thrust','sweep','brace'],
 blunt:['shoulder-ready','overhead-smash','side-swing','guard'], staff:['cane-plant-step','around-body-spin','figure-eight','overhead-helicopter','low-sweep','thrust','two-hand-block'],
 cane:['carry','thrust','hook','guard'], unarmed:['guard','jab','cross','kick'], builtin:['ready','strike','guard'],
 chain:['coil-ready','chain-throw','chain-pull','coil-guard'],
};
export function weaponClassFor(entryOrClass) {
 if (entryOrClass && entryOrClass.kind==='flaming-chain') return 'chain';
 const raw = typeof entryOrClass==='string'?entryOrClass:(entryOrClass?.meta?.weaponClass||entryOrClass?.weaponClass||'');
 const name = String(entryOrClass?.name||entryOrClass?.meta?.name||'').toLowerCase();
 if (/\b(axe|hatchet|pickaxe)\b/.test(name)) return 'axe';
 return WEAPON_FORM_CLASSES.includes(raw)?raw:'native';
}
export function weaponFormsFor(cls){ const c=weaponClassFor(cls); return c==='blade'||c==='saber'?['guard-mid','diagonal-right','diagonal-left','horizontal-spin','overhead-finisher','block','parry-riposte','leaping-spin']:FORMS[c]; }
export function weaponFormFor(cls,move='light',step=0){
 const c=weaponClassFor(cls); if(c==='blade'||c==='saber')return swordFormFor(move,step);
 const f=FORMS[c]; if(move==='block'||move==='guard')return f.find(x=>x.includes('guard')||x==='ads'||x==='draw')||f[0];
 if(move==='heavy')return f[1]||f[0]; if(move==='reload')return f.find(x=>x==='reload'||x==='nock')||f[0];
 return f[1+(Math.abs(Math.floor(step)||0)%Math.max(1,f.length-1))]||f[0];
}
export function weaponPose({weaponClass='native',entry=null,move='light',step=0,ageS=99,guarding=false,aiming=false,reloading=false}={}){
 const c=weaponClassFor(entry||weaponClass);
 if(c==='blade'||c==='saber')return {...swordPose({move,step,ageS,guarding:guarding||aiming}),weaponClass:c};
 const form=reloading?weaponFormFor(c,'reload'):weaponFormFor(c,guarding||aiming?'guard':move,step);
 const t=Math.max(0,Math.min(1,ageS/0.42)), s=Math.sin(t*Math.PI);
 const base={form,weaponClass:c,phase:s,bodyYaw:0,arm:{x:0,y:0,z:0,rx:0,ry:0,rz:0},twoHand:['axe','bow','spear','staff','blunt'].includes(c)};
 if(guarding||aiming){base.phase=0;base.arm={x:c==='bow'?-0.08:-0.04,y:0.08,z:-0.12,rx:-0.15,ry:0.1,rz:c==='axe'?0.45:0.12};return base;}
 if(c==='axe'||c==='blunt'){base.bodyYaw=-0.45*s;base.arm={x:-0.18*s,y:0.34*Math.sin(Math.min(1,t*1.35)*Math.PI),z:-0.18*s,rx:-1.35*s,ry:0.15*s,rz:-0.55*s};}
 else if(c==='firearm'||c==='native'){base.arm={x:0.03*s,y:0.05*s,z:0.10*s,rx:-0.28*s,ry:0,rz:0.04*s};}
 else if(c==='bow'){base.arm={x:-0.12*s,y:0.04*s,z:-0.08*s,rx:-0.1*s,ry:-0.25*s,rz:0.18*s};}
 else if(c==='spear'||c==='cane'){base.bodyYaw=0.25*s;base.arm={x:-0.05*s,y:0.02*s,z:-0.34*s,rx:-0.35*s,ry:0.1*s,rz:0.1*s};}
 else if(c==='staff'){base.bodyYaw=-0.3*s;base.arm={x:-0.15*s,y:0.18*s,z:-0.12*s,rx:-0.7*s,ry:0.35*s,rz:-0.4*s};}
 else {base.bodyYaw=(step%2?0.4:-0.4)*s;base.arm={x:(step%2?0.18:-0.18)*s,y:0.05*s,z:-0.25*s,rx:-0.4*s,ry:0,rz:(step%2?0.5:-0.5)*s};}
 return base;
}

// Grip law (Merlin Dec 22): hilt/handle in fist, tips up drawn;
// sheathed hilt up, gun handles back/down. Swing down/up, stab fwd.
export const GRIP_LAW = Object.freeze({drawnTip:'up',sheathedHilt:'up',gunHandleSheathed:'back-down',swings:Object.freeze(['swing-down','swing-up','stab-forward'])});
