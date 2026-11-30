'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

/* ---------- helpers ---------- */
function useTypewriter(text, speed = 45, active = true) {
  const [out, setOut] = useState('');
  useEffect(() => {
    if (!active) return;
    setOut('');
    let i = 0;
    const t = setInterval(() => {
      i += 1;
      setOut(text.slice(0, i));
      if (i >= text.length) clearInterval(t);
    }, speed);
    return () => clearInterval(t);
  }, [text, speed, active]);
  return { out, done: out.length >= text.length };
}

function burst() {
  const c = document.createElement('canvas');
  c.className = 'confetti';
  c.width = window.innerWidth;
  c.height = window.innerHeight;
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const glyphs = ['💗', '💖', '🎉', '✨', '🎂', '❤️'];
  const parts = Array.from({ length: 110 }, () => ({
    x: c.width / 2 + (Math.random() - 0.5) * 120,
    y: c.height * 0.7,
    vx: (Math.random() - 0.5) * 16,
    vy: -Math.random() * 18 - 6,
    s: 14 + Math.random() * 18,
    g: glyphs[Math.floor(Math.random() * glyphs.length)],
    r: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.2,
  }));
  let frames = 0;
  (function tick() {
    ctx.clearRect(0, 0, c.width, c.height);
    parts.forEach((p) => {
      p.vy += 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.font = `${p.s}px serif`;
      ctx.fillText(p.g, 0, 0);
      ctx.restore();
    });
    if (++frames < 220) requestAnimationFrame(tick);
    else c.remove();
  })();
}

function Fireflies() {
  const [dots, setDots] = useState([]);
  useEffect(() => {
    setDots(
      Array.from({ length: 36 }, () => ({
        left: Math.random() * 100,
        dur: 7 + Math.random() * 8,
        delay: -Math.random() * 12,
        size: 2 + Math.random() * 3,
      }))
    );
  }, []);
  return (
    <div className="fireflies" aria-hidden>
      {dots.map((d, i) => (
        <span
          key={i}
          className="firefly"
          style={{ left: `${d.left}%`, animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s`, width: d.size, height: d.size }}
        />
      ))}
    </div>
  );
}

function Avatar({ src, onClick }) {
  return (
    <div className="avatar" onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined}>
      {src ? <img src={src} alt="" /> : '💗'}
    </div>
  );
}

/* ---------- screens ---------- */
function Lock({ info, onUnlock }) {
  const [code, setCode] = useState('');
  const [bad, setBad] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const busy = useRef(false);
  const len = info.codeLength || 4;

  const press = useCallback(
    (d) => {
      if (busy.current) return;
      setCode((c) => (c.length < len ? c + d : c));
    },
    [len]
  );

  useEffect(() => {
    if (code.length !== len || busy.current) return;
    busy.current = true;
    fetch('/api/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) })
      .then(async (r) => {
        if (r.ok) onUnlock(await r.json());
        else throw new Error('bad');
      })
      .catch(() => {
        setBad(true);
        setTimeout(() => {
          setBad(false);
          setCode('');
          busy.current = false;
        }, 650);
      });
  }, [code, len, onUnlock]);

  useEffect(() => {
    const h = (e) => {
      if (/^\d$/.test(e.key)) press(e.key);
      if (e.key === 'Backspace') setCode((c) => c.slice(0, -1));
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [press]);

  return (
    <div className="screen">
      <div className="lock">
        <Avatar src={info.profileUrl} onClick={() => setShowHint((s) => !s)} />
        <h1>LOCKED</h1>
        <p className={`hint ${showHint ? 'show' : ''}`}>{showHint ? info.hint : 'Hint – tap the picture to know the passkey!'}</p>
        <div className={`dots ${bad ? 'shake' : ''}`}>
          {Array.from({ length: len }, (_, i) => (
            <i key={i} className={i < code.length ? 'on' : ''} />
          ))}
        </div>
        <div className="keys">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button key={d} onClick={() => press(d)}>{d}</button>
          ))}
          <button onClick={() => setCode((c) => c.slice(0, -1))} aria-label="Delete">⌫</button>
          <button onClick={() => press('0')}>0</button>
        </div>
      </div>
    </div>
  );
}

function Intro({ data, onNext }) {
  const { out, done } = useTypewriter(data.title, 70);
  return (
    <div className="screen intro">
      <Avatar src={data.profileUrl} />
      <h2>{out}</h2>
      <p style={{ opacity: done ? 1 : 0, transition: 'opacity 1s' }}>{data.subtitle}</p>
      <button className="btn" style={{ opacity: done ? 1 : 0, pointerEvents: done ? 'auto' : 'none', transition: 'opacity 1s' }} onClick={onNext}>
        Our memories ✦
      </button>
    </div>
  );
}

function Gallery({ photos, onNext }) {
  const rail = useRef(null);

  const update = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    const mid = el.getBoundingClientRect().left + el.clientWidth / 2;
    el.querySelectorAll('.slide').forEach((s) => {
      const r = s.getBoundingClientRect();
      const d = Math.min(Math.abs(r.left + r.width / 2 - mid) / (r.width * 1.1), 1);
      s.style.transform = `scale(${1 - d * 0.16}) rotateY(${(r.left + r.width / 2 < mid ? 1 : -1) * d * 14}deg)`;
      s.style.opacity = String(1 - d * 0.45);
    });
  }, []);

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [update, photos]);

  const go = (dir) => {
    const el = rail.current;
    el.scrollBy({ left: dir * (el.querySelector('.slide').offsetWidth + 18), behavior: 'smooth' });
  };

  return (
    <div className="screen" style={{ textAlign: 'center' }}>
      <h2 className="gallery-title">Special Memories</h2>
      <div className="rule" />
      <p className="gallery-sub">Swipe for more ✦</p>
      <div className="rail-wrap">
        <button className="arrow l" onClick={() => go(-1)} aria-label="Previous">‹</button>
        <div className="rail" ref={rail} onScroll={update}>
          {photos.length === 0 && [0, 1, 2].map((i) => <div key={i} className="slide empty">💗</div>)}
          {photos.map((src, i) => (
            <div className="slide" key={i}>
              <img src={src} alt={`Memory ${i + 1}`} loading={i < 3 ? 'eager' : 'lazy'} draggable={false} />
            </div>
          ))}
        </div>
        <button className="arrow r" onClick={() => go(1)} aria-label="Next">›</button>
      </div>
      <button className="btn" style={{ marginTop: 6 }} onClick={onNext}>✉ Message</button>
    </div>
  );
}

function Message({ data, onClose, onRestart }) {
  const { out, done } = useTypewriter(data.message, 38);
  const box = useRef(null);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [out]);
  return (
    <div className="overlay">
      <div className="modal">
        <h3>{data.messageTitle} ✨</h3>
        <small>From my heart to yours</small>
        <button className="x" onClick={onClose} aria-label="Close">✕</button>
        <div className="letter" ref={box}>
          {out}
          {!done && <span className="caret" />}
        </div>
        <div className="row">
          <button onClick={burst}>Celebrate ✨</button>
          <button onClick={onRestart}>Restart ↺</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- app ---------- */
export default function Home() {
  const [info, setInfo] = useState(null);
  const [data, setData] = useState(null);
  const [step, setStep] = useState('lock'); // lock | intro | gallery
  const [msg, setMsg] = useState(false);

  useEffect(() => {
    fetch('/api/public', { cache: 'no-store' }).then((r) => r.json()).then(setInfo).catch(() => setInfo({ codeLength: 4, hint: '' }));
  }, []);

  const unlock = useCallback((d) => {
    setData(d);
    setStep('intro');
  }, []);

  return (
    <main className="stage">
      <Fireflies />
      {!info && <div className="screen" style={{ fontSize: 40 }}>💗</div>}
      {info && step === 'lock' && <Lock info={info} onUnlock={unlock} />}
      {data && step === 'intro' && <Intro data={data} onNext={() => setStep('gallery')} />}
      {data && step === 'gallery' && <Gallery photos={data.photos} onNext={() => setMsg(true)} />}
      {data && msg && (
        <Message
          data={data}
          onClose={() => setMsg(false)}
          onRestart={() => {
            setMsg(false);
            setStep('intro');
          }}
        />
      )}
    </main>
  );
}
