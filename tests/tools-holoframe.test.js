// tests/tools.test.js — Tools registry + Holoframe monitor logic.
const fs=require('fs'),path=require('path');
const R=require('../lib/tools/registry.js');
let passed=0,failed=0;const t=(n,c)=>{if(c)passed++;else{failed++;console.error('FAIL: '+n);}};
t('15 tools',R.TOOLS.length===15);
t('unique keys',new Set(R.TOOLS.map(x=>x.key)).size===15);
t('unique routes',new Set(R.TOOLS.map(x=>x.route)).size===15);
for(const tool of R.TOOLS){
  t(tool.key+' purpose plain',tool.purpose.length>20);
  t(tool.key+' distinct',tool.distinct.length>10);
  t(tool.key+' group known',R.GROUPS.some(g=>g.id===tool.group));
  const dir=path.join(__dirname,'..','app',tool.route.slice(1));
  t(tool.key+' route exists',fs.readdirSync(dir).some(f=>f.startsWith('page.')));
}
for(const mt of R.MONITOR_TOOLS){
  if(!mt.route)continue;
  const dir=path.join(__dirname,'..','app',mt.route.slice(1));
  t('monitor '+mt.key+' route exists',fs.existsSync(dir)&&fs.readdirSync(dir).some(f=>f.startsWith('page.')));
}
let list=[R.makeMonitor('shell')];
for(let i=0;i<10;i++)list=R.addMonitor(list,'notepad');
t('cap 8 monitors',list.length===8);
list=R.setMinimized(list,list[0].id,true);
t('minimized hidden single',!R.visibleMonitors(list,'single',list[0].id,null).some(m=>m.id===list[0].id));
t('stacked shows all open',R.visibleMonitors(list,'stacked',null,null).length===7);
t('max wins',R.visibleMonitors(list,'stacked',null,list[2].id).length===1&&R.visibleMonitors(list,'stacked',null,list[2].id)[0].id===list[2].id);
t('rotate wraps',R.rotateActive(list,list[7].id,1)===list[1].id);
t('remove floor 1',R.removeMonitor([list[1]],list[1].id).length===1);
t('bad tool rejected',R.setMonitorTool(list,list[1].id,'nope')[1].tool===list[1].tool);
t('sanitize junk',R.sanitizeMonitors('x')===null&&R.sanitizeMonitors([{id:'a',tool:'bad',min:1}])[0].tool==='elevator');
console.log(`tools: ${passed} passed, ${failed} failed`);
process.exit(failed?1:0);
