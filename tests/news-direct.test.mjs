import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateNewsDirection, isNewsEditor, NEWS_OPS } from '../lib/trifold/news-direct.js';
import { canChange, defaultScope } from '../lib/muse-connector/scope.js';

const DEVAN='devan-id', MERLIN='merlin-id';
const reg=(id)=>({user_id:id,...defaultScope(),revoked_at:null});
const thing={kind:'news_program',id:'trifold',ownerId:DEVAN};

describe('news directing scope',()=>{
  it('editor Muse may read and direct own program',()=>{
    assert.equal(canChange({registry:reg(DEVAN),userId:DEVAN,thing,fn:'news.read'}).ok,true);
    assert.equal(canChange({registry:reg(DEVAN),userId:DEVAN,thing,fn:'news.direct'}).ok,true);
  });
  it('another account is refused even with scope',()=>{
    assert.equal(canChange({registry:reg(MERLIN),userId:MERLIN,thing,fn:'news.direct'}).ok,false);
    assert.equal(isNewsEditor(MERLIN,DEVAN),false);
    assert.equal(isNewsEditor(DEVAN,DEVAN),true);
    assert.equal(isNewsEditor(DEVAN,''),false);
  });
  it('old scope without news functions is refused (refresh prompt)',()=>{
    const old=reg(DEVAN); old.functions=old.functions.filter(f=>!f.startsWith('news.'));
    assert.equal(canChange({registry:old,userId:DEVAN,thing,fn:'news.direct'}).reason,'function-out-of-scope');
  });
});
describe('news direction validation',()=>{
  it('ops list is closed',()=>{ assert.deepEqual(NEWS_OPS,['create-edition','edit-edition','generate','publish']);
    assert.equal(validateNewsDirection({op:'delete'}).ok,false); });
  it('publish states first, applies only confirmed',()=>{
    assert.equal(validateNewsDirection({op:'publish',edition_id:'e1'}).needsConfirmation,true);
    assert.equal(validateNewsDirection({op:'publish',edition_id:'e1',confirm:true}).needsConfirmation,undefined);
  });
  it('edit whitelist drops foreign fields and caps text',()=>{
    const v=validateNewsDirection({op:'edit-edition',edition_id:'e1',patch:{newspaper_name:'x'.repeat(300),status:'published',ai_api_key_enc:'no'}});
    assert.equal(v.patch.newspaper_name.length,200);
    assert.equal('status' in v.patch,false); assert.equal('ai_api_key_enc' in v.patch,false);
  });
  it('generate tone validated',()=>{
    assert.equal(validateNewsDirection({op:'generate',edition_id:'e1',tone:'both'}).ok,true);
    assert.equal(validateNewsDirection({op:'generate',edition_id:'e1',tone:'wild'}).ok,false);
  });
});
