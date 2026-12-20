// GET /api/store/products?offset=0&limit=60[&search=&category=]
// Fast first page (Dec 19 hang fix): cold cache fetches ONE Printful
// page and kicks the full harvest in background; warm cache serves
// slices/search/category instantly, stale-serve while refreshing.
// Response: {configured,products,total,hasMore,nextOffset,cached,checkoutReady}
// or honest {configured:false,products:[],notice} — never fake products.
import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { getCatalogPage, peekCatalog, isPrintfulConfigured, noticeForError } from '@/lib/store-printful';
import { clampPage, filterCards, pageCards } from '@/lib/store/catalog-page';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export const GET = apiGuard(async function GET(req) {
  if (!isPrintfulConfigured()) {
    return NextResponse.json({ configured:false, products:[], total:0, hasMore:false,
      notice:'The store is not connected yet. Check back soon.' });
  }
  const q = req.nextUrl.searchParams;
  const { offset, limit } = clampPage(q.get('offset'), q.get('limit'));
  const search = (q.get('search')||'').slice(0,80);
  const category = (q.get('category')||'').slice(0,60);
  const checkoutReady = !!process.env.STRIPE_SECRET_KEY;
  try {
    const warm = peekCatalog();
    if (warm && (search || category)) {
      const page = pageCards(filterCards(warm,{search,category}), offset, limit);
      return NextResponse.json({ configured:true, checkoutReady, cached:true, ...page,
        products: page.products.map(p=>({...p,checkoutReady})) });
    }
    if ((search || category) && !warm) {
      // Cold + filter: first page only, honest note; full search lands
      // once the harvest cache warms (seconds-minutes, background).
      const page = await getCatalogPage(0, 100);
      const filtered = filterCards(page.products,{search,category});
      return NextResponse.json({ configured:true, checkoutReady, cached:false,
        products: filtered.slice(offset,offset+limit).map(p=>({...p,checkoutReady})),
        total:null, hasMore:page.hasMore, nextOffset:page.nextOffset,
        notice:'Still loading the full store — search covers what has loaded so far.' });
    }
    const page = await getCatalogPage(offset, limit);
    return NextResponse.json({ configured:true, checkoutReady, ...page,
      products: page.products.map(p=>({...p,checkoutReady})) });
  } catch (err) {
    return NextResponse.json({ configured:false, products:[], total:0, hasMore:false,
      notice: noticeForError(err && err.status) }, { status:502 });
  }
});
