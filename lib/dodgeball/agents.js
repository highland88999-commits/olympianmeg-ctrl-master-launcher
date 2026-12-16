// lib/dodgeball/agents.js — every AI player is its own agent (Merlin Dec 16).
// Pure: each bot gets a named agent with a role, traits, memory and a
// staggered think clock, so no two players decide alike or in lockstep.
const NAMES = ['Vex','Mara','Koda','Juno','Rook','Sable','Ilya','Noor','Talon','Wren','Onyx','Pax'];
const ROLES = ['rusher','thrower','catcher','dodger','captain','anchor'];
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967295;}
export function createAgent(id, slot=0){
  const r=(k)=>hash(`${id}:${k}`);
  const role=ROLES[slot%ROLES.length];
  const base={rusher:{aggression:.9,reaction:.75,accuracy:.55,catch:.25},thrower:{aggression:.75,reaction:.6,accuracy:.85,catch:.3},catcher:{aggression:.45,reaction:.9,accuracy:.6,catch:.65},dodger:{aggression:.5,reaction:.95,accuracy:.55,catch:.4},captain:{aggression:.65,reaction:.8,accuracy:.75,catch:.45},anchor:{aggression:.35,reaction:.55,accuracy:.7,catch:.5}}[role];
  const j=(v)=>Math.max(.05,Math.min(1,v+(r(role+v)-.5)*.18));
  return {name:NAMES[Math.floor(r('name')*NAMES.length)],role,
    aggression:j(base.aggression),reaction:j(base.reaction),accuracy:j(base.accuracy),catchSkill:j(base.catch),
    lane:(r('lane')-.5)*5, thinkEvery:.1+(1-base.reaction)*.22, thinkIn:r('think')*.2,
    intent:null,targetId:null,throws:0,hits:0,catches:0,dodges:0};
}
export function agentLabel(p){return p.agent?`${p.agent.name} · ${p.agent.role}`:p.name;}
