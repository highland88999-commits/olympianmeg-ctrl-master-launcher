// lib/data-management/wraps.js — wrap registry (Dec 17). Procedural
// cyan/navy fallbacks render until package returns; flip ready:true.
// Never magenta (magenta means wrap me), never bare white.
const T='/textures/data-management/';
function wrap(file,fallback,group,label,type){return{path:`${T}${file}`,fallback,group,label,type,status:'missing',ready:false,catalogId:file.replace(/\.[^.]+$/,'')};}
export const DATA_WRAPS={
 'data-backdrop':wrap('data-backdrop.jpg','#020813','Page','dark mission-control backdrop, faint node mesh, calm centre','backdrop'),
 'data-header':wrap('data-header.jpg','#04101f','Page','holographic header band, cyan grid, calm centre for title','header band'),
 'data-panel-tile':wrap('data-panel-tile.webp','#07182b','Page','dark navy panel tile, thin cyan pinstripe, seamless','panel tile'),
 'data-phone-node':wrap('data-phone-node.png','#0a2a44','Node','single phone-sized screenless compute cell, aluminium shell, cyan LED, transparent ground','node overlay'),
 'data-node-mesh':wrap('data-node-mesh.jpg','#041426','Node','wall of phone-sized compute cells in a glowing distributed mesh','mesh art'),
 'data-treatment-loop':wrap('data-treatment-loop.jpg','#05202e','Hydro','treatment plant loop, water cooling compute cells and being cleaned','hydro art'),
 'data-dome':wrap('data-dome.jpg','#06182c','Dome','tensegrity spiderweb dome over a data facility at dusk','dome art'),
 'data-synapse':wrap('data-synapse.jpg','#081426','Synapse','three-tier synapse mesh, glowing nodes and gossip links','synapse art'),
 'data-orb-fault':wrap('data-orb-fault.webp','#2a0a18','Page','fault drill orb face, amber warning triangle on dark disc','orb face'),
 'data-menu-row':wrap('data-menu-row.webp','#07182b','Page','program menu row, phone-node mesh on navy, no text','menu row'),
};
export const DATA_WRAP_GROUPS=['Page','Node','Hydro','Dome','Synapse'];
export function dataWrap(id){return DATA_WRAPS[id]||{path:null,fallback:'#07182b',ready:false};}
