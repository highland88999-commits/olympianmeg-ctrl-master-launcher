// @ts-nocheck
/* eslint-disable */
'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { orbitron, rajdhani } from '@/app/fonts';
// Bundled, not CDN: the editor must work even when the CDN is slow or
// blocked, and the Studio must never sit blank waiting on a script.
// Quill is imported DYNAMICALLY inside initEditorAndLogic (below), not
// at the top of this file: its module touches `document` at import
// time, which breaks the server prerender (ReferenceError: document
// is not defined). The CSS import is SSR-safe and stays static.
import 'quill/dist/quill.snow.css';
import mammoth from 'mammoth';
import { supabase } from '@/lib/supabase';
import { needsWalletNudge } from '@/lib/alexandria/wallet-nudge';

// next/font replaces the render-blocking Google Fonts @import (was Orbitron
// 400;700 + Rajdhani 400;600). Variables cascade from .forge-wrapper.

export default function PublisherStudio() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [cloudOffline, setCloudOffline] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);

  useEffect(() => {
    (async () => {
      let session;
      try {
        ({ data: { session } } = await supabase.auth.getSession());
      } catch {
        // No database connection — open the studio with an honest banner.
        // Draft saving and publishing stay disabled until it is set up.
        setCloudOffline(true);
        setMounted(true);
        return;
      }
      if (!session) {
        if (window.top === window.self) router.push('/');
        else document.body.innerHTML = '<div style="color:#fe53bb; text-align:center; padding:50px; font-family:monospace;">UNAUTHORIZED. PLEASE LOG IN AT MASTER HUB.</div>';
        return;
      }
      setMounted(true);

      // Quill and mammoth are bundled imports now (no CDN), so the only
      // wait is for the editor element to exist after the re-render.
      let tries = 0;
      const checkDom = setInterval(() => {
        if (document.getElementById('editor-core')) {
          clearInterval(checkDom);
          initEditorAndLogic(session.user);
        } else if (++tries > 50) {
          // Editor never mounted — say so instead of spinning forever.
          clearInterval(checkDom);
          const el = document.getElementById('save-status');
          if (el) { el.innerText = 'EDITOR DID NOT LOAD — RELOAD THE PAGE'; el.style.color = '#f55'; }
        }
      }, 100);
    })();
  }, [router]);

  function initEditorAndLogic(currentUser) {
    // Quill loads here, on the client after mount — never at module
    // scope (see the import note above).
    import('quill').then(({ default: Quill }) => initWithQuill(Quill, currentUser)).catch(() => {
      const el = document.getElementById('save-status');
      if (el) { el.innerText = 'EDITOR DID NOT LOAD — RELOAD THE PAGE'; el.style.color = '#f55'; }
    });
  }

  function initWithQuill(Quill, currentUser) {
    let currentDraftId = new URLSearchParams(window.location.search).get('id');
    let lastSavedState = "";
    let finalCoverBase64 = null;

    const quill = new Quill('#editor-core', {
        theme: 'snow',
        placeholder: 'Format your manuscript...',
        modules: { toolbar: [ [{ 'header': [1, 2, 3, false] }], ['bold', 'italic', 'underline', 'strike'], [{ 'color': [] }, { 'background': [] }], ['blockquote', 'code-block'], [{ 'list': 'ordered'}, { 'list': 'bullet' }], [{ 'align': [] }], ['clean'] ] }
    });

    const titleInput = document.getElementById('doc-title');
    const authorInput = document.getElementById('input-author');
    const priceInput = document.getElementById('input-price');
    const walletInput = document.getElementById('input-wallet');
    const statusEl = document.getElementById('save-status');

    function getEditorState() { return JSON.stringify({ title: titleInput.value, content: quill.root.innerHTML }); }

    async function loadOrCreateDraft() {
        if (currentDraftId) {
            const { data } = await supabase.from('drafts').select('*').eq('id', currentDraftId).single();
            if (data) {
                titleInput.value = data.title || "";
                authorInput.value = data.author || "";
                priceInput.value = data.price_btc || "";
                walletInput.value = data.wallet_address || "";
                if (data.content) quill.root.innerHTML = data.content;
                if (data.cover_base64) {
                    finalCoverBase64 = data.cover_base64;
                    document.getElementById('cover-preview').style.backgroundImage = `url('${finalCoverBase64}')`;
                    document.getElementById('cover-placeholder-text').style.display = 'none';
                }
                lastSavedState = getEditorState();
            }
        } else {
            // No draft row is created until the author changes something:
            // a fresh visit must not leave an empty row in the drafts table.
            lastSavedState = getEditorState();
        }
    }
    loadOrCreateDraft();
    // Author alias defaults to the user's actual profile name.
    (async () => {
      if (authorInput.value) return;
      let name = currentUser.user_metadata?.display_name || currentUser.user_metadata?.full_name || '';
      try {
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', currentUser.id).single();
        name = prof?.alias || prof?.display_name || prof?.username || name;
      } catch {}
      if (name && !authorInput.value) authorInput.value = name;
    })();

    async function saveDraft() {
        const currentState = getEditorState();
        if (currentState === lastSavedState) return;
        statusEl.innerText = "SAVING..."; statusEl.style.color = "var(--neon-gold)";
        if (!currentDraftId) {
            // First real change: create the draft row now, with the
            // content already typed, instead of an empty row on entry.
            const { data, error } = await supabase.from('drafts').insert([{
                author_id: currentUser.id, title: titleInput.value, author: authorInput.value,
                price_btc: priceInput.value, wallet_address: walletInput.value,
                content: quill.root.innerHTML, cover_base64: finalCoverBase64
            }]).select();
            if (error || !data || data.length === 0) {
                statusEl.innerText = "COULD NOT SAVE — CHECK CONNECTION"; statusEl.style.color = "#f55";
                return;
            }
            currentDraftId = data[0].id;
            window.history.replaceState({}, '', `?id=${currentDraftId}`);
            lastSavedState = currentState; statusEl.innerText = "ALL CHANGES SAVED"; statusEl.style.color = "#0f0";
            return;
        }
        const { error } = await supabase.from('drafts').update({
            title: titleInput.value, author: authorInput.value, price_btc: priceInput.value,
            wallet_address: walletInput.value, content: quill.root.innerHTML, cover_base64: finalCoverBase64
        }).eq('id', currentDraftId);
        if (!error) { lastSavedState = currentState; statusEl.innerText = "ALL CHANGES SAVED"; statusEl.style.color = "#0f0"; }
        else { statusEl.innerText = "COULD NOT SAVE — CHECK CONNECTION"; statusEl.style.color = "#f55"; }
    }
    setInterval(saveDraft, 5000);

    document.getElementById('file-parser').addEventListener('change', function(e) {
        const file = e.target.files[0]; if (!file) return;
        const reader = new FileReader();
        if (file.name.endsWith('.docx')) {
            reader.onload = ev => mammoth.convertToHtml({ arrayBuffer: ev.target.result }).then(res => { quill.root.innerHTML = res.value; saveDraft(); });
            reader.readAsArrayBuffer(file);
        } else {
            reader.onload = ev => { quill.root.innerHTML = ev.target.result.split('\n').map(l => `<p>${l}</p>`).join(''); saveDraft(); };
            reader.readAsText(file);
        }
    });

    window.addEventListener('message', async (event) => {
        if (event.data && event.data.type === 'COVER_EXPORT') {
            finalCoverBase64 = event.data.image;
            document.getElementById('cover-preview').style.backgroundImage = `url('${finalCoverBase64}')`;
            document.getElementById('cover-placeholder-text').style.display = 'none';
            document.getElementById('app-modal').classList.add('hidden');
            await saveDraft();
        }
    });

    document.getElementById('initBtn').onclick = async () => {
        await saveDraft();
        const htmlContent = quill.root.innerHTML;
        if(!titleInput.value || !authorInput.value || htmlContent === '<p><br></p>' || quill.getText().trim() === '') return alert("Title, Author, and Content are required.");

        // Priced book, no payout address: ask once, gently — publishing is
        // never blocked. Cancel returns to the editor (the draft was already
        // saved above); confirm proceeds exactly as before.
        if (needsWalletNudge(priceInput.value, walletInput.value)) {
            const ok = confirm("Priced books pay 97% to your Olympus wallet (Olympus 3% + $1 transaction fee). No settlement address is needed for wallet payout. Publish?");
            if (!ok) return;
        }

        document.getElementById('terminal-overlay').style.display = 'flex';
        let coverUrl = null;
        if (finalCoverBase64) {
            try {
                const response = await fetch(finalCoverBase64);
                const blob = await response.blob();
                const fileName = `cover_${Date.now()}.png`;
                const { error: upErr } = await supabase.storage.from('covers').upload(fileName, blob, { contentType: 'image/png' });
                if (upErr) throw upErr;
                const { data: pubData } = supabase.storage.from('covers').getPublicUrl(fileName);
                coverUrl = pubData.publicUrl;
            } catch (e) {
                // Cover failed: stop here and say so, instead of leaving
                // the overlay up and the author guessing.
                document.getElementById('terminal-overlay').style.display = 'none';
                return alert("The cover could not be uploaded. Your book was not published — check your connection and try again.");
            }
        }

        const payload = {
            publisher_id: currentUser.id, title: titleInput.value, author: authorInput.value,
            price_btc: priceInput.value, wallet_address: walletInput.value, content: htmlContent,
            cover_url: coverUrl, shape: document.getElementById('input-shape').value,
            glow_class: document.getElementById('input-glow').value, hex_color: document.getElementById('input-hex').value
        };
        const { error: mintErr } = await supabase.from('manuscripts').insert([payload]);
        if (mintErr) {
            // Never show SUCCESS for a failed insert.
            document.getElementById('terminal-overlay').style.display = 'none';
            return alert("Publishing failed — your book was not saved. Check your connection and try again.");
        }
        document.getElementById('term-text').innerHTML = `> Done. Your book is now in the Alexandria library.<br><span style="color:#0f0;">Readers can find it, read it, and save it to their shelf.</span><br><br><a href="/alexandria" onclick="if(window.parent&&window.parent.scrollToPage){event.preventDefault();window.parent.scrollToPage('library');}" style="color:var(--neon-cyan);">Open the Library &rarr;</a>`;
    };
  }

  if (!mounted) return <div style={{background: '#050508', width: '100vw', height: '100dvh'}}></div>;

  return (
    <>
      <style>{`
        .forge-wrapper { --bg-obsidian: #050508; --panel-bg: rgba(12, 12, 18, 0.95); --neon-cyan: #00f2ff; --neon-magenta: #fe53bb; --neon-gold: #FFD700; background-color: var(--bg-obsidian); color: #fff; display: flex; flex-direction: column; min-height: 100dvh; overflow-y: auto; font-family: var(--font-rajdhani), sans-serif; }
        .forge-wrapper::before { content: ""; position: fixed; inset: 0; background-image: linear-gradient(rgba(8, 247, 254, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(8, 247, 254, 0.03) 1px, transparent 1px); background-size: 40px 40px; z-index: -1; pointer-events: none; }
        .forge-wrapper > header { background: rgba(5, 5, 8, 0.95); border-bottom: 1px solid rgba(8, 247, 254, 0.3); padding: 15px 25px; display: flex; justify-content: space-between; align-items: center; z-index: 100; }
        .forge-wrapper .logo { font-family: var(--font-orbitron), sans-serif; font-size: 1.5rem; color: var(--neon-cyan); text-transform: uppercase; letter-spacing: 2px; }
        .doc-title-input { background: transparent; border: none; border-bottom: 1px dashed #444; color: #fff; font-family: var(--font-orbitron), sans-serif; font-size: 1.2rem; text-align: center; width: 300px; outline:none; }
        .status-indicator { font-family: monospace; font-size: 0.8rem; color: #888; }
        .video-hero { position: relative; width: 100%; height: 15vh; min-height: 120px; display: flex; justify-content: center; align-items: center; border-bottom: 1px solid rgba(255, 215, 0, 0.3); overflow: hidden; flex-shrink: 0; }
        .hero-video { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 100%; height: 100%; object-fit: cover; opacity: 0.6; z-index: 2; }
        .workspace { display: flex; flex-grow: 1; min-height: 0; overflow: hidden; position: relative; z-index: 10; }
        .sidebar { width: min(380px, 92vw); flex: none; padding: 1.5rem; background-image: linear-gradient(rgba(12,12,18,0.92),rgba(12,12,18,0.96)), url('/textures/alexandria/studio-panel.jpg'); background-size: cover; height: 100%; overflow-y: auto; overflow-x: hidden; box-sizing: border-box; transition: margin-left .3s ease; } .sidebar.collapsed { margin-left: calc(-1 * min(380px, 92vw)); } .panel-toggle { flex: none; align-self: flex-start; margin: .75rem 0 0 .75rem; width: 48px; height: 48px; border-radius: 50%; border: 1px solid var(--neon-cyan); color: var(--neon-cyan); background-image: linear-gradient(rgba(5,5,8,0.85),rgba(5,5,8,0.9)), url('/textures/alexandria/button-wrap.jpg'); background-size: cover; cursor: pointer; font-size: 1.1rem; z-index: 30; } border-right: 1px solid rgba(8, 247, 254, 0.2); }
        .forge-section { background-image: linear-gradient(rgba(5,5,8,0.86),rgba(5,5,8,0.92)), url('/textures/alexandria/section-panel.jpg'); background-size: cover; border: 1px solid rgba(8, 247, 254, 0.15); border-radius: 6px; padding: 1.2rem; margin-bottom: 1.5rem; box-shadow: inset 0 0 15px rgba(0,0,0,0.5); }
        .section-title { background-image: linear-gradient(180deg,#bffcff,#00f2ff 55%,#0a7d8c), url('/textures/alexandria/letter-wrap.jpg'); background-size: cover; -webkit-background-clip: text; background-clip: text; color: transparent; font-family: var(--font-orbitron), sans-serif; font-size: 0.9rem; color: var(--neon-cyan); margin-bottom: 1rem; border-bottom: 1px solid rgba(8,247,254,0.2); padding-bottom: 5px; }
        .form-group { margin-bottom: 1rem; }
        .form-group label { display: block; font-size: 0.7rem; text-transform: uppercase; color: #888; margin-bottom: 0.4rem; font-family: monospace; }
        .form-group input, .form-group select, .form-group textarea { width: 100%; background: #000; border: 1px solid #333; padding: 0.7rem; color: #fff; border-radius: 4px; font-size: 0.9rem; font-family: inherit; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem; }
        .parser-box { border: 1px dashed var(--neon-cyan); padding: 1.5rem; text-align: center; border-radius: 4px; cursor: pointer; background: rgba(8,247,254,0.05); }
        .cover-preview-box { width: 100%; aspect-ratio: 2/3; border: 1px dashed #444; border-radius: 4px; display: flex; justify-content: center; align-items: center; text-align: center; color: #555; background-size: cover; background-position: center; font-family: monospace; cursor: pointer; }
        .action-btn { background-image: linear-gradient(rgba(40,30,0,0.82),rgba(20,14,0,0.9)), url('/textures/alexandria/mint-button.jpg'); background-size: cover; border: 1px solid var(--neon-gold); color: var(--neon-gold); padding: 1rem .6rem; width: 100%; max-width: 100%; box-sizing: border-box; font-size: clamp(.82rem, 4vw, 1rem); font-weight: bold; cursor: pointer; font-family: var(--font-orbitron), sans-serif; letter-spacing: 1px; white-space: normal; overflow-wrap: anywhere; line-height: 1.35; border-radius: 8px; }
        .editor-container { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; padding: 1.5rem; box-sizing: border-box; } @media (max-width: 720px) { .workspace { flex-direction: column; overflow-y: auto; } .sidebar { width: 100%; max-height: 62dvh; height: auto; border-right: none; border-bottom: 1px solid rgba(8,247,254,0.2); transition: max-height .3s ease, padding .3s ease; } .sidebar.collapsed { margin-left: 0; max-height: 0; padding-top: 0; padding-bottom: 0; overflow: hidden; border-bottom: none; } .editor-container { min-height: 55dvh; padding: 1rem; } .doc-title-input { width: min(300px, 42vw); } .forge-wrapper > header { flex-wrap: wrap; gap: 8px; padding: 12px 14px; } .grid-2 { grid-template-columns: 1fr; } }
        .editor-wrapper { background: #0a0a0c; border: 1px solid rgba(8, 247, 254, 0.2); border-radius: 6px; flex-grow: 1; display: flex; flex-direction: column; overflow: hidden; }
        .ql-toolbar.ql-snow { background: #111; border: none !important; border-bottom: 1px solid rgba(8, 247, 254, 0.2) !important; padding: 12px !important; }
        .ql-container.ql-snow { border: none !important; flex-grow: 1; font-family: var(--font-rajdhani), sans-serif; font-size: 1.15rem; color: #fff; background: rgba(0,0,0,0.4); }
        .ql-snow .ql-stroke { stroke: var(--neon-cyan) !important; }
        .ql-snow .ql-fill { fill: var(--neon-cyan) !important; }
        .ql-snow .ql-picker { color: var(--neon-cyan) !important; }
        .floating-action-btn { position: fixed; bottom: 50px; right: 25px; width: 55px; height: 55px; border-radius: 50%; background: var(--bg-obsidian); border: 2px solid var(--neon-cyan); color: var(--neon-cyan); font-size: 1.5rem; cursor: pointer; z-index: 10000; }
        .app-modal { position: fixed; top: 2%; left: 2%; width: 96%; height: 88%; background: #050508; border: 1px solid var(--neon-cyan); z-index: 10001; display: flex; flex-direction: column; }
        .app-modal.hidden { opacity: 0; pointer-events: none; }
        #app-iframe { flex-grow: 1; width: 100%; border: none; background: #000; }
        #terminal-overlay { position: fixed; inset:0; background: rgba(0,0,0,0.95); z-index: 15000; display: none; flex-direction: column; justify-content: center; align-items: center; color: var(--neon-gold); font-family: monospace; }
      `}</style>

      <div className={`forge-wrapper ${orbitron.variable} ${rajdhani.variable}`}>
        <header>
            <a href="/alexandria" onClick={(e) => { if (window.parent && window.parent.scrollToPage) { e.preventDefault(); window.parent.scrollToPage('library'); } }} style={{color:'var(--neon-cyan)', fontFamily:'var(--font-orbitron), sans-serif', fontSize:'0.85rem', letterSpacing:'2px', textDecoration:'none', whiteSpace:'nowrap'}}>← LIBRARY</a>
            <div className="logo">Forge</div>
            <input type="text" id="doc-title" className="doc-title-input" placeholder="UNTITLED DRAFT" />
            <div className="status-indicator" id="save-status">AWAITING INPUT</div>
        </header>

        {cloudOffline && (
          <div style={{margin:'12px 24px 0', padding:'12px 16px', border:'1px solid #eab308', background:'rgba(234,179,8,0.08)', color:'#fde68a', fontFamily:'monospace', fontSize:'0.85rem', lineHeight:'1.6'}}>
            Cloud features are offline — this page needs the database connection. Draft saving, cloud sync, and publishing are unavailable until it's set up.
          </div>
        )}

        <div className="video-hero">
            <video src="/assets/publisher-studio/golden-rings.mp4" autoPlay loop muted playsInline className="hero-video"></video>
            <div style={{position:'absolute', inset:0, background:'linear-gradient(to bottom, rgba(5,5,8,0.2) 0%, #050508 100%)', zIndex:3}}></div>
        </div>

        <div className="workspace">
            <button type="button" className="panel-toggle" aria-expanded={panelOpen} aria-label={panelOpen ? 'Collapse studio panel' : 'Expand studio panel'} onClick={() => setPanelOpen(v => !v)}>{panelOpen ? '‹' : '›'}</button>
            <div className={panelOpen ? 'sidebar' : 'sidebar collapsed'} aria-hidden={!panelOpen}>
              <div className="forge-section">
                  <div className="section-title">1. CORE MATRIX</div>
                  <div className="grid-2">
                    <div className="form-group"><label>Author Alias</label><input type="text" id="input-author" placeholder="Merlin Ambros" /></div>
                    <div className="form-group"><label>List Price (USD, blank = Free)</label><input type="text" inputMode="decimal" id="input-price" placeholder="$0.00" /><div style={{fontFamily:'monospace',fontSize:'0.72rem',color:'#9fb7bd',lineHeight:1.5,marginTop:'0.35rem'}}>You keep 97% · Olympus 3% + $1 transaction fee · paid to your Olympus wallet</div></div>
                  </div>
                  <div className="form-group"><label>Settlement Address (optional)</label><input type="text" id="input-wallet" placeholder="Optional — wallet payout is default" /></div>
              </div>

              <div className="forge-section">
                  <div className="section-title">2. DATA SLATE PARSER</div>
                  <div className="form-group">
                      <label>Upload .docx or .txt</label>
                      <input type="file" id="file-parser" accept=".txt, .docx" style={{display:'none'}} />
                      <div className="parser-box" onClick={() => document.getElementById('file-parser').click()}>
                          <span id="parser-status" style={{fontFamily:'monospace', color:'var(--neon-cyan)'}}>CLICK TO INJECT RAW FILE</span>
                      </div>
                  </div>
              </div>

              <div className="forge-section">
                  <div className="section-title">3. OMNI-GEOMETRIC ENGINE</div>
                  <div className="form-group">
                      <div className="cover-preview-box" id="cover-preview" onClick={() => document.getElementById('app-modal').classList.remove('hidden')}>
                          <span id="cover-placeholder-text">NO COVER DETECTED<br/><br/>Click to launch<br/>Geometry Engine</span>
                      </div>
                  </div>
                  <div className="grid-2">
                      <div className="form-group">
                          <label>Library Geometry</label>
                          <select id="input-shape">
                              <option value="cube">Cube</option><option value="sphere">Sphere</option>
                              <option value="torus">Torus</option><option value="knot">Torus Knot</option>
                              <option value="icosahedron">Icosahedron</option><option value="cylinder">Cylinder</option>
                          </select>
                      </div>
                      <div className="form-group">
                          <label>Library Aura</label>
                          <select id="input-glow">
                              <option value="glow-blue">Neon Cyan</option><option value="glow-gold">Obsidian Gold</option><option value="glow-neon">Cyber Magenta</option>
                          </select>
                      </div>
                  </div>
                  <div className="form-group">
                      <label>Geometry Hex</label>
                      <input type="color" id="input-hex" defaultValue="#00f2ff" style={{height:'40px', padding:'0.2rem'}} />
                  </div>
              </div>

              <div className="forge-section" style={{borderColor: 'var(--neon-gold)', background: 'rgba(255,215,0,0.05)'}}>
                  <div className="section-title" style={{color: 'var(--neon-gold)'}}>4. THE SYNTHESIZER</div>
                  <button className="action-btn" id="initBtn">Publish to Alexandria</button>
              </div>
            </div>

            <div className="editor-container">
                <div className="editor-wrapper">
                    {/* Empty on purpose: the old sample text ("Chapter 1:
                        Genesis") was publishable as-is, so a book could go
                        live with no words of its own in it. Quill's
                        placeholder shows ghost text until the author types. */}
                    <div id="editor-core"></div>
                </div>
            </div>
        </div>

        <button className="floating-action-btn" onClick={() => document.getElementById('app-modal').classList.remove('hidden')}>💠</button>

        <div id="app-modal" className="app-modal hidden">
          <div style={{display:'flex', justifyContent:'space-between', padding:'12px 20px', background:'#111', color:'var(--neon-cyan)', fontFamily:'var(--font-orbitron), sans-serif', fontWeight:'bold', borderBottom:'1px solid rgba(8,247,254,0.3)'}}>
            <span>OMNI-GEOMETRIC ENGINE</span>
            <button onClick={() => document.getElementById('app-modal').classList.add('hidden')} style={{background:'none', border:'none', color:'#fe53bb', fontSize:'1.5rem', cursor:'pointer'}}>✖</button>
          </div>
          <iframe id="app-iframe" src="/geometry-engine" style={{flexGrow:1, width:'100%', border:'none', background:'#000'}}></iframe>
        </div>

        <div id="terminal-overlay"><div id="term-text" style={{maxWidth:'600px', textAlign:'left', lineHeight:'1.6'}}></div></div>
        {/* Safari bottom-bar clearance: blank space under the editor shell */}
        <div aria-hidden="true" className="player-clear" />
      </div>
    </>
  );
}


