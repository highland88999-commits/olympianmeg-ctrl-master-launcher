'use client';
// KillCam — the poacher hunt tape. SIMULATED on this device until
// multiplayer enforcement is live; labelled on the tape itself.
// Record saves the tape as a video file where the browser allows it.
import { useEffect, useRef, useState } from 'react';
import OrbButton from '@/components/world/OrbButton';

export default function KillCam({ accent = '#d4af37' }) {
  const canvasRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [recState, setRecState] = useState('idle'); // idle | recording | ready
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const startRef = useRef(performance.now());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    const draw = () => {
      const t = (performance.now() - startRef.current) / 1000;
      const W = canvas.width; const H = canvas.height;
      ctx.fillStyle = '#0a0505'; ctx.fillRect(0, 0, W, H);
      // rain
      ctx.strokeStyle = 'rgba(160,190,255,0.25)'; ctx.lineWidth = 1;
      for (let i = 0; i < 70; i++) {
        const x = ((i * 53 + t * 220) % W); const y = ((i * 97 + t * 420) % H);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 14); ctx.stroke();
      }
      // street + neon
      ctx.fillStyle = '#160808'; ctx.fillRect(0, H * 0.72, W, H * 0.28);
      ctx.fillStyle = 'rgba(255,42,30,0.8)'; ctx.fillRect(W * 0.06, H * 0.2, 6, H * 0.4);
      ctx.fillStyle = 'rgba(0,255,204,0.7)'; ctx.fillRect(W * 0.9, H * 0.16, 6, H * 0.44);
      // poacher running (loop 12s: run 0-7, drone dive 7-9, lake 9-12)
      const phase = t % 12;
      const px = W * (0.12 + Math.min(phase, 7) / 7 * 0.55);
      const py = H * 0.72;
      ctx.fillStyle = '#f5f0e6';
      ctx.beginPath(); ctx.arc(px, py - 44, 8, 0, 7); ctx.fill();
      ctx.fillRect(px - 4, py - 38, 8, 30);
      const stride = Math.sin(t * 11) * 14;
      ctx.strokeStyle = '#f5f0e6'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(px, py - 10); ctx.lineTo(px + stride, py + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, py - 10); ctx.lineTo(px - stride, py + 8); ctx.stroke();
      // murder drone
      const dive = phase < 7 ? 0 : Math.min((phase - 7) / 2, 1);
      const dx = W * 0.85 - dive * (W * 0.85 - px);
      const dy = H * 0.18 + dive * (py - 60 - H * 0.18);
      ctx.fillStyle = '#1a1a1a'; ctx.strokeStyle = accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(dx, dy, 26, 12, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff2a1e'; ctx.beginPath(); ctx.arc(dx, dy, 5, 0, 7); ctx.fill();
      if (phase >= 9) {
        ctx.fillStyle = 'rgba(255,90,20,0.85)';
        ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('LAKE OF FIRE', W / 2, H * 0.4);
      }
      // HUD: REC + clock + simulated label, burned into the tape
      if (Math.floor(t * 2) % 2 === 0) {
        ctx.fillStyle = '#ff2a1e'; ctx.beginPath(); ctx.arc(22, 24, 7, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#fff'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left';
      ctx.fillText('REC  KILL CAM', 38, 30);
      ctx.textAlign = 'right';
      ctx.fillText(`T+${phase.toFixed(1)}s`, W - 14, 30);
      ctx.font = '12px monospace'; ctx.fillStyle = '#ffd97a';
      ctx.fillText('SIMULATED — multiplayer not live', W - 14, H - 12);
      if (playing) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [playing, accent]);

  const toggleRecord = () => {
    if (recState === 'ready') {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'sentinel-kill-cam.webm';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      chunksRef.current = []; setRecState('idle');
      return;
    }
    if (recState === 'recording') { recorderRef.current?.stop(); setRecState('ready'); return; }
    const canvas = canvasRef.current;
    if (!canvas || !('MediaRecorder' in window) || !canvas.captureStream) return;
    try {
      const rec = new MediaRecorder(canvas.captureStream(30));
      rec.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
      recorderRef.current = rec; chunksRef.current = [];
      rec.start(); setRecState('recording');
      setTimeout(() => { if (rec.state === 'recording') { rec.stop(); setRecState('ready'); } }, 12000);
    } catch { /* recording unsupported — tape still plays */ }
  };

  return (
    <div>
      <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255,42,30,0.55)', background: '#000' }}>
        <canvas ref={canvasRef} width={640} height={360}
          style={{ display: 'block', width: '100%', height: 'auto' }}
          aria-label="Simulated kill cam: a murder drone hunts a poacher through rainy neon streets to the Lake of Fire" />
      </div>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
        <OrbButton ariaLabel={playing ? 'Pause the kill cam tape' : 'Play the kill cam tape'}
          title={playing ? 'Pause tape' : 'Play tape'} active={playing} accent={accent}
          onClick={() => { startRef.current = performance.now(); setPlaying(!playing); }}>
          {playing ? 'Pause' : 'Play'}
        </OrbButton>
        <OrbButton ariaLabel="Record the kill cam tape" title="Record tape" accent={accent} onClick={toggleRecord}>
          {recState === 'idle' ? 'Record' : recState === 'recording' ? 'Stop' : 'Save'}
        </OrbButton>
      </div>
    </div>
  );
}
