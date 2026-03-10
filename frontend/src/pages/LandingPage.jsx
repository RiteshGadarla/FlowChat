import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

function useScrollY() {
  const [y, setY] = useState(0);
  useEffect(() => {
    const h = () => setY(window.scrollY);
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);
  return y;
}

function Counter({ to, suffix = "" }) {
  const [val, setVal] = useState(0);
  const ref = useRef();
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        let start = 0;
        const step = () => {
          start += Math.ceil(to / 60);
          if (start >= to) { setVal(to); return; }
          setVal(start);
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        obs.disconnect();
      }
    });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [to]);
  return <span ref={ref}>{val.toLocaleString()}{suffix}</span>;
}

function Sparkline({ data, color = "#a78bfa", predict = false }) {
  const W = 200, H = 60;
  const min = Math.min(...data), max = Math.max(...data);
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * W;
    const y = H - ((v - min) / (max - min || 1)) * H * 0.8 - H * 0.1;
    return `${x},${y}`;
  }).join(" ");
  const splitAt = predict ? Math.floor(data.length * 0.65) : data.length;
  const solidPts = data.slice(0, splitAt).map((v, i) => {
    const x = (i / (data.length - 1)) * W;
    const y = H - ((v - min) / (max - min || 1)) * H * 0.8 - H * 0.1;
    return `${x},${y}`;
  }).join(" ");
  const dashPts = data.slice(splitAt - 1).map((v, i) => {
    const x = ((i + splitAt - 1) / (data.length - 1)) * W;
    const y = H - ((v - min) / (max - min || 1)) * H * 0.8 - H * 0.1;
    return `${x},${y}`;
  }).join(" ");
  const gradId = `sg-${color.replace("#", "")}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${H} ${pts} ${W},${H}`} fill={`url(#${gradId})`} />
      {predict ? (
        <>
          <polyline points={solidPts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <polyline points={dashPts} fill="none" stroke={color} strokeWidth="2" strokeDasharray="4 3" strokeLinecap="round" opacity="0.7" />
        </>
      ) : (
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

function BarChart({ bars }) {
  const max = Math.max(...bars.map(b => b.v));
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 70, padding: "0 4px" }}>
      {bars.map((b, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <div style={{
            width: "100%",
            background: b.color || "#7c3aed",
            borderRadius: "4px 4px 0 0",
            height: `${(b.v / max) * 100}%`,
            opacity: 0.85,
            transition: "height 1s ease",
            minHeight: 4,
          }} />
          <span style={{ fontSize: 9, color: "#94a3b8", whiteSpace: "nowrap", fontFamily: "'JetBrains Mono', monospace" }}>{b.l}</span>
        </div>
      ))}
    </div>
  );
}

function Donut({ segments }) {
  const total = segments.reduce((a, s) => a + s.v, 0);
  let acc = 0;
  const r = 28, cx = 36, cy = 36, stroke = 10;
  const circ = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 72 72" style={{ width: 72, height: 72, flexShrink: 0 }}>
      {segments.map((s, i) => {
        const pct = s.v / total;
        const offset = circ * (1 - acc - pct);
        acc += pct;
        return (
          <circle key={i} cx={cx} cy={cy} r={r}
            fill="none" stroke={s.color} strokeWidth={stroke}
            strokeDasharray={`${circ * pct} ${circ * (1 - pct)}`}
            strokeDashoffset={circ * (1 - acc + pct)}
            transform="rotate(-90 36 36)" strokeLinecap="butt" />
        );
      })}
      <circle cx={cx} cy={cy} r={r - stroke / 2 - 1} fill="rgba(15,10,35,0.6)" />
    </svg>
  );
}

function TypingText({ texts }) {
  const [idx, setIdx] = useState(0);
  const [char, setChar] = useState(0);
  const [del, setDel] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      if (!del) {
        if (char < texts[idx].length) setChar(c => c + 1);
        else { setTimeout(() => setDel(true), 1800); return; }
      } else {
        if (char > 0) setChar(c => c - 1);
        else { setDel(false); setIdx(i => (i + 1) % texts.length); return; }
      }
    }, del ? 35 : 65);
    return () => clearTimeout(t);
  }, [char, del, idx, texts]);
  return (
    <span style={{ color: "#a78bfa", display: "inline" }}>
      <span>{texts[idx].slice(0, char)}</span>
      <span style={{ animation: "blink 1s step-end infinite", borderLeft: "3px solid #a78bfa", marginLeft: 2 }}>&nbsp;</span>
    </span>
  );
}

function FeatureCard({ icon, title, desc, accent }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov
          ? `linear-gradient(135deg, rgba(124,58,237,0.18) 0%, rgba(14,165,233,0.12) 100%)`
          : "rgba(255,255,255,0.03)",
        border: `1px solid ${hov ? "rgba(167,139,250,0.4)" : "rgba(255,255,255,0.08)"}`,
        borderRadius: 20,
        padding: "28px 24px",
        transition: "all 0.35s cubic-bezier(.4,0,.2,1)",
        transform: hov ? "translateY(-6px)" : "none",
        boxShadow: hov ? `0 20px 60px rgba(124,58,237,0.2)` : "none",
        cursor: "default",
        backdropFilter: "blur(12px)",
      }}
    >
      <div style={{
        width: 48, height: 48, borderRadius: 14,
        background: `linear-gradient(135deg, ${accent}33, ${accent}11)`,
        border: `1px solid ${accent}44`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 22, marginBottom: 16,
        boxShadow: hov ? `0 0 20px ${accent}44` : "none",
        transition: "box-shadow 0.3s",
      }}>{icon}</div>
      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: "#f1f5f9", marginBottom: 8, letterSpacing: "-0.01em" }}>{title}</div>
      <div style={{ fontSize: 14, color: "#94a3b8", lineHeight: 1.65, fontFamily: "'Inter', sans-serif" }}>{desc}</div>
    </div>
  );
}

function Section({ id, children, style = {} }) {
  const ref = useRef();
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVis(true); }, { threshold: 0.08 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return (
    <section id={id} ref={ref} style={{
      width: "100%",
      boxSizing: "border-box",
      opacity: vis ? 1 : 0,
      transform: vis ? "none" : "translateY(32px)",
      transition: "opacity 0.8s ease, transform 0.8s ease",
      ...style,
    }}>
      {children}
    </section>
  );
}

export default function App() {
  const navigate = useNavigate();
  const scrollY = useScrollY();
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([
    { role: "user", text: "Show me monthly revenue by region" },
    { role: "ai", text: "Here's your revenue breakdown — North leads with $2.4M 📈" },
  ]);

  const sendChat = () => {
    if (!chatInput.trim()) return;
    setChatMessages(m => [...m,
    { role: "user", text: chatInput },
    { role: "ai", text: "✨ Generating visualization for your query..." },
    ]);
    setChatInput("");
  };

  const revenue = [120, 145, 132, 178, 160, 195, 210, 188, 230, 255, 242, 280];
  const predict = [120, 145, 132, 178, 160, 195, 210, 188, 230, 255, 242, 280, 295, 315, 330];
  const funnel = [
    { v: 10000, l: "Visits", color: "#7c3aed" },
    { v: 6200, l: "Leads", color: "#6d28d9" },
    { v: 3100, l: "MQL", color: "#0ea5e9" },
    { v: 1400, l: "SQL", color: "#06b6d4" },
    { v: 620, l: "Deals", color: "#10b981" },
  ];
  const segments = [
    { v: 42, color: "#7c3aed" },
    { v: 28, color: "#0ea5e9" },
    { v: 18, color: "#10b981" },
    { v: 12, color: "#f59e0b" },
  ];
  const roiBars = [
    { v: 3.2, l: "Social", color: "#7c3aed" },
    { v: 4.8, l: "Email", color: "#0ea5e9" },
    { v: 2.1, l: "PPC", color: "#06b6d4" },
    { v: 5.6, l: "SEO", color: "#10b981" },
    { v: 3.9, l: "Events", color: "#f59e0b" },
  ];

  const features = [
    { icon: "⬆️", title: "Dataset Upload", desc: "Drag-and-drop CSV files or connect directly to your database. Instant schema detection.", accent: "#7c3aed" },
    { icon: "💬", title: "Conversational Analytics", desc: "Ask questions in plain English. Our AI understands context, synonyms, and follow-ups.", accent: "#0ea5e9" },
    { icon: "📜", title: "Chat History Continuity", desc: "Pick up where you left off. Every query is stored and contextualized for richer insights.", accent: "#10b981" },
    { icon: "🎙️", title: "Voice Interaction", desc: "Speak your queries. Get audio summaries. Hands-free analytics for busy executives.", accent: "#f59e0b" },
    { icon: "⚡", title: "Auto Dashboard Generation", desc: "AI selects the optimal chart type and layout. Dashboards appear in under 3 seconds.", accent: "#ec4899" },
    { icon: "📄", title: "PDF Report Export", desc: "One-click export of pixel-perfect reports with branding, insights, and annotations.", accent: "#06b6d4" },
    { icon: "🔮", title: "Future Prediction", desc: "ML-powered trend forecasting with confidence intervals. See tomorrow's KPIs today.", accent: "#a78bfa" },
  ];

  const steps = [
    { n: "01", icon: "☁️", title: "Upload Dataset", desc: "Connect your CSV, Excel, or live database in one click. Zero configuration needed." },
    { n: "02", icon: "✍️", title: "Ask in Plain English", desc: "Type or speak your question naturally. No SQL, no coding, no training required." },
    { n: "03", icon: "✨", title: "Get Instant Dashboards", desc: "AI generates interactive visualizations and actionable insights within seconds." },
  ];

  return (
    <div style={{
      fontFamily: "'Inter', sans-serif",
      background: "#080514",
      color: "#e2e8f0",
      minHeight: "100vh",
      width: "100vw",
      maxWidth: "100vw",
      overflowX: "hidden",
      position: "relative",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400&family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html {
          overflow-x: hidden;
          background: #080514;
        }
        body {
          overflow-x: hidden;
          width: 100%;
          background: #080514;
          margin: 0;
          padding: 0;
        }
        #root {
          width: 100%;
          min-width: 100%;
          background: #080514;
          overflow-x: hidden;
        }
        ::selection { background: rgba(124,58,237,0.4); }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #080514; }
        ::-webkit-scrollbar-thumb { background: #3b1d8a; border-radius: 3px; }

        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-12px)} }
        @keyframes glow { 0%,100%{opacity:0.4} 50%{opacity:0.9} }
        @keyframes pulse-ring { 0%{transform:scale(1);opacity:0.6} 100%{transform:scale(1.6);opacity:0} }
        @keyframes shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }

        .nav-link {
          color: #94a3b8;
          text-decoration: none;
          font-size: 14px;
          font-weight: 500;
          transition: color 0.2s;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
          letter-spacing: 0.01em;
        }
        .nav-link:hover { color: #e2e8f0; }

        .btn-primary {
          background: linear-gradient(135deg, #7c3aed, #6d28d9);
          border: none;
          color: white;
          padding: 14px 28px;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
          letter-spacing: 0.01em;
          transition: all 0.25s;
          box-shadow: 0 4px 24px rgba(124,58,237,0.4);
        }
        .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 32px rgba(124,58,237,0.6); }

        .btn-ghost {
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.12);
          color: #e2e8f0;
          padding: 14px 28px;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
          letter-spacing: 0.01em;
          transition: all 0.25s;
          backdrop-filter: blur(8px);
        }
        .btn-ghost:hover { background: rgba(255,255,255,0.1); transform: translateY(-2px); }

        .glass-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          backdrop-filter: blur(20px);
          border-radius: 20px;
        }

        .tag {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(124,58,237,0.15);
          border: 1px solid rgba(124,58,237,0.3);
          color: #a78bfa;
          padding: 6px 14px;
          border-radius: 100px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          font-family: 'JetBrains Mono', monospace;
        }

        .display-font {
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1.05;
        }

        .mono-font {
          font-family: 'JetBrains Mono', monospace;
        }

        input:focus { outline: none; }

        /* Responsive fixes */
        @media (max-width: 900px) {
          .hero-grid { grid-template-columns: 1fr !important; }
          .problem-grid { grid-template-columns: 1fr !important; }
          .predict-grid { grid-template-columns: 1fr !important; }
          .demo-grid { grid-template-columns: 1fr !important; }
          .roi-grid { grid-template-columns: 1fr 1fr !important; }
          .footer-grid { grid-template-columns: 1fr 1fr !important; }
          .steps-grid { grid-template-columns: 1fr !important; }
          .bottom-export-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 600px) {
          .roi-grid { grid-template-columns: 1fr 1fr !important; }
          .footer-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* ── Ambient background orbs ── */}
      <div style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", pointerEvents: "none", zIndex: 0 }}>
        <div style={{
          position: "absolute", top: "10%", left: "15%",
          width: 500, height: 500,
          background: "radial-gradient(circle, rgba(124,58,237,0.15) 0%, transparent 70%)",
          transform: `translateY(${scrollY * 0.05}px)`,
        }} />
        <div style={{
          position: "absolute", top: "40%", right: "10%",
          width: 400, height: 400,
          background: "radial-gradient(circle, rgba(14,165,233,0.12) 0%, transparent 70%)",
          transform: `translateY(${scrollY * -0.04}px)`,
        }} />
        <div style={{
          position: "absolute", bottom: "20%", left: "30%",
          width: 350, height: 350,
          background: "radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%)",
        }} />
        <div style={{
          position: "absolute", top: 0, left: 0, width: "100%", height: "100%",
          backgroundImage: "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }} />
      </div>

      {/* ── Navbar ── */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, width: "100%", zIndex: 100,
        background: scrollY > 40 ? "rgba(8,5,20,0.95)" : "rgba(8,5,20,0.3)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(255,255,255,0.05)",
        transition: "background 0.4s ease",
        padding: "0 4%",
        display: "flex", alignItems: "center", justifyContent: "space-between", height: 64,
        boxSizing: "border-box",
      }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 9,
            background: "linear-gradient(135deg, #7c3aed, #0ea5e9)",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15,
            flexShrink: 0,
          }}>✦</div>
          <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontSize: 17, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>
            Flow<span style={{ color: "#a78bfa" }}>Chat</span>
          </span>
        </div>

        {/* Nav links — centered */}
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {["Features", "How It Works", "Demo", "Predict"].map(l => (
            <a key={l} className="nav-link"
              onClick={() => document.getElementById(l.toLowerCase().replace(/ /g, "-"))?.scrollIntoView({ behavior: "smooth" })}>
              {l}
            </a>
          ))}
        </div>

        {/* CTA */}
        <button
          className="btn-primary"
          onClick={() => navigate("/login")}
          style={{ padding: "9px 20px", fontSize: 14, whiteSpace: "nowrap", flexShrink: 0 }}
        >
          Try Demo →
        </button>
      </nav>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* HERO */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <section id="hero" style={{
        width: "100%",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "64px 4% 40px",
        position: "relative", zIndex: 1,
        boxSizing: "border-box",
      }}>
        <div style={{
          width: "100%",
          maxWidth: 1200,
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "1fr 1.2fr",
          gap: 48,
          alignItems: "center",
        }} className="hero-grid">

          {/* ── Left copy ── */}
          <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 0 }}>

            <div className="tag" style={{ marginBottom: 20, alignSelf: "flex-start" }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#a78bfa", display: "inline-block", animation: "glow 2s ease-in-out infinite" }} />
              AI-Powered Analytics Platform
            </div>

            {/* Heading — fixed px size so it always fits 2 lines */}
            <h1 style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontWeight: 800,
              fontSize: 46,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: "#f1f5f9",
              marginBottom: 18,
              whiteSpace: "normal",
            }}>
              Ask Your Data<br />
              <TypingText texts={["Anything.", "Instantly.", "In Plain English.", "Without Code."]} />
            </h1>

            <p style={{
              fontSize: 15, color: "#94a3b8", lineHeight: 1.7,
              marginBottom: 28, maxWidth: 400,
              fontFamily: "'Inter', sans-serif",
            }}>
              FlowChat turns plain English into stunning dashboards in seconds — no SQL, no analysts, no waiting.
            </p>

            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 36, flexWrap: "wrap" }}>
              <button className="btn-primary" style={{ fontSize: 14, padding: "11px 22px" }}>Generate Dashboard ✨</button>
              <button className="btn-ghost" style={{ fontSize: 14, padding: "11px 22px" }}>▶ Watch Demo</button>
            </div>

            {/* Stats */}
            <div style={{ display: "flex", gap: 32, paddingTop: 20, borderTop: "1px solid rgba(255,255,255,0.07)" }}>
              {[["<3s", "Dashboard generation"], ["100+", "Data connectors"], ["99.9%", "Uptime SLA"]].map(([n, l]) => (
                <div key={n}>
                  <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 20, fontWeight: 800, color: "#f1f5f9", letterSpacing: "-0.02em" }}>{n}</div>
                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 2, fontFamily: "'Inter', sans-serif" }}>{l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Right dashboard mockup ── */}
          <div style={{ position: "relative", animation: "float 6s ease-in-out infinite", minWidth: 0 }}>
            <div className="glass-card" style={{ padding: 18, boxShadow: "0 32px 100px rgba(124,58,237,0.28)" }}>

              {/* Titlebar */}
              <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 14 }}>
                {["#ef4444", "#f59e0b", "#10b981"].map(c => (
                  <div key={c} style={{ width: 9, height: 9, borderRadius: "50%", background: c }} />
                ))}
                <span style={{ marginLeft: 8, fontSize: 10, color: "#475569", fontFamily: "'JetBrains Mono', monospace" }}>FlowChat Dashboard</span>
              </div>

              {/* Prompt bar */}
              <div style={{
                background: "rgba(124,58,237,0.12)", border: "1px solid rgba(124,58,237,0.3)",
                borderRadius: 10, padding: "9px 14px", marginBottom: 14,
                display: "flex", alignItems: "center", gap: 8,
              }}>
                <span style={{ fontSize: 13, flexShrink: 0, color: "#a78bfa" }}>✦</span>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: "#a78bfa", flex: 1 }}>
                  Show me monthly revenue trends by region
                </span>
                <span style={{ fontSize: 10, color: "#475569", flexShrink: 0 }}>↵</span>
              </div>

              {/* 2×2 chart grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[
                  { title: "Revenue Trend", type: "line", color: "#7c3aed" },
                  { title: "By Campaign", type: "bar", color: "#0ea5e9" },
                  { title: "Customer Mix", type: "donut", color: "#10b981" },
                  { title: "ROI Score", type: "kpi", val: "4.2×", sub: "+18% MoM" },
                ].map((c, i) => (
                  <div key={i} style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.06)",
                    borderRadius: 10, padding: 12,
                  }}>
                    <div style={{ fontSize: 9, color: "#64748b", marginBottom: 8, fontFamily: "'JetBrains Mono', monospace", textTransform: "uppercase", letterSpacing: "0.06em" }}>{c.title}</div>
                    {c.type === "line" && <div style={{ height: 56 }}><Sparkline data={revenue} color={c.color} /></div>}
                    {c.type === "bar" && <BarChart bars={funnel.slice(0, 4)} />}
                    {c.type === "donut" && (
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Donut segments={segments} />
                        <div>
                          {segments.map((s, j) => (
                            <div key={j} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9, color: "#94a3b8", marginBottom: 3, fontFamily: "'Inter', sans-serif" }}>
                              <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.color, display: "inline-block", flexShrink: 0 }} />
                              {["Enterprise", "Mid-Market", "SMB", "Startup"][j]} {s.v}%
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {c.type === "kpi" && (
                      <div>
                        <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 26, fontWeight: 800, color: "#f1f5f9", letterSpacing: "-0.02em" }}>{c.val}</div>
                        <div style={{ fontSize: 10, color: "#10b981", marginTop: 2, fontFamily: "'JetBrains Mono', monospace" }}>{c.sub}</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Floating badge — sits just below the card, inset from left */}
            <div style={{
              position: "absolute", bottom: -14, left: 20,
              background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.3)",
              backdropFilter: "blur(16px)", borderRadius: 10,
              padding: "8px 14px", display: "flex", alignItems: "center", gap: 6,
              whiteSpace: "nowrap", zIndex: 2,
            }}>
              <span style={{ fontSize: 12 }}>⚡</span>
              <span style={{ fontSize: 11, fontWeight: 600, color: "#34d399", fontFamily: "'Inter', sans-serif" }}>Dashboard generated in 2.1s</span>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* PROBLEM */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <Section id="problem" style={{ padding: "100px 4%", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", textAlign: "center" }}>
          <div className="tag" style={{ marginBottom: 20 }}>The Problem</div>
          <h2 className="display-font" style={{ fontSize: "clamp(30px, 3.8vw, 50px)", marginBottom: 16 }}>
            Business users are held hostage<br />by their data teams.
          </h2>
          <p style={{ color: "#94a3b8", fontSize: 16, marginBottom: 60, maxWidth: 520, margin: "0 auto 60px", fontFamily: "'Inter', sans-serif", lineHeight: 1.7 }}>
            Every insight requires a data analyst, a SQL query, and a 3-day wait. Meanwhile, opportunities pass.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 24, alignItems: "center" }} className="problem-grid">
            {/* Old Way */}
            <div className="glass-card" style={{ padding: 32, textAlign: "left", borderColor: "rgba(239,68,68,0.2)", background: "rgba(239,68,68,0.04)" }}>
              <div style={{ fontSize: 11, color: "#ef4444", fontWeight: 700, letterSpacing: "0.1em", marginBottom: 20, fontFamily: "'JetBrains Mono', monospace" }}>❌ THE OLD WAY</div>
              {["Business user has a question", "Email data team", "Wait 2–3 days", "Analyst writes SQL", "Build chart in Tableau", "Revise 3 more times"].map((s, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: i < 5 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#ef4444", flexShrink: 0 }} />
                  <span style={{ fontSize: 14, color: "#94a3b8", fontFamily: "'Inter', sans-serif" }}>{s}</span>
                  {i > 0 && <span style={{ marginLeft: "auto", fontSize: 10, color: "#ef4444", background: "rgba(239,68,68,0.1)", padding: "2px 8px", borderRadius: 100, fontFamily: "'JetBrains Mono', monospace", flexShrink: 0 }}>Delay</span>}
                </div>
              ))}
              <div style={{ marginTop: 20, padding: 14, background: "rgba(239,68,68,0.1)", borderRadius: 10, textAlign: "center" }}>
                <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 24, fontWeight: 800, color: "#ef4444" }}>72 hrs</div>
                <div style={{ fontSize: 12, color: "#94a3b8", fontFamily: "'Inter', sans-serif", marginTop: 2 }}>Average time to insight</div>
              </div>
            </div>

            {/* Arrow */}
            <div style={{ textAlign: "center", padding: "0 8px" }}>
              <div style={{ fontSize: 28, marginBottom: 8, color: "#475569" }}>→</div>
              <div style={{ fontSize: 10, color: "#475569", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.05em" }}>REPLACED BY</div>
            </div>

            {/* New Way */}
            <div className="glass-card" style={{ padding: 32, textAlign: "left", borderColor: "rgba(124,58,237,0.3)", background: "rgba(124,58,237,0.05)" }}>
              <div style={{ fontSize: 11, color: "#a78bfa", fontWeight: 700, letterSpacing: "0.1em", marginBottom: 20, fontFamily: "'JetBrains Mono', monospace" }}>✅ THE FLOWCHAT WAY</div>
              {["Think of a question", "Type it in FlowChat", "AI generates dashboard instantly", "Explore, filter, drill down", "Export to PDF", "Share with team"].map((s, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: i < 5 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981", flexShrink: 0 }} />
                  <span style={{ fontSize: 14, color: "#e2e8f0", fontFamily: "'Inter', sans-serif" }}>{s}</span>
                  {i === 2 && <span style={{ marginLeft: "auto", fontSize: 10, color: "#10b981", background: "rgba(16,185,129,0.1)", padding: "2px 8px", borderRadius: 100, fontFamily: "'JetBrains Mono', monospace", flexShrink: 0 }}>Instant</span>}
                </div>
              ))}
              <div style={{ marginTop: 20, padding: 14, background: "rgba(16,185,129,0.1)", borderRadius: 10, textAlign: "center" }}>
                <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 24, fontWeight: 800, color: "#10b981" }}>&lt; 3s</div>
                <div style={{ fontSize: 12, color: "#94a3b8", fontFamily: "'Inter', sans-serif", marginTop: 2 }}>From question to dashboard</div>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* HOW IT WORKS */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <Section id="how-it-works" style={{ padding: "100px 4%", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 64 }}>
            <div className="tag" style={{ marginBottom: 20 }}>How It Works</div>
            <h2 className="display-font" style={{ fontSize: "clamp(30px, 3.8vw, 50px)" }}>
              Three steps to instant insight
            </h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24, position: "relative" }} className="steps-grid">
            <div style={{ position: "absolute", top: 48, left: "20%", right: "20%", height: 1, background: "linear-gradient(90deg, transparent, rgba(124,58,237,0.5), transparent)", zIndex: 0 }} />
            {steps.map((s, i) => (
              <div key={i} className="glass-card" style={{ padding: "40px 32px", textAlign: "center", position: "relative", zIndex: 1 }}>
                <div style={{
                  width: 64, height: 64, borderRadius: "50%",
                  background: "linear-gradient(135deg, rgba(124,58,237,0.3), rgba(14,165,233,0.2))",
                  border: "1px solid rgba(124,58,237,0.4)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 28, margin: "0 auto 20px",
                  boxShadow: "0 0 40px rgba(124,58,237,0.2)",
                }}>{s.icon}</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: "#475569", marginBottom: 10, letterSpacing: "0.08em" }}>{s.n}</div>
                <h3 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 19, fontWeight: 700, marginBottom: 12, color: "#f1f5f9", letterSpacing: "-0.01em" }}>{s.title}</h3>
                <p style={{ fontSize: 14, color: "#64748b", lineHeight: 1.7, fontFamily: "'Inter', sans-serif" }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* FEATURES */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <Section id="features" style={{ padding: "100px 4%", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 64 }}>
            <div className="tag" style={{ marginBottom: 20 }}>Features</div>
            <h2 className="display-font" style={{ fontSize: "clamp(30px, 3.8vw, 50px)" }}>
              Everything you need.<br />Nothing you don't.
            </h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
            {features.map((f, i) => <FeatureCard key={i} {...f} />)}
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* DEMO / CHAT */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <Section id="demo" style={{ padding: "100px 4%", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 64 }}>
            <div className="tag" style={{ marginBottom: 20 }}>Live Demo</div>
            <h2 className="display-font" style={{ fontSize: "clamp(30px, 3.8vw, 50px)" }}>See it in action</h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 24 }} className="demo-grid">
            {/* Chat panel */}
            <div className="glass-card" style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column", minHeight: 520 }}>
              <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981", animation: "glow 2s infinite", flexShrink: 0 }} />
                <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 14 }}>AI Analyst</span>
                <span style={{ marginLeft: "auto", fontSize: 10, color: "#475569", fontFamily: "'JetBrains Mono', monospace" }}>marketing_data.csv</span>
              </div>

              <div style={{ flex: 1, padding: 16, display: "flex", flexDirection: "column", gap: 12, overflowY: "auto" }}>
                {chatMessages.map((m, i) => (
                  <div key={i} style={{ display: "flex", gap: 8, justifyContent: m.role === "user" ? "flex-end" : "flex-start", alignItems: "flex-start" }}>
                    {m.role === "ai" && (
                      <div style={{ width: 26, height: 26, borderRadius: "50%", background: "linear-gradient(135deg,#7c3aed,#0ea5e9)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, flexShrink: 0, marginTop: 2 }}>✦</div>
                    )}
                    <div style={{
                      background: m.role === "user" ? "linear-gradient(135deg,#7c3aed,#6d28d9)" : "rgba(255,255,255,0.06)",
                      padding: "10px 14px",
                      borderRadius: m.role === "user" ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
                      fontSize: 13, color: "#e2e8f0", maxWidth: "82%", lineHeight: 1.55,
                      fontFamily: "'Inter', sans-serif",
                    }}>{m.text}</div>
                  </div>
                ))}
              </div>

              <div style={{ padding: "12px 14px", borderTop: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}>
                <div style={{ display: "flex", gap: 8, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "8px 12px", alignItems: "center" }}>
                  <input
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && sendChat()}
                    placeholder="Ask a question about your data..."
                    style={{ flex: 1, background: "none", border: "none", color: "#e2e8f0", fontSize: 13, fontFamily: "'Inter', sans-serif" }}
                  />
                  <button onClick={sendChat} style={{ background: "linear-gradient(135deg,#7c3aed,#0ea5e9)", border: "none", borderRadius: 8, padding: "6px 12px", color: "white", cursor: "pointer", fontSize: 13, flexShrink: 0 }}>→</button>
                </div>
                <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                  {["Revenue by month", "Top campaigns", "Predict Q4"].map(q => (
                    <button key={q} onClick={() => setChatInput(q)} style={{ fontSize: 11, background: "rgba(124,58,237,0.1)", border: "1px solid rgba(124,58,237,0.2)", color: "#a78bfa", padding: "4px 10px", borderRadius: 100, cursor: "pointer", fontFamily: "'Inter', sans-serif" }}>{q}</button>
                  ))}
                </div>
              </div>
            </div>

            {/* Dashboard output */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "auto auto", gap: 16 }}>
              {/* Revenue trend — full width */}
              <div className="glass-card" style={{ padding: 20, gridColumn: "1 / -1" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, gap: 16 }}>
                  <div>
                    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 15, letterSpacing: "-0.01em" }}>Monthly Revenue by Region</div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 3, fontFamily: "'Inter', sans-serif" }}>Jan – Dec 2024 · All Regions</div>
                  </div>
                  <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 800, color: "#10b981", whiteSpace: "nowrap" }}>$2.8M <span style={{ fontSize: 13, color: "#64748b", fontWeight: 400, fontFamily: "'Inter', sans-serif" }}>total</span></div>
                </div>
                <div style={{ height: 90 }}>
                  <Sparkline data={revenue} color="#7c3aed" />
                </div>
                <div style={{ display: "flex", gap: 20, marginTop: 12, flexWrap: "wrap" }}>
                  {[["North", "$980K", "#7c3aed"], ["South", "$640K", "#0ea5e9"], ["East", "$720K", "#10b981"], ["West", "$460K", "#f59e0b"]].map(([r, v, c]) => (
                    <div key={r} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                      <span style={{ width: 8, height: 8, borderRadius: 2, background: c, display: "inline-block", flexShrink: 0 }} />
                      <span style={{ color: "#64748b", fontFamily: "'Inter', sans-serif" }}>{r}</span>
                      <span style={{ color: "#f1f5f9", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Marketing Funnel */}
              <div className="glass-card" style={{ padding: 20 }}>
                <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 14, marginBottom: 16, letterSpacing: "-0.01em" }}>Marketing Funnel</div>
                <BarChart bars={funnel} />
              </div>

              {/* Customer segments */}
              <div className="glass-card" style={{ padding: 20 }}>
                <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 14, marginBottom: 16, letterSpacing: "-0.01em" }}>Customer Segments</div>
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                  <Donut segments={segments} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {[["Enterprise", 42, "#7c3aed"], ["Mid-Market", 28, "#0ea5e9"], ["SMB", 18, "#10b981"], ["Startup", 12, "#f59e0b"]].map(([l, v, c]) => (
                      <div key={l} style={{ marginBottom: 8 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#94a3b8", marginBottom: 3, fontFamily: "'Inter', sans-serif" }}>
                          <span>{l}</span><span style={{ color: c, fontFamily: "'JetBrains Mono', monospace" }}>{v}%</span>
                        </div>
                        <div style={{ height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2 }}>
                          <div style={{ width: `${v}%`, height: "100%", background: c, borderRadius: 2 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* ROI METRICS */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <Section style={{ padding: "80px 4%", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div className="glass-card" style={{
            padding: "56px 64px",
            background: "linear-gradient(135deg, rgba(124,58,237,0.12) 0%, rgba(14,165,233,0.08) 100%)",
            borderColor: "rgba(124,58,237,0.25)",
          }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 32, textAlign: "center" }} className="roi-grid">
              {[
                { n: 2840, s: "+", label: "Dashboards Generated", color: "#a78bfa" },
                { n: 98, s: "%", label: "User Satisfaction", color: "#10b981" },
                { n: 14, s: "×", label: "Faster than Traditional BI", color: "#0ea5e9" },
                { n: 67, s: "%", label: "Reduction in Data Team Load", color: "#f59e0b" },
              ].map((m, i) => (
                <div key={i}>
                  <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 40, fontWeight: 800, color: m.color, lineHeight: 1, letterSpacing: "-0.02em" }}>
                    <Counter to={m.n} suffix={m.s} />
                  </div>
                  <div style={{ fontSize: 13, color: "#64748b", marginTop: 10, lineHeight: 1.4, fontFamily: "'Inter', sans-serif" }}>{m.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* PREDICT */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <Section id="predict" style={{ padding: "100px 4%", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 72, alignItems: "center" }} className="predict-grid">
          <div>
            <div className="tag" style={{ marginBottom: 24, background: "rgba(167,139,250,0.15)", borderColor: "rgba(167,139,250,0.3)" }}>
              <span style={{ width: 6, height: 6, background: "#a78bfa", borderRadius: "50%", display: "inline-block", flexShrink: 0 }} />
              AI Predictions
            </div>
            <h2 className="display-font" style={{ fontSize: "clamp(26px, 3.2vw, 44px)", marginBottom: 20 }}>
              See tomorrow's KPIs<br />before they happen.
            </h2>
            <p style={{ color: "#94a3b8", fontSize: 16, lineHeight: 1.75, marginBottom: 32, fontFamily: "'Inter', sans-serif" }}>
              FlowChat's ML engine analyzes historical patterns to forecast future performance — with confidence intervals so you know how much to trust each prediction.
            </p>
            {[
              ["📈", "Trend Detection", "Identifies momentum shifts weeks in advance"],
              ["🎯", "Confidence Bands", "See best and worst case scenarios at a glance"],
              ["🔄", "Auto-Refresh", "Predictions update as new data flows in"],
            ].map(([emoji, title, desc]) => (
              <div key={title} style={{ display: "flex", gap: 14, marginBottom: 18, alignItems: "flex-start" }}>
                <span style={{ fontSize: 20, flexShrink: 0, lineHeight: 1 }}>{emoji}</span>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#f1f5f9", fontFamily: "'Plus Jakarta Sans', sans-serif", marginBottom: 2 }}>{title}</div>
                  <div style={{ fontSize: 13, color: "#64748b", fontFamily: "'Inter', sans-serif", lineHeight: 1.6 }}>{desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="glass-card" style={{ padding: 28 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, gap: 12 }}>
              <div>
                <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 15, letterSpacing: "-0.01em" }}>Campaign ROI Forecast</div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 4, fontFamily: "'Inter', sans-serif" }}>Historical + 3-month prediction</div>
              </div>
              <div style={{ display: "flex", gap: 10, flexShrink: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "#94a3b8", fontFamily: "'Inter', sans-serif" }}>
                  <div style={{ width: 16, height: 2, background: "#7c3aed" }} /> Actual
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "#94a3b8", fontFamily: "'Inter', sans-serif" }}>
                  <div style={{ width: 16, height: 0, borderTop: "2px dashed #a78bfa" }} /> Predicted
                </div>
              </div>
            </div>

            <div style={{ height: 120, marginBottom: 20 }}>
              <Sparkline data={predict} color="#7c3aed" predict={true} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              {[["Q4 2024", "$1.24M", "Actual", "#10b981"], ["Q1 2025", "$1.38M", "Predicted", "#a78bfa"], ["Q2 2025", "$1.51M", "Forecast", "#0ea5e9"]].map(([period, val, label, color]) => (
                <div key={period} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 14, textAlign: "center" }}>
                  <div style={{ fontSize: 10, color: "#475569", marginBottom: 6, fontFamily: "'JetBrains Mono', monospace" }}>{period}</div>
                  <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 17, fontWeight: 800, color, letterSpacing: "-0.01em" }}>{val}</div>
                  <div style={{ fontSize: 10, color, marginTop: 3, fontFamily: "'Inter', sans-serif" }}>{label}</div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 16, padding: 14, background: "rgba(124,58,237,0.1)", borderRadius: 10, border: "1px solid rgba(124,58,237,0.2)" }}>
              <div style={{ fontSize: 12, color: "#a78bfa", fontFamily: "'Inter', sans-serif", lineHeight: 1.6 }}>
                <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>✦ AI Insight:</span> <span style={{ color: "#e2e8f0" }}>Revenue trending +12% QoQ. Email campaigns show highest predicted ROI for Q1 2025. Consider reallocating 20% of PPC budget.</span>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* ROI BAR + PDF EXPORT */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <Section style={{ padding: "100px 4%", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28 }} className="bottom-export-grid">
          {/* ROI by channel */}
          <div className="glass-card" style={{ padding: 32 }}>
            <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 18, marginBottom: 6, letterSpacing: "-0.01em" }}>ROI by Channel</div>
            <div style={{ fontSize: 13, color: "#64748b", marginBottom: 24, fontFamily: "'Inter', sans-serif" }}>Marketing spend efficiency analysis</div>
            <BarChart bars={roiBars} />
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
              {roiBars.map(b => (
                <div key={b.l} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: b.color, display: "inline-block", flexShrink: 0 }} />
                  <span style={{ color: "#94a3b8", fontFamily: "'Inter', sans-serif" }}>{b.l}</span>
                  <span style={{ color: "#f1f5f9", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>{b.v}×</span>
                </div>
              ))}
            </div>
          </div>

          {/* PDF Export */}
          <div className="glass-card" style={{ padding: 32, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div>
              <div className="tag" style={{ marginBottom: 20 }}>PDF Export</div>
              <h3 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontSize: 22, marginBottom: 12, letterSpacing: "-0.02em" }}>Publish board-ready reports in one click.</h3>
              <p style={{ color: "#64748b", fontSize: 14, lineHeight: 1.7, marginBottom: 24, fontFamily: "'Inter', sans-serif" }}>
                Generate polished PDF reports with your dashboards, AI-written summaries, and branded cover pages. Share insights with stakeholders who don't have access to the platform.
              </p>
              {["✅ Auto-generated executive summary", "✅ Custom branding & logo", "✅ Scheduled delivery via email", "✅ Charts, tables & AI insights"].map(f => (
                <div key={f} style={{ fontSize: 13, color: "#94a3b8", marginBottom: 9, fontFamily: "'Inter', sans-serif" }}>{f}</div>
              ))}
            </div>
            <div style={{ marginTop: 24, padding: 18, background: "rgba(255,255,255,0.03)", borderRadius: 14, border: "1px dashed rgba(255,255,255,0.12)", display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 44, height: 56, background: "linear-gradient(180deg, #ef4444 0%, #dc2626 100%)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>📄</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 14, letterSpacing: "-0.01em" }}>Q4_Marketing_Report.pdf</div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 3, fontFamily: "'Inter', sans-serif" }}>12 pages · 4 dashboards · AI insights</div>
              </div>
              <button className="btn-primary" style={{ padding: "10px 18px", fontSize: 13, flexShrink: 0 }}>Export ↓</button>
            </div>
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* CTA */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <Section style={{ padding: "120px 4%", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 780, margin: "0 auto", textAlign: "center" }}>
          <div style={{
            position: "relative", padding: "80px 60px",
            background: "linear-gradient(135deg, rgba(124,58,237,0.2) 0%, rgba(14,165,233,0.15) 100%)",
            border: "1px solid rgba(124,58,237,0.3)", borderRadius: 32,
            overflow: "hidden",
          }}>
            <div style={{ position: "absolute", top: -60, right: -60, width: 200, height: 200, background: "radial-gradient(circle, rgba(124,58,237,0.4) 0%, transparent 70%)", pointerEvents: "none" }} />
            <div style={{ position: "absolute", bottom: -40, left: -40, width: 160, height: 160, background: "radial-gradient(circle, rgba(14,165,233,0.3) 0%, transparent 70%)", pointerEvents: "none" }} />
            <div className="tag" style={{ marginBottom: 24 }}>Ready to start?</div>
            <h2 className="display-font" style={{ fontSize: "clamp(34px, 5vw, 56px)", marginBottom: 20 }}>
              Ask Your Data<br /><span style={{ color: "#a78bfa" }}>Anything.</span>
            </h2>
            <p style={{ color: "#94a3b8", fontSize: 16, marginBottom: 40, maxWidth: 440, margin: "0 auto 40px", fontFamily: "'Inter', sans-serif", lineHeight: 1.7 }}>
              Upload your dataset and start asking questions in plain English. No credit card. No setup. Just answers.
            </p>
            <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
              <button
                className="btn-primary"
                onClick={() => navigate("/login")}
                style={{ padding: "9px 20px", fontSize: 14, whiteSpace: "nowrap", flexShrink: 0 }}
              >
                Try Demo →
              </button>
              <button className="btn-ghost" style={{ fontSize: 15, padding: "16px 32px" }}>☁️ Upload Dataset</button>
            </div>
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* FOOTER */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <footer style={{ borderTop: "1px solid rgba(255,255,255,0.06)", padding: "60px 4% 40px", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 48, marginBottom: 48 }} className="footer-grid">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg, #7c3aed, #0ea5e9)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>✦</div>
                <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontSize: 18, letterSpacing: "-0.02em" }}>Convo<span style={{ color: "#a78bfa" }}>BI</span></span>
              </div>
              <p style={{ color: "#64748b", fontSize: 14, lineHeight: 1.75, maxWidth: 260, fontFamily: "'Inter', sans-serif" }}>
                AI-powered conversational analytics platform. Turn any dataset into interactive dashboards using plain English.
              </p>
              <div style={{ marginTop: 20, display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["React", "Python", "FastAPI", "LangChain", "OpenAI", "PostgreSQL"].map(t => (
                  <span key={t} style={{ fontSize: 10, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", padding: "3px 10px", borderRadius: 100, color: "#64748b", fontFamily: "'JetBrains Mono', monospace" }}>{t}</span>
                ))}
              </div>
            </div>
            {[
              { title: "Product", links: ["Features", "How It Works", "Predictions", "Export"] },
              { title: "Team", links: ["About Us", "GitHub →", "Demo Video", "Feedback"] },
              { title: "Resources", links: ["Documentation", "API Reference", "Blog", "Support"] },
            ].map(col => (
              <div key={col.title}>
                <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 13, marginBottom: 16, color: "#e2e8f0", letterSpacing: "0.02em" }}>{col.title}</div>
                {col.links.map(l => (
                  <div key={l}
                    style={{ fontSize: 14, color: "#64748b", marginBottom: 10, cursor: "pointer", transition: "color 0.2s", fontFamily: "'Inter', sans-serif" }}
                    onMouseEnter={e => e.target.style.color = "#e2e8f0"}
                    onMouseLeave={e => e.target.style.color = "#64748b"}
                  >{l}</div>
                ))}
              </div>
            ))}
          </div>
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 28, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <span style={{ fontSize: 13, color: "#475569", fontFamily: "'Inter', sans-serif" }}>© 2025 FlowChat — Built for Hackathon 2025</span>
            <span style={{ fontSize: 13, color: "#475569", fontFamily: "'Inter', sans-serif" }}>Made with ❤️ by the FlowChat Team</span>
          </div>
        </div>
      </footer>
    </div>
  );
}