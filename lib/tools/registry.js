// lib/tools/registry.js — the 15 Tools, one plain line each, and the
// Holoframe monitor logic. CommonJS so Node tests can require() it.
'use strict';
const GROUPS=[
 {id:'navigate',name:'Navigate',blurb:'Find your way around Olympus.'},
 {id:'build',name:'Build',blurb:'Code, shell, monitors, and models.'},
 {id:'write',name:'Write',blurb:'Books, pages, and your resume.'},
 {id:'organize',name:'Organize',blurb:'Money, mandates, and your network.'},
 {id:'connect',name:'Connect & Guard',blurb:'Reach people and watch your back.'},
];
// distinct = why this is not a duplicate of its neighbours.
const TOOLS=[
 {key:'prime',name:'Prime',route:'/prime',group:'navigate',purpose:'A zoomable star chart of every destination — tap a star and travel.',distinct:'The map of everything; Tools is the workbench list.'},
 {key:'forge',name:'Forge',route:'/forge',group:'build',purpose:'Write and edit code with tabs, highlighting, and a live preview.',distinct:'Edit code here. Terminal is the shell and files; Holoframe is many screens at once.'},
 {key:'terminal',name:'Terminal',route:'/terminal',group:'build',purpose:'One shell with your project files — import, run, and export.',distinct:'One shell, deep. Holoframe puts many tools side by side.'},
 {key:'holoframe',name:'Holoframe',route:'/holoframe',group:'build',purpose:'Up to eight monitors side by side, so you can multitask without losing your place.',distinct:'The multitasker: any tool on any monitor, maximize or minimize each one.'},
 {key:'nexus-model-generation',name:'Model Generator',route:'/nexus-model-generation',group:'build',purpose:'Describe a shape in words and get a 3D model on this device.',distinct:'Makes 3D objects; Forge makes code.'},
 {key:'manuscript-forge',name:'Manuscript Forge',route:'/manuscript-forge',group:'write',purpose:'Write a book chapter by chapter, then publish it to Alexandria.',distinct:'The writing room. Nexus Codex shapes a finished book; Alexandria is the shelf.'},
 {key:'nexus-codex',name:'Nexus Codex',route:'/nexus-codex',group:'write',purpose:'Draft pages and watch them take shape as a finished artifact.',distinct:'Page shaping; Manuscript Forge is chapters and publishing.'},
 {key:'resume',name:'Resume',route:'/resume',group:'write',purpose:'Build a clean resume from a template — edit, preview, export.',distinct:'One job document, done well.'},
 {key:'plutus',name:'Plutus',route:'/plutus',group:'organize',purpose:'Track income, spending, budgets, and goals on this device.',distinct:'Your money numbers; the wallet holds balances.'},
 {key:'merlin-mandates',name:'Mandates',route:'/merlin-mandates',group:'organize',purpose:'A personal ledger for your mandates and directives.',distinct:'Your standing orders, kept straight.'},
 {key:'cerberus',name:'Cerberus',route:'/cerberus',group:'organize',purpose:'Keep your web nodes organized on a living 3D map.',distinct:'Your nodes on a map; ARES watches for threats.'},
 {key:'phone-home',name:'Phone Home',route:'/phone-home',group:'connect',purpose:'Voice and video calls plus messaging from your browser.',distinct:'Talk to people; Omega Comms is the wider network.'},
 {key:'fortress-of-solitude',name:'Fortress',route:'/fortress-of-solitude',group:'connect',purpose:'Your private 3D vault for files and media.',distinct:'Store files here; Terminal works on project files.'},
 {key:'ares',name:'ARES',route:'/ares',group:'connect',purpose:'Watch over Olympus — threats, probes, and unwanted visitors.',distinct:'The guard. Cerberus maps your nodes.'},
 {key:'hephaestus',name:'Hephaestus',route:'/hephaestus',group:'connect',purpose:'The mission forge — commissions, ideas, and the factory loop.',distinct:'Commissions and making; Forge is code editing.'},
];
// Tools a Holoframe monitor can host. 'shell' is the native mini shell;
// the rest load their real route inside the monitor.
const MONITOR_TOOLS=[
 {key:'elevator',name:'Floor Directory',route:null},
 {key:'shell',name:'Shell',route:null},
 {key:'terminal',name:'Terminal',route:'/terminal'},
 {key:'forge',name:'Forge',route:'/forge'},
 {key:'notepad',name:'Notepad',route:'/notepad'},
 {key:'calculator',name:'Calculator',route:'/calculator'},
 {key:'manuscript-forge',name:'Manuscript',route:'/manuscript-forge'},
 {key:'nexus-codex',name:'Codex',route:'/nexus-codex'},
 {key:'plutus',name:'Plutus',route:'/plutus'},
 {key:'phone-home',name:'Phone Home',route:'/phone-home'},
 {key:'prime',name:'Prime',route:'/prime'},
 {key:'nexus-model-generation',name:'Model',route:'/nexus-model-generation'},
 {key:'resume',name:'Resume',route:'/resume'},
 {key:'tools',name:'Tools',route:'/tools'},
];
const MAX_MONITORS=8;
const MODES=['single','carousel','stacked'];
let seq=0;
// A frame opens a tool, or any program route picked in the
// elevator carousel (route + name ride on the monitor).
function cleanRoute(route){
 if(typeof route!=='string')return null;
 const r=route.trim();
 return /^\/[a-z0-9][a-z0-9\-\/]*$/i.test(r)&&!r.includes('//')&&!r.includes('..')?r:null;
}
function cleanName(name){return typeof name==='string'&&name.trim()?name.trim().slice(0,60):null;}
function makeMonitor(tool,route,name){seq+=1;const r=cleanRoute(route);
 return{id:'m'+Date.now().toString(36)+seq,
  tool:r?'elevator':(MONITOR_TOOLS.some(t=>t.key===tool)?tool:'elevator'),
  route:r,name:r?cleanName(name):null,min:false};}
function addMonitor(list,tool){if(list.length>=MAX_MONITORS)return list;return[...list,makeMonitor(tool)];}
function removeMonitor(list,id){if(list.length<=1)return list;return list.filter(m=>m.id!==id);}
function setMonitorTool(list,id,tool){return list.map(m=>m.id===id&&MONITOR_TOOLS.some(t=>t.key===tool)
 ?{...m,tool,route:null,name:null,min:false}:m);}
function setMonitorRoute(list,id,route,name){const r=cleanRoute(route);if(!r)return list;
 return list.map(m=>m.id===id?{...m,tool:'elevator',route:r,name:cleanName(name),min:false}:m);}
function setMinimized(list,id,min){return list.map(m=>m.id===id?{...m,min:!!min}:m);}
// Which monitors are on stage for a mode. Maximized wins over everything;
// minimized never show on stage (they live in the dock).
function visibleMonitors(list,mode,activeId,maxId){
 const open=list.filter(m=>!m.min);
 if(maxId){const m=open.find(x=>x.id===maxId);if(m)return[m];}
 if(mode==='stacked')return open;
 const act=open.find(m=>m.id===activeId)||open[0];
 return act?[act]:[];
}
function rotateActive(list,activeId,dir){
 const open=list.filter(m=>!m.min);if(!open.length)return activeId;
 const i=Math.max(0,open.findIndex(m=>m.id===activeId));
 return open[(i+(dir<0?-1:1)+open.length)%open.length].id;
}
function sanitizeMonitors(raw){
 if(!Array.isArray(raw))return null;
 const out=raw.slice(0,MAX_MONITORS).filter(m=>m&&typeof m.id==='string')
  .map(m=>{const r=cleanRoute(m.route);return{id:m.id,
   tool:r?'elevator':(MONITOR_TOOLS.some(t=>t.key===m.tool)?m.tool:'elevator'),
   route:r,name:r?cleanName(m.name):null,min:!!m.min};});
 return out.length?out:null;
}
module.exports={GROUPS,TOOLS,MONITOR_TOOLS,MAX_MONITORS,MODES,makeMonitor,addMonitor,removeMonitor,setMonitorTool,setMonitorRoute,setMinimized,visibleMonitors,rotateActive,sanitizeMonitors,cleanRoute};
