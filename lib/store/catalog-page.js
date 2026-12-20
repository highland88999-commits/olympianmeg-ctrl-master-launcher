// Pure catalog paging/filter helpers for /api/store/products.
export function clampPage(offset,limit){
  const o=Number.isFinite(+offset)?Math.max(0,Math.floor(+offset)):0;
  const l=Number.isFinite(+limit)?Math.min(100,Math.max(1,Math.floor(+limit))):60;
  return {offset:o,limit:l};
}
export function filterCards(cards,{search='',category=''}={}){
  const q=String(search||'').trim().toLowerCase();
  return (cards||[]).filter(c=>c&&(!category||category==='All'||c.category===category)&&
    (!q||String(c.name||'').toLowerCase().includes(q)||String(c.category||'').toLowerCase().includes(q)));
}
export function pageCards(cards,offset,limit){
  const list=cards||[]; const slice=list.slice(offset,offset+limit);
  return {products:slice,total:list.length,hasMore:offset+slice.length<list.length,nextOffset:offset+slice.length};
}
