import { useState } from "react";

// ─── PROMO CODE ENGINE ────────────────────────────────────────────────────────
const PROMO_CODES = {
  ELITES1: {
    type: "free_tier",
    tier: "pro",
    discount: 100,
    description: "Free Pro tier — no card required",
    expires: null,
  },
  GRANDOPEN: {
    type: "percent_off",
    discount: 10,
    description: "Grand Opening — 10% off any paid plan",
    expires: null,
  },
};

function applyPromo(code, selectedTier) {
  const promo = PROMO_CODES[code.toUpperCase().trim()];
  if (!promo) return { valid: false, error: "Invalid promo code." };
  if (promo.type === "free_tier") {
    return { valid: true, promo, grantedTier: "pro", finalPrice: 0 };
  }
  if (promo.type === "percent_off") {
    const base = selectedTier === "climb" ? 5 : selectedTier === "pro" ? 10 : 0;
    const finalPrice = parseFloat((base * (1 - promo.discount / 100)).toFixed(2));
    return { valid: true, promo, grantedTier: selectedTier, finalPrice };
  }
  return { valid: false, error: "Unknown promo type." };
}

// ─── TAG LOCK ─────────────────────────────────────────────────────────────────
function canChangeTag(lastChangedAt, tier) {
  if (tier === "pro") return { allowed: true };
  if (!lastChangedAt) return { allowed: true };
  const daysSince = (Date.now() - new Date(lastChangedAt).getTime()) / (1000 * 60 * 60 * 24);
  if (daysSince >= 30) return { allowed: true };
  return { allowed: false, daysLeft: Math.ceil(30 - daysSince) };
}

// ─── CSS ──────────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;500;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg:#080b12; --bg2:#0d1220; --bg3:#111827;
    --border:rgba(99,179,237,0.12); --border2:rgba(99,179,237,0.22);
    --text:#e8edf5; --muted:#6b7a99;
    --accent:#38bdf8; --accent2:#818cf8; --accent3:#f472b6;
    --gold:#fbbf24; --green:#34d399; --red:#f87171;
    --glow:0 0 20px rgba(56,189,248,0.3);
    --radius:14px; --radius-sm:8px;
    --font-head:'Rajdhani',sans-serif; --font-body:'DM Sans',sans-serif;
    --tr:all 0.22s cubic-bezier(0.4,0,0.2,1);
  }
  html { scroll-behavior:smooth; }
  body { background:var(--bg); color:var(--text); font-family:var(--font-body); font-size:15px; line-height:1.6; min-height:100vh; overflow-x:hidden; }
  ::-webkit-scrollbar{width:6px} ::-webkit-scrollbar-track{background:var(--bg2)} ::-webkit-scrollbar-thumb{background:rgba(56,189,248,0.3);border-radius:3px}

  @keyframes fadeUp  {from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
  @keyframes fadeIn  {from{opacity:0}to{opacity:1}}
  @keyframes spin    {to{transform:rotate(360deg)}}
  @keyframes float   {0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
  @keyframes countUp {from{opacity:0;transform:scale(0.8)}to{opacity:1;transform:scale(1)}}
  @keyframes shake   {0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}
  @keyframes shimmer {0%{background-position:-200% 0}100%{background-position:200% 0}}

  .fade-up{animation:fadeUp .45s ease both} .fade-in{animation:fadeIn .35s ease both} .shake{animation:shake .4s ease}

  /* LAYOUT */
  .app-shell{display:flex;min-height:100vh}
  .nav{position:fixed;top:0;left:0;right:0;z-index:100;height:62px;display:flex;align-items:center;justify-content:space-between;padding:0 24px;background:rgba(8,11,18,0.88);backdrop-filter:blur(18px);border-bottom:1px solid var(--border)}
  .nav-logo{display:flex;align-items:center;gap:10px;font-family:var(--font-head);font-size:22px;font-weight:700;color:var(--text);cursor:pointer}
  .nav-logo-icon{width:32px;height:32px;background:linear-gradient(135deg,var(--accent),var(--accent2));border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:var(--glow)}
  .nav-links{display:flex;align-items:center;gap:6px}
  .nav-link{padding:7px 14px;border-radius:var(--radius-sm);font-size:14px;font-weight:500;color:var(--muted);background:none;border:none;cursor:pointer;transition:var(--tr);font-family:var(--font-body)}
  .nav-link:hover{color:var(--text);background:rgba(255,255,255,0.06)} .nav-link.active{color:var(--accent)}
  .btn-nav-cta{padding:8px 18px;border-radius:var(--radius-sm);background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;font-weight:600;font-size:14px;border:none;cursor:pointer;transition:var(--tr);font-family:var(--font-body);box-shadow:0 0 15px rgba(56,189,248,0.25)}
  .btn-nav-cta:hover{transform:translateY(-1px);box-shadow:var(--glow)}
  .nav-mobile-menu{display:none;background:none;border:none;color:var(--text);font-size:22px;cursor:pointer;padding:4px}

  /* SIDEBAR */
  .sidebar{width:220px;flex-shrink:0;padding:82px 12px 24px;background:var(--bg2);border-right:1px solid var(--border);position:fixed;top:0;bottom:0;left:0;display:flex;flex-direction:column;gap:4px;z-index:50;transition:transform .3s ease;overflow-y:auto}
  .sidebar-section{font-size:10px;font-weight:600;letter-spacing:.12em;color:var(--muted);text-transform:uppercase;padding:14px 12px 6px}
  .sidebar-link{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:var(--radius-sm);color:var(--muted);font-size:14px;font-weight:500;background:none;border:none;cursor:pointer;width:100%;text-align:left;transition:var(--tr);font-family:var(--font-body)}
  .sidebar-link:hover{color:var(--text);background:rgba(255,255,255,0.05)}
  .sidebar-link.active{color:var(--accent);background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.15)}
  .sidebar-link .icon{font-size:16px;width:20px;text-align:center}
  .sidebar-badge{margin-left:auto;font-size:10px;font-weight:600;padding:2px 7px;border-radius:20px;background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff}

  /* MAIN */
  .main{margin-left:220px;padding-top:62px;flex:1;min-height:100vh}
  .page{padding:32px;max-width:1200px}

  /* CARDS */
  .card{background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);padding:24px;transition:var(--tr)}
  .card:hover{border-color:var(--border2)}
  .card-glow{box-shadow:inset 0 1px 0 rgba(255,255,255,0.05),0 4px 24px rgba(0,0,0,0.3)}
  .card-accent{border-left:3px solid var(--accent)} .card-gold{border-left:3px solid var(--gold)}
  .card-green{border-left:3px solid var(--green)}   .card-red{border-left:3px solid var(--red)}
  .card-purple{border-left:3px solid var(--accent2)}

  /* GRID */
  .grid-2{display:grid;grid-template-columns:repeat(2,1fr);gap:20px}
  .grid-3{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
  .grid-4{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}

  /* TYPE */
  .page-title{font-family:var(--font-head);font-size:28px;font-weight:700;letter-spacing:.02em;margin-bottom:6px}
  .page-sub{color:var(--muted);font-size:14px;margin-bottom:28px}
  .card-title{font-family:var(--font-head);font-size:16px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;margin-bottom:16px;display:flex;align-items:center;gap:8px}

  /* BUTTONS */
  .btn{display:inline-flex;align-items:center;gap:7px;padding:10px 20px;border-radius:var(--radius-sm);font-size:14px;font-weight:600;cursor:pointer;border:none;transition:var(--tr);font-family:var(--font-body)}
  .btn:disabled{opacity:.5;cursor:not-allowed !important;transform:none !important;box-shadow:none !important}
  .btn-primary{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;box-shadow:0 0 15px rgba(56,189,248,0.2)}
  .btn-primary:not(:disabled):hover{transform:translateY(-2px);box-shadow:var(--glow)}
  .btn-ghost{background:transparent;color:var(--muted);border:1px solid var(--border2)}
  .btn-ghost:not(:disabled):hover{color:var(--text);border-color:var(--accent);background:rgba(56,189,248,0.06)}
  .btn-danger{background:rgba(248,113,113,0.12);color:var(--red);border:1px solid rgba(248,113,113,0.25)}
  .btn-danger:hover{background:rgba(248,113,113,0.2)}
  .btn-gold{background:linear-gradient(135deg,#f59e0b,#fbbf24);color:#000;font-weight:700;box-shadow:0 0 15px rgba(251,191,36,0.25)}
  .btn-gold:not(:disabled):hover{transform:translateY(-2px);box-shadow:0 0 25px rgba(251,191,36,0.4)}

  /* INPUT */
  .input{width:100%;padding:13px 18px;border-radius:var(--radius-sm);background:rgba(255,255,255,0.04);border:1px solid var(--border2);color:var(--text);font-size:15px;font-family:var(--font-body);outline:none;transition:var(--tr)}
  .input:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(56,189,248,0.1)}
  .input::placeholder{color:var(--muted)}
  .input.error{border-color:var(--red);box-shadow:0 0 0 3px rgba(248,113,113,0.1)}

  /* BADGES */
  .badge{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:20px;font-size:12px;font-weight:600}
  .badge-blue  {background:rgba(56,189,248,0.12); color:var(--accent); border:1px solid rgba(56,189,248,0.2)}
  .badge-green {background:rgba(52,211,153,0.12); color:var(--green);  border:1px solid rgba(52,211,153,0.2)}
  .badge-red   {background:rgba(248,113,113,0.12);color:var(--red);    border:1px solid rgba(248,113,113,0.2)}
  .badge-gold  {background:rgba(251,191,36,0.12); color:var(--gold);   border:1px solid rgba(251,191,36,0.2)}
  .badge-purple{background:rgba(129,140,248,0.12);color:var(--accent2);border:1px solid rgba(129,140,248,0.2)}

  /* PROGRESS */
  .progress-bar{height:6px;background:rgba(255,255,255,0.07);border-radius:99px;overflow:hidden}
  .progress-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,var(--accent),var(--accent2));transition:width 1s cubic-bezier(.4,0,.2,1);box-shadow:0 0 8px rgba(56,189,248,0.4)}
  .progress-fill.green{background:linear-gradient(90deg,#34d399,#6ee7b7)}
  .progress-fill.red  {background:linear-gradient(90deg,#f87171,#fb923c)}
  .progress-fill.gold {background:linear-gradient(90deg,#fbbf24,#f59e0b)}

  /* STAT CARD */
  .stat-card{background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);padding:20px 22px;position:relative;overflow:hidden;animation:fadeUp .5s ease both}
  .stat-card::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,var(--accent),transparent);opacity:.6}
  .stat-label{font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:8px}
  .stat-value{font-family:var(--font-head);font-size:34px;font-weight:700;line-height:1;animation:countUp .6s ease}
  .stat-sub{font-size:12px;color:var(--muted);margin-top:6px}
  .stat-trend{display:flex;align-items:center;gap:4px;font-size:12px;font-weight:600;margin-top:8px}
  .trend-up{color:var(--green)} .trend-down{color:var(--red)}

  /* SCORE RING */
  .score-ring{position:relative;display:inline-flex;align-items:center;justify-content:center}
  .score-ring svg{transform:rotate(-90deg)}
  .score-ring-label{position:absolute;text-align:center;font-family:var(--font-head)}

  /* CR CARDS */
  .card-row{display:flex;gap:8px;flex-wrap:wrap}
  .cr-card{width:52px;height:62px;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:22px;position:relative;background:var(--bg3);border:1px solid var(--border2);cursor:pointer;transition:var(--tr)}
  .cr-card:hover{transform:translateY(-4px) scale(1.05);border-color:var(--accent);box-shadow:var(--glow)}
  .cr-card-cost{position:absolute;bottom:3px;right:5px;font-size:11px;font-weight:700;color:var(--accent);font-family:var(--font-head)}

  /* ARCHETYPE */
  .archetype{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:3px 9px;border-radius:4px}
  .arch-bait    {background:rgba(248,113,113,0.15);color:#f87171}
  .arch-cycle   {background:rgba(56,189,248,0.15); color:#38bdf8}
  .arch-control {background:rgba(129,140,248,0.15);color:#818cf8}
  .arch-beatdown{background:rgba(251,191,36,0.15); color:#fbbf24}
  .arch-siege   {background:rgba(52,211,153,0.15); color:#34d399}

  /* SPINNER */
  .spinner{border-radius:50%;border:3px solid rgba(56,189,248,0.15);border-top-color:var(--accent);animation:spin .8s linear infinite}

  .divider{height:1px;background:var(--border);margin:20px 0}

  /* PAYWALL */
  .paywall-blur{filter:blur(4px);pointer-events:none;user-select:none}
  .paywall-overlay{position:absolute;inset:0;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:radial-gradient(ellipse at center,rgba(8,11,18,0.93) 0%,rgba(8,11,18,0.75) 100%);border-radius:var(--radius);text-align:center;padding:32px}
  .paywall-icon{font-size:36px} .paywall-title{font-family:var(--font-head);font-size:20px;font-weight:700}
  .paywall-sub{color:var(--muted);font-size:13px;max-width:260px;line-height:1.5}

  /* INSIGHT / COACH */
  .insight{background:rgba(56,189,248,0.05);border:1px solid rgba(56,189,248,0.15);border-radius:var(--radius-sm);padding:14px 16px;display:flex;gap:12px;align-items:flex-start;animation:fadeUp .5s ease both;margin-bottom:8px}
  .insight:last-child{margin-bottom:0}
  .insight-icon{font-size:18px;flex-shrink:0;margin-top:2px}
  .insight-text{font-size:14px;line-height:1.55;color:var(--text)}
  .insight-text strong{color:var(--accent)}
  .coach-bubble{background:linear-gradient(135deg,rgba(129,140,248,0.08),rgba(56,189,248,0.05));border:1px solid rgba(129,140,248,0.2);border-radius:var(--radius);padding:18px 20px;position:relative;overflow:hidden;margin-bottom:10px}
  .coach-bubble:last-child{margin-bottom:0}
  .coach-bubble::before{content:'"';font-size:80px;font-family:Georgia,serif;color:rgba(129,140,248,0.15);position:absolute;top:-10px;left:10px;line-height:1}
  .coach-text{font-size:14px;font-style:italic;color:var(--text);line-height:1.6;position:relative;z-index:1}
  .coach-text strong{color:var(--accent2);font-style:normal}
  .coach-sig{display:flex;align-items:center;gap:8px;margin-top:10px}
  .coach-avatar{width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,var(--accent2),var(--accent));display:flex;align-items:center;justify-content:center;font-size:12px}
  .coach-name{font-size:12px;font-weight:600;color:var(--accent2)}

  /* PLAN CARDS */
  .plan-card{background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);padding:28px;position:relative;transition:var(--tr);display:flex;flex-direction:column}
  .plan-card:hover{border-color:var(--border2);transform:translateY(-2px)}
  .plan-card.featured{border-color:var(--accent);box-shadow:0 0 30px rgba(56,189,248,0.12),inset 0 1px 0 rgba(56,189,248,0.1)}
  .plan-card.top{border-color:var(--gold);box-shadow:0 0 30px rgba(251,191,36,0.14),inset 0 1px 0 rgba(251,191,36,0.08)}
  .plan-badge{position:absolute;top:-12px;left:50%;transform:translateX(-50%);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:4px 14px;border-radius:20px;white-space:nowrap;color:#fff}
  .plan-badge.blue{background:linear-gradient(135deg,var(--accent),var(--accent2))}
  .plan-badge.gold{background:linear-gradient(135deg,#f59e0b,#fbbf24);color:#000}
  .plan-name{font-family:var(--font-head);font-size:22px;font-weight:700;margin-bottom:4px}
  .plan-price{font-family:var(--font-head);font-size:42px;font-weight:700;line-height:1;margin:12px 0 4px}
  .plan-price span{font-size:16px;color:var(--muted);font-family:var(--font-body)}
  .plan-features{list-style:none;display:flex;flex-direction:column;gap:10px;margin:20px 0;flex:1}
  .plan-features li{display:flex;align-items:flex-start;gap:9px;font-size:14px;color:var(--muted)}
  .plan-features li.included{color:var(--text)}
  .plan-features li .check{color:var(--green);flex-shrink:0;margin-top:2px}
  .plan-features li .cross{color:var(--muted);flex-shrink:0;margin-top:2px}

  /* PROMO */
  .promo-applied{background:linear-gradient(135deg,rgba(52,211,153,0.08),rgba(56,189,248,0.05));border:1px solid rgba(52,211,153,0.25);border-radius:var(--radius-sm);padding:12px 16px;display:flex;align-items:center;gap:10px;margin-bottom:20px;animation:fadeUp .3s ease}

  /* MATCHUP */
  .matchup-row{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border)}
  .matchup-row:last-child{border-bottom:none}
  .matchup-vs{font-size:13px;color:var(--muted);width:130px;flex-shrink:0}
  .matchup-bar{flex:1;height:8px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden}
  .matchup-fill{height:100%;border-radius:99px;transition:width 1s cubic-bezier(.4,0,.2,1)}
  .matchup-pct{font-family:var(--font-head);font-size:14px;font-weight:700;width:40px;text-align:right;flex-shrink:0}

  /* META DECK */
  .meta-deck-card{background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);padding:22px;transition:var(--tr);cursor:pointer}
  .meta-deck-card:hover{border-color:var(--border2);transform:translateY(-2px);box-shadow:0 8px 32px rgba(0,0,0,0.3)}
  .mini-card{width:44px;height:50px;border-radius:7px;background:var(--bg3);border:1px solid var(--border);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:18px;position:relative;transition:var(--tr)}
  .mini-card:hover{border-color:var(--accent);transform:scale(1.1)}
  .mini-cost{position:absolute;bottom:2px;right:3px;font-size:9px;font-weight:700;color:var(--accent)}

  /* HERO */
  .hero{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:80px 24px;text-align:center;position:relative;overflow:hidden}
  .hero-bg{position:absolute;inset:0;z-index:0;background:radial-gradient(ellipse 80% 60% at 50% 30%,rgba(56,189,248,0.06) 0%,transparent 70%),radial-gradient(ellipse 60% 40% at 80% 60%,rgba(129,140,248,0.05) 0%,transparent 60%)}
  .hero-grid{position:absolute;inset:0;z-index:0;background-image:linear-gradient(rgba(56,189,248,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(56,189,248,0.04) 1px,transparent 1px);background-size:60px 60px;mask-image:radial-gradient(ellipse 80% 80% at 50% 50%,black 20%,transparent 70%)}
  .hero-content{position:relative;z-index:1;max-width:720px}
  .hero-eyebrow{display:inline-flex;align-items:center;gap:8px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.2);padding:6px 16px;border-radius:20px;font-size:13px;font-weight:600;color:var(--accent);margin-bottom:28px;letter-spacing:.06em;text-transform:uppercase}
  .hero-title{font-family:var(--font-head);font-size:clamp(42px,7vw,72px);font-weight:700;line-height:1.05;letter-spacing:-.01em;margin-bottom:20px}
  .hero-title .gradient{background:linear-gradient(135deg,var(--accent) 0%,var(--accent2) 50%,var(--accent3) 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
  .hero-sub{font-size:18px;color:var(--muted);line-height:1.6;margin-bottom:40px;max-width:540px;margin-left:auto;margin-right:auto}
  .hero-search{display:flex;gap:12px;max-width:500px;margin:0 auto 40px}
  .hero-search .input{flex:1;font-size:16px;padding:14px 20px}
  .hero-search .btn{flex-shrink:0;padding:14px 24px;font-size:15px}
  .hero-stats{display:flex;justify-content:center;gap:40px;flex-wrap:wrap}
  .hero-stat-val{font-family:var(--font-head);font-size:28px;font-weight:700;color:var(--accent)}
  .hero-stat-label{font-size:13px;color:var(--muted);margin-top:2px;text-align:center}

  /* FEATURES */
  .features-strip{padding:80px 40px;background:var(--bg2);border-top:1px solid var(--border);border-bottom:1px solid var(--border)}
  .features-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:32px;max-width:1100px;margin:0 auto}
  .feature-icon{width:56px;height:56px;border-radius:14px;margin:0 auto 16px;background:linear-gradient(135deg,rgba(56,189,248,0.12),rgba(129,140,248,0.12));border:1px solid rgba(56,189,248,0.15);display:flex;align-items:center;justify-content:center;font-size:26px}
  .feature-title{font-family:var(--font-head);font-size:18px;font-weight:700;margin-bottom:8px;text-align:center}
  .feature-desc{font-size:14px;color:var(--muted);line-height:1.6;text-align:center}

  /* TOAST */
  .toast{position:fixed;bottom:24px;right:24px;z-index:999;background:var(--bg2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:14px 20px;display:flex;align-items:center;gap:10px;box-shadow:0 8px 32px rgba(0,0,0,0.4);animation:fadeUp .3s ease;font-size:14px;max-width:380px}
  .toast.error{border-color:rgba(248,113,113,0.4)} .toast.success{border-color:rgba(52,211,153,0.35)}

  /* MODAL */
  .modal-backdrop{position:fixed;inset:0;background:rgba(0,0,0,0.72);z-index:200;display:flex;align-items:center;justify-content:center;padding:24px}
  .modal{width:100%;max-width:440px}

  /* MOBILE */
  @media(max-width:768px){
    .sidebar{transform:translateX(-100%)} .sidebar.open{transform:translateX(0)}
    .main{margin-left:0} .page{padding:20px 16px}
    .grid-2,.grid-3,.grid-4{grid-template-columns:1fr}
    .features-grid{grid-template-columns:1fr}
    .hero-search{flex-direction:column} .hero-stats{gap:24px}
    .nav-links{display:none} .nav-mobile-menu{display:block}
  }
`;

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const MOCK_PLAYER = {
  tag:"#2PP", name:"ClashKing99", trophies:6840, arena:"Master II",
  wins:312, losses:198, draws:14, level:14,
  currentDeck:[
    {name:"Hog Rider",emoji:"🐗",cost:4},{name:"Musketeer",emoji:"🔫",cost:4},
    {name:"Ice Golem",emoji:"❄️",cost:2},{name:"Fireball",emoji:"🔥",cost:4},
    {name:"Skeletons",emoji:"💀",cost:1},{name:"Ice Spirit",emoji:"🧊",cost:1},
    {name:"Cannon",emoji:"💣",cost:3},{name:"The Log",emoji:"🪵",cost:2},
  ],
  synergy:82, winCondition:90, defense:68, meta:75, avgElixir:2.6,
};

const META_DECKS = [
  {id:1,name:"Hog Cycle",archetype:"cycle",trophyRange:"6000+",winRate:"56.2%",use:"14.3%",difficulty:"Easy",
    cards:[{e:"🐗",c:4},{e:"🔫",c:4},{e:"❄️",c:2},{e:"🔥",c:4},{e:"💀",c:1},{e:"🧊",c:1},{e:"💣",c:3},{e:"🪵",c:2}],
    description:"Fast cycle with Hog Rider as win condition. Cycle quickly and maintain elixir advantage."},
  {id:2,name:"Miner Control",archetype:"control",trophyRange:"5000+",winRate:"54.8%",use:"11.2%",difficulty:"Hard",
    cards:[{e:"⛏️",c:3},{e:"🧲",c:4},{e:"🏹",c:3},{e:"🌪",c:4},{e:"🧙",c:4},{e:"🐉",c:4},{e:"🗡️",c:3},{e:"💀",c:1}],
    description:"Chip away with Miner while controlling pushes. Requires precise placement and timing."},
  {id:3,name:"Goblin Bait",archetype:"bait",trophyRange:"5500+",winRate:"53.1%",use:"9.8%",difficulty:"Medium",
    cards:[{e:"🎯",c:3},{e:"🏹",c:3},{e:"👺",c:2},{e:"🥁",c:3},{e:"💣",c:3},{e:"🪵",c:2},{e:"🌋",c:6},{e:"🐉",c:4}],
    description:"Force opponent to burn spell counters on Goblins, then punish with Barrel."},
  {id:4,name:"Golem Beatdown",archetype:"beatdown",trophyRange:"5000+",winRate:"51.4%",use:"8.1%",difficulty:"Medium",
    cards:[{e:"🗿",c:8},{e:"🌑",c:5},{e:"🧙",c:4},{e:"🔮",c:5},{e:"💜",c:4},{e:"⚡",c:4},{e:"🪵",c:2},{e:"💀",c:1}],
    description:"Build massive pushes behind Golem. Win through raw elixir investment."},
  {id:5,name:"X-Bow Siege",archetype:"siege",trophyRange:"6500+",winRate:"52.9%",use:"6.4%",difficulty:"Hard",
    cards:[{e:"🏹",c:6},{e:"❄️",c:2},{e:"💎",c:3},{e:"🧊",c:1},{e:"💀",c:1},{e:"🌪",c:4},{e:"🔫",c:4},{e:"🪵",c:2}],
    description:"Cycle back to X-Bow and chip towers while your opponent can't break through."},
  {id:6,name:"LavaLoon",archetype:"beatdown",trophyRange:"5500+",winRate:"50.2%",use:"7.3%",difficulty:"Medium",
    cards:[{e:"🌋",c:7},{e:"🎈",c:5},{e:"🦇",c:2},{e:"🏹",c:3},{e:"🧊",c:1},{e:"💀",c:1},{e:"🔮",c:5},{e:"🌑",c:5}],
    description:"Send LavaHound then Balloon for an overwhelming air push."},
];

const GHOST_INSIGHTS = [
  {icon:"⚡",text:"You consistently <strong>overcommit in single elixir</strong> — 73% of losses happen before double elixir."},
  {icon:"🎯",text:"<strong>Hog Rider win rate drops 34%</strong> when played before 1:30. Patience early is your #1 fix."},
  {icon:"🛡️",text:"<strong>Defensive breakdowns</strong> vs cycle decks cause 41% of losses — cycle back faster to stop second Hog."},
  {icon:"💡",text:"You excel in <strong>double elixir</strong> — 68% win rate after 2x. Build toward that advantage earlier."},
];

const LOSS_REASONS = [
  {reason:"Early overcommit",pct:38,color:"red"},
  {reason:"Elixir inefficiency",pct:28,color:"gold"},
  {reason:"Poor win-con timing",pct:19,color:""},
  {reason:"Defensive breakdown",pct:15,color:"green"},
];

// ─── SHARED COMPONENTS ────────────────────────────────────────────────────────
function ScoreRing({score,size=90,color="#38bdf8"}) {
  const r=(size-12)/2, circ=2*Math.PI*r, fill=(score/100)*circ;
  return (
    <div className="score-ring" style={{width:size,height:size}}>
      <svg width={size} height={size}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={6}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={6}
          strokeDasharray={`${fill} ${circ}`} strokeLinecap="round"
          style={{filter:`drop-shadow(0 0 6px ${color}88)`,transition:"stroke-dasharray 1s ease"}}/>
      </svg>
      <div className="score-ring-label">
        <div style={{fontSize:size*0.22,fontFamily:"var(--font-head)",fontWeight:700}}>{score}</div>
      </div>
    </div>
  );
}

function ProgressBar({value,color="",label,showPct=true}) {
  return (
    <div style={{marginBottom:12}}>
      {label && (
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
          <span style={{fontSize:13,color:"var(--muted)"}}>{label}</span>
          {showPct && <span style={{fontSize:13,fontWeight:600}}>{value}%</span>}
        </div>
      )}
      <div className="progress-bar"><div className={`progress-fill ${color}`} style={{width:`${value}%`}}/></div>
    </div>
  );
}

function CRCard({card}) {
  return (
    <div className="cr-card" title={card.name}>
      <span style={{fontSize:22}}>{card.emoji}</span>
      <span className="cr-card-cost">{card.cost}</span>
    </div>
  );
}

function LossAutopsy({locked}) {
  return (
    <div className="card card-glow" style={{position:"relative"}}>
      <div className="card-title">🔍 Loss Autopsy</div>
      <div className={locked?"paywall-blur":""}>
        <div style={{marginBottom:16}}>
          {LOSS_REASONS.map((r,i)=><ProgressBar key={i} value={r.pct} label={r.reason} color={r.color}/>)}
        </div>
        <div className="insight">
          <span className="insight-icon">⚠️</span>
          <span className="insight-text"><strong>Key pattern:</strong> You lose 73% of games where your win condition is played before 1:30.</span>
        </div>
      </div>
      {locked && (
        <div className="paywall-overlay">
          <div className="paywall-icon">🔒</div>
          <div className="paywall-title">Unlock Loss Autopsy</div>
          <div className="paywall-sub">See exactly why you're losing and fix it. Climb tier required.</div>
        </div>
      )}
    </div>
  );
}

function GhostInsights({locked}) {
  return (
    <div className="card card-glow" style={{position:"relative"}}>
      <div className="card-title">🧠 Ghost Coach Insights</div>
      <div className={locked?"paywall-blur":""}>
        {GHOST_INSIGHTS.map((ins,i)=>(
          <div key={i} className="coach-bubble">
            <p className="coach-text" dangerouslySetInnerHTML={{__html:`${ins.icon} ${ins.text}`}}/>
            <div className="coach-sig">
              <div className="coach-avatar">🤖</div>
              <span className="coach-name">Ghost Coach AI</span>
            </div>
          </div>
        ))}
      </div>
      {locked && (
        <div className="paywall-overlay">
          <div className="paywall-icon">🔒</div>
          <div className="paywall-title">Climb Tier Required</div>
          <div className="paywall-sub">Unlock AI coaching that analyzes your real gameplay patterns.</div>
        </div>
      )}
    </div>
  );
}

// ─── PAGE: HOME ───────────────────────────────────────────────────────────────
function HomePage({onSearch, onNav}) {
  const [tag,setTag]=useState("");
  return (
    <div style={{overflowY:"auto",height:"100vh"}}>
      <div className="hero">
        <div className="hero-bg"/><div className="hero-grid"/>
        <div className="hero-content fade-up">
          <div className="hero-eyebrow">⚡ Clash Royale Analytics Platform</div>
          <h1 className="hero-title">Stop Guessing.<br/><span className="gradient">Start Climbing.</span></h1>
          <p className="hero-sub">ClutchIQ analyzes your gameplay, explains why you're losing, and gives you an AI coach that actually understands Clash Royale.</p>
          <div className="hero-search">
            <input className="input" placeholder="Enter player tag — #2PP..." value={tag}
              onChange={e=>setTag(e.target.value)} onKeyDown={e=>e.key==="Enter"&&onSearch(tag)}/>
            <button className="btn btn-primary" onClick={()=>onSearch(tag)}>Analyze ⚡</button>
          </div>
          <div className="hero-stats">
            {[["128K+","Players Analyzed"],["94%","Accuracy Rate"],["4.2 avg","Trophy Gains/Week"],["#1","Clash Analytics"]].map(([v,l])=>(
              <div key={l}><div className="hero-stat-val">{v}</div><div className="hero-stat-label">{l}</div></div>
            ))}
          </div>
        </div>
      </div>

      <div className="features-strip">
        <div style={{textAlign:"center",marginBottom:48}}>
          <div className="hero-eyebrow" style={{display:"inline-flex"}}>Why ClutchIQ</div>
          <h2 style={{fontFamily:"var(--font-head)",fontSize:"clamp(28px,4vw,40px)",fontWeight:700,marginTop:16,marginBottom:12}}>Every tool you need to rank up</h2>
          <p style={{color:"var(--muted)",fontSize:16,maxWidth:500,margin:"0 auto"}}>Built for serious players who want to understand the game deeply.</p>
        </div>
        <div className="features-grid">
          {[["📊","Performance Breakdown","Win/loss patterns, elixir efficiency, and crown rate at a glance."],
            ["🧠","Ghost Coach AI","Personalized AI coaching based on your actual game data and patterns."],
            ["🃏","Deck Optimizer","Full explanations of WHY a deck works for your style — not just card lists."],
            ["🔍","Loss Autopsy","Pinpoint the exact moments causing your losses, down to elixir timing."],
            ["⚔️","Matchup Engine","How your deck performs against every archetype and how to adjust."],
            ["🏆","Meta Tracker","Live-updated meta decks ranked by win rate, usage, and trophy range."],
          ].map(([icon,title,desc],i)=>(
            <div key={i} style={{animationDelay:`${i*0.1}s`}}>
              <div className="feature-icon">{icon}</div>
              <div className="feature-title">{title}</div>
              <div className="feature-desc">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{padding:"80px 40px",textAlign:"center",background:"var(--bg)"}}>
        <h2 style={{fontFamily:"var(--font-head)",fontSize:"clamp(24px,4vw,38px)",fontWeight:700,marginBottom:16}}>
          Ready to stop losing to <span style={{color:"var(--accent)"}}>the same mistakes?</span>
        </h2>
        <p style={{color:"var(--muted)",fontSize:16,maxWidth:440,margin:"0 auto 32px"}}>Enter your tag and get your full performance report in seconds. Free to start.</p>
        <div style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap"}}>
          <button className="btn btn-primary" style={{fontSize:16,padding:"14px 32px"}} onClick={()=>onSearch("#2PP")}>Try Demo Profile ⚡</button>
          <button className="btn btn-ghost"   style={{fontSize:16,padding:"14px 32px"}} onClick={()=>onNav("pricing")}>View Pricing</button>
        </div>
      </div>
    </div>
  );
}

// ─── PAGE: DASHBOARD ──────────────────────────────────────────────────────────
function DashboardPage({player,tier,tagLastChanged,onChangeTag}) {
  const locked=tier==="free";
  const winRate=Math.round((player.wins/(player.wins+player.losses))*100);
  const tagLock=canChangeTag(tagLastChanged,tier);

  return (
    <div className="page">
      {/* Header */}
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:28,flexWrap:"wrap",gap:16}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{width:48,height:48,borderRadius:12,background:"linear-gradient(135deg,var(--accent),var(--accent2))",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22}}>👑</div>
          <div>
            <div style={{fontFamily:"var(--font-head)",fontSize:22,fontWeight:700}}>{player.name}</div>
            <div style={{display:"flex",alignItems:"center",gap:8,marginTop:3,flexWrap:"wrap"}}>
              <span style={{color:"var(--muted)",fontSize:13}}>{player.tag} · {player.arena}</span>
              <button className="btn btn-ghost" style={{padding:"3px 10px",fontSize:11}}
                onClick={onChangeTag} disabled={!tagLock.allowed}
                title={!tagLock.allowed?`Tag locked for ${tagLock.daysLeft} more days`:"Change player tag"}>
                {tagLock.allowed?"✏️ Change Tag":`🔒 ${tagLock.daysLeft}d`}
              </button>
            </div>
            {!tagLock.allowed && (
              <div style={{fontSize:12,color:"var(--gold)",marginTop:3}}>
                ⏳ Tag locked for <strong>{tagLock.daysLeft} more days</strong>
                {tier!=="pro"&&<span style={{color:"var(--muted)"}}> · Pro users change anytime</span>}
              </div>
            )}
          </div>
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <span className="badge badge-blue">Level {player.level}</span>
          <span className="badge badge-gold">🏆 {player.trophies}</span>
          <span className={`badge ${winRate>=55?"badge-green":winRate>=45?"badge-blue":"badge-red"}`}>{winRate}% WR</span>
        </div>
      </div>

      {/* Free tier upgrade prompt */}
      {locked && (
        <div style={{background:"linear-gradient(135deg,rgba(56,189,248,0.07),rgba(129,140,248,0.07))",border:"1px solid rgba(56,189,248,0.2)",borderRadius:"var(--radius)",padding:"16px 20px",display:"flex",alignItems:"center",gap:12,marginBottom:24,animation:"fadeUp .4s ease both"}}>
          <span style={{fontSize:20}}>⚡</span>
          <div style={{flex:1}}>
            <div style={{fontWeight:600,marginBottom:2}}>You're on the Free tier</div>
            <div style={{fontSize:13,color:"var(--muted)"}}>Unlock Loss Autopsy, Ghost Coach & matchup analysis with Climb — $5/mo.</div>
          </div>
          <button className="btn btn-primary" style={{flexShrink:0}}>Upgrade</button>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid-4" style={{marginBottom:24}}>
        {[
          {label:"Trophy Count",value:player.trophies.toLocaleString(),sub:"Master II",trend:"+82 this week",up:true,c:"var(--gold)"},
          {label:"Win Rate",value:`${winRate}%`,sub:`${player.wins}W / ${player.losses}L`,trend:"+2.1% vs last week",up:true,c:"var(--green)"},
          {label:"Avg Elixir",value:player.avgElixir,sub:"Current deck",trend:"Lower = faster",up:false,c:"var(--accent)"},
          {label:"Games Played",value:player.wins+player.losses+player.draws,sub:"All-time",trend:null,c:"var(--text)"},
        ].map((s,i)=>(
          <div key={i} className="stat-card" style={{animationDelay:`${i*0.08}s`}}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{color:s.c}}>{s.value}</div>
            <div className="stat-sub">{s.sub}</div>
            {s.trend&&<div className={`stat-trend ${s.up?"trend-up":"trend-down"}`}><span>{s.up?"↑":"→"}</span>{s.trend}</div>}
          </div>
        ))}
      </div>

      {/* Deck + diagnosis */}
      <div className="grid-2" style={{marginBottom:24}}>
        <div className="card card-glow card-accent">
          <div className="card-title">🃏 Current Deck</div>
          <div className="card-row" style={{marginBottom:20}}>
            {player.currentDeck.map((c,i)=><CRCard key={i} card={c}/>)}
          </div>
          <div className="divider"/>
          <div style={{display:"flex",justifyContent:"space-around",marginBottom:20}}>
            {[{l:"Synergy",s:player.synergy,c:"#38bdf8"},{l:"Win Con",s:player.winCondition,c:"#34d399"},{l:"Defense",s:player.defense,c:"#818cf8"},{l:"Meta",s:player.meta,c:"#fbbf24"}].map(({l,s,c})=>(
              <div key={l} style={{textAlign:"center"}}>
                <ScoreRing score={s} size={68} color={c}/>
                <div style={{fontSize:11,color:"var(--muted)",marginTop:6,fontWeight:600,letterSpacing:".05em",textTransform:"uppercase"}}>{l}</div>
              </div>
            ))}
          </div>
          <div className="insight">
            <span className="insight-icon">✅</span>
            <span className="insight-text">Solid cycle deck. Consider swapping <strong>Cannon</strong> for <strong>Tesla</strong> for better ground defense coverage.</span>
          </div>
        </div>

        <div style={{display:"flex",flexDirection:"column",gap:20}}>
          <div className="card card-glow card-red">
            <div className="card-title">⚠️ Stuck Point Diagnosis</div>
            <div style={{fontFamily:"var(--font-head)",fontSize:18,marginBottom:12}}>
              Stuck at <span style={{color:"var(--accent)"}}>6,800–6,900</span> trophies
            </div>
            <div className="insight"><span className="insight-icon">🎯</span><span className="insight-text"><strong>Primary weakness:</strong> Early game elixir mismanagement</span></div>
            <div className="insight" style={{background:"rgba(248,113,113,0.05)",borderColor:"rgba(248,113,113,0.2)"}}>
              <span className="insight-icon">📉</span><span className="insight-text">Winning <strong>double elixir</strong> but bleeding in <strong>single elixir</strong></span>
            </div>
          </div>
          <div className="card card-glow card-green">
            <div className="card-title">📈 Your Strengths</div>
            {[["Counter-push execution",88],["Spell efficiency",79],["Late-game pressure",84]].map(([l,v])=>(
              <ProgressBar key={l} label={l} value={v} color="green"/>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-2" style={{marginBottom:24}}>
        <LossAutopsy locked={locked}/>
        <GhostInsights locked={locked}/>
      </div>

      {/* Matchup */}
      <div className="card card-glow" style={{position:"relative"}}>
        <div className="card-title">⚔️ Deck Matchup Overview</div>
        <div className={locked?"paywall-blur":""}>
          {[{vs:"Hog Cycle",pct:62,color:"#34d399"},{vs:"Goblin Bait",pct:71,color:"#34d399"},
            {vs:"Miner Control",pct:44,color:"#f87171"},{vs:"Golem Beatdown",pct:38,color:"#f87171"},
            {vs:"LavaLoon",pct:55,color:"#fbbf24"},{vs:"X-Bow Siege",pct:48,color:"#fbbf24"}].map((m,i)=>(
            <div key={i} className="matchup-row">
              <span className="matchup-vs">{m.vs}</span>
              <div className="matchup-bar"><div className="matchup-fill" style={{width:`${m.pct}%`,background:m.color,boxShadow:`0 0 6px ${m.color}66`}}/></div>
              <span className="matchup-pct" style={{color:m.color}}>{m.pct}%</span>
            </div>
          ))}
        </div>
        {locked && (
          <div className="paywall-overlay">
            <div className="paywall-icon">⚔️</div>
            <div className="paywall-title">Full Matchup Analysis</div>
            <div className="paywall-sub">Win rates against every archetype + counter strategies. Climb tier required.</div>
            <button className="btn btn-primary">Unlock for $5/mo</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── PAGE: META DECKS ─────────────────────────────────────────────────────────
function MetaDecksPage() {
  const [filter,setFilter]=useState("all");
  const [expanded,setExpanded]=useState(null);
  const filtered=filter==="all"?META_DECKS:META_DECKS.filter(d=>d.archetype===filter);
  return (
    <div className="page">
      <div className="page-title">🏆 Meta Decks</div>
      <div className="page-sub">Current season's top-performing decks — updated weekly</div>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:24}}>
        {["all","cycle","control","bait","beatdown","siege"].map(a=>(
          <button key={a} className={`btn ${filter===a?"btn-primary":"btn-ghost"}`} style={{padding:"8px 16px",textTransform:"capitalize"}} onClick={()=>setFilter(a)}>
            {a==="all"?"🗂 All Archetypes":a}
          </button>
        ))}
      </div>
      <div className="grid-2">
        {filtered.map((deck,i)=>(
          <div key={deck.id} className="meta-deck-card" style={{animationDelay:`${i*0.08}s`}} onClick={()=>setExpanded(expanded===deck.id?null:deck.id)}>
            <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:14}}>
              <div>
                <div style={{fontFamily:"var(--font-head)",fontSize:18,fontWeight:700,marginBottom:4}}>{deck.name}</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  <span className={`archetype arch-${deck.archetype}`}>{deck.archetype}</span>
                  <span className="badge badge-blue" style={{fontSize:11}}>{deck.trophyRange}</span>
                </div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontFamily:"var(--font-head)",fontSize:22,fontWeight:700,color:"var(--green)"}}>{deck.winRate}</div>
                <div style={{fontSize:11,color:"var(--muted)"}}>win rate</div>
              </div>
            </div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}>
              {deck.cards.map((c,j)=><div key={j} className="mini-card"><span>{c.e}</span><span className="mini-cost">{c.c}</span></div>)}
            </div>
            <div style={{display:"flex",gap:16,fontSize:12,color:"var(--muted)"}}>
              <span>📊 {deck.use} usage</span><span>⚔️ {deck.difficulty}</span>
            </div>
            {expanded===deck.id&&(
              <div style={{marginTop:16,animation:"fadeUp .3s ease"}}>
                <div className="divider"/>
                <p style={{fontSize:14,color:"var(--muted)",lineHeight:1.6,marginBottom:16}}>{deck.description}</p>
                <div style={{display:"flex",gap:8}}>
                  <button className="btn btn-primary" style={{flex:1,justifyContent:"center"}}>📋 Full Guide</button>
                  <button className="btn btn-ghost"   style={{flex:1,justifyContent:"center"}}>🔄 Copy Deck</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── PAGE: DECK BUILDER ───────────────────────────────────────────────────────
function DeckBuilderPage({tier,onNav}) {
  const locked=tier==="free";
  const [playstyle,setPlaystyle]=useState("");
  const [generating,setGenerating]=useState(false);
  const [generated,setGenerated]=useState(false);

  const handleGenerate=()=>{
    if(!playstyle.trim())return;
    setGenerating(true);
    setTimeout(()=>{setGenerating(false);setGenerated(true);},1800);
  };

  return (
    <div className="page">
      <div className="page-title">🔧 AI Deck Builder</div>
      <div className="page-sub">Describe your playstyle and get a fully optimized deck with explanations</div>
      {locked?(
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"64px 24px",textAlign:"center",gap:16}}>
          <div style={{fontSize:64,animation:"float 3s ease-in-out infinite"}}>🔒</div>
          <div style={{fontFamily:"var(--font-head)",fontSize:28,fontWeight:700}}>Climb Tier Feature</div>
          <div style={{color:"var(--muted)",fontSize:16,maxWidth:400,lineHeight:1.6}}>The AI Deck Builder generates fully explained, optimized decks based on your playstyle and local meta.</div>
          <div style={{display:"flex",gap:12,flexWrap:"wrap",justifyContent:"center"}}>
            <button className="btn btn-primary" style={{padding:"14px 32px",fontSize:16}} onClick={()=>onNav("pricing")}>Unlock for $5/mo ⚡</button>
            <button className="btn btn-ghost"   style={{padding:"14px 32px",fontSize:16}} onClick={()=>onNav("pricing")}>View Pricing</button>
          </div>
        </div>
      ):(
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:24}}>
          <div style={{display:"flex",flexDirection:"column",gap:16}}>
            <div className="card">
              <div className="card-title">🎮 Describe Your Playstyle</div>
              <textarea className="input" style={{height:120,resize:"vertical"}}
                placeholder="e.g. I like fast-paced aggressive decks. I prefer small spell backup. Avoid heavy beatdown..."
                value={playstyle} onChange={e=>setPlaystyle(e.target.value)}/>
              <div style={{marginTop:12,display:"flex",gap:8,flexWrap:"wrap"}}>
                {["Fast Cycle","Control","Beatdown","Bait","Spell Cycle"].map(s=>(
                  <button key={s} className="btn btn-ghost" style={{fontSize:12,padding:"6px 12px"}}
                    onClick={()=>setPlaystyle(s+" — aggressive early game, synergy with small spells")}>{s}</button>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-title">⚙️ Preferences</div>
              {["Spell Backup","Air Defense","Fast Cycle","Hard Counters"].map((opt,i)=>(
                <label key={i} style={{display:"flex",alignItems:"center",gap:10,marginBottom:10,cursor:"pointer"}}>
                  <input type="checkbox" style={{accentColor:"var(--accent)",width:16,height:16}} defaultChecked={i<2}/>
                  <span style={{fontSize:14}}>{opt}</span>
                </label>
              ))}
            </div>
            <button className="btn btn-primary" style={{width:"100%",justifyContent:"center",padding:"14px"}}
              onClick={handleGenerate} disabled={generating||!playstyle.trim()}>
              {generating?<><div className="spinner" style={{width:20,height:20}}/> Generating...</>:"⚡ Generate Optimized Deck"}
            </button>
          </div>
          <div>
            {!generated?(
              <div className="card" style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:400,gap:12,textAlign:"center"}}>
                <div style={{fontSize:48,animation:"float 3s ease-in-out infinite"}}>🃏</div>
                <div style={{fontFamily:"var(--font-head)",fontSize:18,fontWeight:600}}>Your deck will appear here</div>
                <div style={{color:"var(--muted)",fontSize:14}}>Fill in your playstyle and click Generate</div>
              </div>
            ):(
              <div className="card card-glow card-accent fade-up">
                <div className="card-title">✨ Generated: Hog Cycle Pro</div>
                <div className="card-row" style={{marginBottom:16}}>
                  {MOCK_PLAYER.currentDeck.map((c,i)=><CRCard key={i} card={c}/>)}
                </div>
                <div className="divider"/>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16}}>
                  {[["Synergy","82","#38bdf8"],["Win Con","90","#34d399"],["Defense","68","#818cf8"],["Meta","75","#fbbf24"]].map(([l,v,c])=>(
                    <div key={l} style={{background:"var(--bg3)",borderRadius:"var(--radius-sm)",padding:"12px 14px"}}>
                      <div style={{fontSize:11,color:"var(--muted)",fontWeight:600,marginBottom:4}}>{l.toUpperCase()}</div>
                      <div style={{fontFamily:"var(--font-head)",fontSize:22,fontWeight:700,color:c}}>{v}</div>
                    </div>
                  ))}
                </div>
                <div className="insight" style={{marginBottom:10}}>
                  <span className="insight-icon">💡</span>
                  <span className="insight-text">Wins by cycling Hog every 10 elixir. Use <strong>Ice Golem + Hog</strong> on defense to create counter-pushes.</span>
                </div>
                <div className="insight" style={{background:"rgba(52,211,153,0.05)",borderColor:"rgba(52,211,153,0.2)"}}>
                  <span className="insight-icon">⚔️</span>
                  <span className="insight-text">Strong vs <strong>Beatdown</strong>, <strong>Siege</strong>. Weak vs <strong>Miner Control</strong>, <strong>Goblin Drill</strong>.</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── PAGE: PRICING ────────────────────────────────────────────────────────────
function PricingPage({onUpgrade,currentTier}) {
  const [promoInput,setPromoInput]=useState("");
  const [promoResult,setPromoResult]=useState(null);
  const [promoError,setPromoError]=useState("");
  const [shaking,setShaking]=useState(false);

  const triggerShake=()=>{ setShaking(true); setTimeout(()=>setShaking(false),500); };

  const handleApplyPromo=()=>{
    setPromoError("");
    const code=promoInput.trim().toUpperCase();
    if(!code){setPromoError("Enter a promo code first.");return;}
    const result=applyPromo(code,"climb"); // default tier for validation
    if(result.valid){setPromoResult(result);}
    else{setPromoError(result.error);triggerShake();}
  };

  const handleCheckout=(planKey)=>{
    if(promoResult){
      // ELITES1 → always grant Pro; GRANDOPEN → grant selected tier with discount
      const grantedTier=promoResult.promo.type==="free_tier"?"pro":planKey;
      onUpgrade(grantedTier,promoResult);
    } else {
      onUpgrade(planKey,null);
    }
  };

  const getDisplayPrice=(base,key)=>{
    if(!promoResult||base===0) return base===0?"$0":`$${base}`;
    if(promoResult.promo.type==="free_tier"&&key==="pro") return "$0 🎉";
    if(promoResult.promo.type==="percent_off"&&base>0) return `$${(base*0.9).toFixed(2)}`;
    return `$${base}`;
  };

  const plans=[
    {key:"free",name:"Free",base:0,period:"forever",color:"var(--muted)",featured:false,top:false,desc:"Get started for free",
      features:[{t:"Player profile & stats",ok:true},{t:"Meta decks browser",ok:true},{t:"Basic deck scores",ok:true},
        {t:"3 lookups/hour",ok:true},{t:"Change tag once per month",ok:true},{t:"Loss Autopsy",ok:false},
        {t:"Ghost Coach AI",ok:false},{t:"AI Deck Builder",ok:false},{t:"Matchup System",ok:false}]},
    {key:"climb",name:"Climb",base:5,period:"/month",color:"var(--accent)",featured:true,top:false,badge:"Most Popular",bs:"blue",desc:"For serious ladder climbers",
      features:[{t:"Everything in Free",ok:true},{t:"Loss Autopsy (unlimited)",ok:true},{t:"Ghost Coach AI",ok:true},
        {t:"AI Deck Builder",ok:true},{t:"Full matchup breakdown",ok:true},{t:"Clan War deck builder",ok:true},
        {t:"Change tag once per month",ok:true},{t:"Priority coaching",ok:false},{t:"Deep optimization",ok:false}]},
    {key:"pro",name:"Pro",base:10,period:"/month",color:"var(--gold)",featured:false,top:true,badge:"Most Powerful",bs:"gold",desc:"For competitive & tournament players",
      features:[{t:"Everything in Climb",ok:true},{t:"Priority coaching queue",ok:true},{t:"Deep deck optimization",ok:true},
        {t:"Advanced matchup sims",ok:true},{t:"Human coach review",ok:true},{t:"Tournament prep mode",ok:true},
        {t:"Early feature access",ok:true},{t:"Discord Pro role",ok:true},{t:"Change tag anytime ✨",ok:true}]},
  ];

  return (
    <div className="page">
      <div style={{textAlign:"center",marginBottom:40}}>
        <div className="page-title">Unlock Your Full Potential</div>
        <div className="page-sub" style={{fontSize:16,maxWidth:480,margin:"0 auto"}}>Join thousands of players climbing with data-driven insights</div>
      </div>

      {/* PROMO CODE */}
      <div className="card" style={{maxWidth:560,margin:"0 auto 40px",background:"linear-gradient(135deg,rgba(56,189,248,0.05),rgba(129,140,248,0.05))",border:"1px solid rgba(56,189,248,0.2)"}}>
        <div className="card-title" style={{marginBottom:10}}>🎟️ Promo Code</div>
        <p style={{fontSize:13,color:"var(--muted)",marginBottom:14}}>Have a promo code? Apply it before checking out.</p>
        {promoResult?(
          <div className="promo-applied">
            <span style={{fontSize:22}}>🎉</span>
            <div style={{flex:1}}>
              <div style={{fontWeight:700,color:"var(--green)",marginBottom:2}}>Code Applied: {promoInput.toUpperCase()}</div>
              <div style={{fontSize:13,color:"var(--muted)"}}>{promoResult.promo.description}</div>
            </div>
            <button className="btn btn-ghost" style={{padding:"6px 12px",fontSize:12}}
              onClick={()=>{setPromoResult(null);setPromoInput("");}}>Remove</button>
          </div>
        ):(
          <>
            <div style={{display:"flex",gap:8,marginBottom:8}}>
              <input className={`input ${shaking?"shake":""} ${promoError?"error":""}`}
                placeholder="Enter code — e.g. GRANDOPEN"
                value={promoInput}
                onChange={e=>{setPromoInput(e.target.value.toUpperCase());setPromoError("");}}
                onKeyDown={e=>e.key==="Enter"&&handleApplyPromo()}
                style={{textTransform:"uppercase",letterSpacing:".05em",fontWeight:600}}/>
              <button className="btn btn-primary" onClick={handleApplyPromo} style={{flexShrink:0,whiteSpace:"nowrap"}}>Apply</button>
            </div>
            {promoError&&<div style={{color:"var(--red)",fontSize:13,marginBottom:8}}>❌ {promoError}</div>}
            <div style={{fontSize:12,color:"var(--muted)",display:"flex",alignItems:"center",gap:6}}>
              💡 Try{" "}
              <strong style={{color:"var(--accent)",cursor:"pointer"}} onClick={()=>setPromoInput("GRANDOPEN")}>GRANDOPEN</strong>
              {" "}for 10% off any plan at launch
            </div>
          </>
        )}
      </div>

      {/* PLAN CARDS */}
      <div className="grid-3" style={{maxWidth:980,margin:"0 auto",alignItems:"stretch"}}>
        {plans.map((plan,i)=>{
          const isCurrent=currentTier===plan.key;
          const displayPrice=getDisplayPrice(plan.base,plan.key);
          const isDiscounted=promoResult&&plan.base>0&&displayPrice!==`$${plan.base}`;
          return (
            <div key={i} className={`plan-card ${plan.featured?"featured":""} ${plan.top?"top":""}`} style={{animationDelay:`${i*0.1}s`}}>
              {plan.badge&&<div className={`plan-badge ${plan.bs}`}>{plan.badge}</div>}
              <div className="plan-name">{plan.name}</div>
              <div style={{fontSize:13,color:"var(--muted)",marginBottom:4}}>{plan.desc}</div>
              <div className="plan-price" style={{color:plan.color}}>
                {isDiscounted&&<div style={{fontSize:14,color:"var(--muted)",textDecoration:"line-through",fontFamily:"var(--font-body)",marginBottom:2}}>${plan.base}</div>}
                {displayPrice}<span>{plan.period}</span>
              </div>
              <div className="divider"/>
              <ul className="plan-features">
                {plan.features.map((f,j)=>(
                  <li key={j} className={f.ok?"included":""}>
                    <span className={f.ok?"check":"cross"}>{f.ok?"✓":"–"}</span>{f.t}
                  </li>
                ))}
              </ul>
              <button
                className={`btn ${plan.top?"btn-gold":plan.featured?"btn-primary":"btn-ghost"}`}
                style={{width:"100%",justifyContent:"center",padding:"12px"}}
                disabled={isCurrent}
                onClick={()=>handleCheckout(plan.key)}>
                {isCurrent?"✓ Current Plan":plan.key==="free"?"Stay Free":`Start ${plan.name} →`}
              </button>
            </div>
          );
        })}
      </div>
      <div style={{textAlign:"center",marginTop:40,color:"var(--muted)",fontSize:14}}>
        🔒 Secure payments via Stripe &nbsp;·&nbsp; Cancel anytime &nbsp;·&nbsp; 7-day money back guarantee
      </div>
    </div>
  );
}

// ─── PAGE: BILLING ────────────────────────────────────────────────────────────
function BillingPage({tier,tagLastChanged,onNav}) {
  const tagLock=canChangeTag(tagLastChanged,tier);
  const billingAmt=tier==="climb"?"$5.00":tier==="pro"?"$10.00":null;

  return (
    <div className="page">
      <div className="page-title">💳 Billing & Subscription</div>
      <div className="page-sub">Manage your ClutchIQ subscription and account settings</div>
      <div className="grid-2" style={{maxWidth:900}}>

        <div className="card card-glow">
          <div className="card-title">📋 Current Plan</div>
          <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:20}}>
            <div style={{width:56,height:56,borderRadius:12,fontSize:24,display:"flex",alignItems:"center",justifyContent:"center",
              background:tier==="free"?"rgba(107,122,153,0.2)":tier==="climb"?"linear-gradient(135deg,var(--accent),var(--accent2))":"linear-gradient(135deg,#f59e0b,#fbbf24)"}}>
              {tier==="free"?"🎮":tier==="climb"?"⚡":"👑"}
            </div>
            <div>
              <div style={{fontFamily:"var(--font-head)",fontSize:22,fontWeight:700,textTransform:"capitalize"}}>{tier} Tier</div>
              <div style={{color:"var(--muted)",fontSize:13}}>{tier==="free"?"Free forever":tier==="climb"?"$5 / month":"$10 / month"}</div>
            </div>
          </div>
          {tier!=="free"&&(
            <>
              <ProgressBar value={65} label="Billing cycle" color=""/>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:13,color:"var(--muted)",marginTop:4,marginBottom:20}}>
                <span>Next billing: May 28, 2026</span><span>{billingAmt}</span>
              </div>
              <div style={{display:"flex",gap:8}}>
                <button className="btn btn-ghost" style={{flex:1,justifyContent:"center"}} onClick={()=>onNav("pricing")}>Change Plan</button>
                <button className="btn btn-danger" style={{flex:1,justifyContent:"center"}}>Cancel Plan</button>
              </div>
            </>
          )}
          {tier==="free"&&(
            <button className="btn btn-primary" style={{width:"100%",justifyContent:"center"}} onClick={()=>onNav("pricing")}>Upgrade to Climb ⚡</button>
          )}
        </div>

        <div className="card card-glow">
          <div className="card-title">🏷️ Player Tag Settings</div>
          <div style={{marginBottom:14}}>
            <div style={{fontSize:12,color:"var(--muted)",marginBottom:4,fontWeight:600,letterSpacing:".06em",textTransform:"uppercase"}}>Current Tag</div>
            <div style={{fontFamily:"var(--font-head)",fontSize:20,fontWeight:700,color:"var(--accent)"}}>{MOCK_PLAYER.tag}</div>
            <div style={{fontSize:13,color:"var(--muted)",marginTop:2}}>{MOCK_PLAYER.name} · {MOCK_PLAYER.arena}</div>
          </div>
          <div className="divider"/>
          {tier==="pro"?(
            <div className="insight" style={{background:"rgba(251,191,36,0.05)",borderColor:"rgba(251,191,36,0.2)",marginBottom:14}}>
              <span className="insight-icon">👑</span>
              <span className="insight-text"><strong>Pro perk:</strong> Change your player tag at any time, unlimited.</span>
            </div>
          ):(
            <div className="insight" style={{marginBottom:14}}>
              <span className="insight-icon">{tagLock.allowed?"🔓":"🔒"}</span>
              <span className="insight-text">
                {tagLock.allowed?"Your tag is unlocked and can be changed now."
                  :<><strong>Tag locked</strong> — changeable in <strong>{tagLock.daysLeft} days</strong>. Upgrade to Pro to change anytime.</>}
              </span>
            </div>
          )}
          <button className="btn btn-ghost" style={{width:"100%",justifyContent:"center"}} disabled={!tagLock.allowed}>
            {tagLock.allowed?"✏️ Change Player Tag":`🔒 Locked (${tagLock.daysLeft??0}d remaining)`}
          </button>
          {tier!=="pro"&&(
            <div style={{fontSize:12,color:"var(--muted)",textAlign:"center",marginTop:8}}>
              <span style={{color:"var(--gold)",cursor:"pointer"}} onClick={()=>onNav("pricing")}>Upgrade to Pro</span> to change tag anytime
            </div>
          )}
        </div>

        <div className="card card-glow">
          <div className="card-title">🧾 Payment History</div>
          {tier==="free"?(
            <div style={{color:"var(--muted)",fontSize:14,textAlign:"center",padding:"32px 0"}}>No payments yet</div>
          ):(
            [{date:"Apr 28, 2026",status:"Paid"},{date:"Mar 28, 2026",status:"Paid"},{date:"Feb 28, 2026",status:"Paid"}].map((p,i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 0",borderBottom:i<2?"1px solid var(--border)":"none"}}>
                <div>
                  <div style={{fontSize:14}}>{p.date}</div>
                  <div style={{fontSize:12,color:"var(--muted)",textTransform:"capitalize"}}>{tier} tier subscription</div>
                </div>
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  <span style={{fontWeight:600}}>{billingAmt}</span>
                  <span className="badge badge-green">{p.status}</span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card card-glow">
          <div className="card-title">⚙️ Account</div>
          {[{l:"Email",v:"player@clutchiq.gg"},{l:"Member Since",v:"February 2026"},
            {l:"Plan",v:`${tier.charAt(0).toUpperCase()+tier.slice(1)} (${tier==="free"?"Free":tier==="climb"?"$5/mo":"$10/mo"})`}].map(({l,v})=>(
            <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"10px 0",borderBottom:"1px solid var(--border)"}}>
              <span style={{fontSize:13,color:"var(--muted)"}}>{l}</span>
              <span style={{fontSize:13,fontWeight:500}}>{v}</span>
            </div>
          ))}
          <div style={{marginTop:16,display:"flex",gap:8}}>
            <button className="btn btn-ghost"  style={{flex:1,justifyContent:"center"}}>Edit Profile</button>
            <button className="btn btn-danger" style={{flex:1,justifyContent:"center"}}>Sign Out</button>
          </div>
        </div>

      </div>
    </div>
  );
}

// ─── APP SHELL ────────────────────────────────────────────────────────────────
export default function App() {
  const [page,setPage]=useState("home");
  const [playerLoaded,setPlayerLoaded]=useState(false);
  const [loading,setLoading]=useState(false);
  const [tier,setTier]=useState("free");
  const [sidebarOpen,setSidebarOpen]=useState(false);
  const [toast,setToast]=useState(null);
  const [tagLastChanged,setTagLastChanged]=useState(null);
  const [showTagModal,setShowTagModal]=useState(false);
  const [newTag,setNewTag]=useState("");
  const [tagModalError,setTagModalError]=useState("");

  const showToast=(msg,icon="✅",type="success")=>{
    setToast({msg,icon,type});
    setTimeout(()=>setToast(null),3500);
  };

  const handleSearch=(tag)=>{
    if(!tag.trim()){showToast("Enter a player tag first","❌","error");return;}
    setLoading(true);
    setTimeout(()=>{
      setLoading(false);
      setPlayerLoaded(true);
      if(!tagLastChanged) setTagLastChanged(new Date().toISOString());
      setPage("dashboard");
      showToast(`Profile loaded for ${MOCK_PLAYER.name}`,"✅");
    },1200);
  };

  const handleUpgrade=(planKey,promoResult)=>{
    setTier(planKey);
    if(promoResult?.promo?.type==="free_tier") showToast("ELITES1 applied — Pro tier free!","👑");
    else if(promoResult?.promo?.type==="percent_off") showToast(`${planKey} unlocked with ${promoResult.promo.discount}% off!`,"🎉");
    else showToast(`Upgraded to ${planKey.charAt(0).toUpperCase()+planKey.slice(1)}!`,"⚡");
    setPage("billing");
  };

  const handleChangeTag=()=>{
    const lock=canChangeTag(tagLastChanged,tier);
    if(!lock.allowed){showToast(`Tag locked for ${lock.daysLeft} more days. Upgrade to Pro to change anytime.`,"🔒","error");return;}
    setShowTagModal(true);setNewTag("");setTagModalError("");
  };

  const submitTagChange=()=>{
    const cleaned=newTag.trim().toUpperCase();
    if(!cleaned){setTagModalError("Enter a player tag.");return;}
    const formatted=cleaned.startsWith("#")?cleaned:"#"+cleaned;
    if(!/^#[0-9PYLQGRJCUV]{3,12}$/.test(formatted)){setTagModalError("Invalid format. Use e.g. #ABC123");return;}
    setTagLastChanged(new Date().toISOString());
    setShowTagModal(false);
    showToast(`Tag updated to ${formatted}`,"✅");
  };

  const navLinks=[
    {id:"dashboard",label:"Dashboard",icon:"📊",requiresPlayer:true},
    {id:"meta",label:"Meta Decks",icon:"🏆"},
    {id:"builder",label:"Deck Builder",icon:"🔧",badge:"AI"},
    {id:"pricing",label:"Pricing",icon:"💎"},
    {id:"billing",label:"Billing",icon:"💳"},
  ];

  return (
    <>
      <style>{css}</style>

      <nav className="nav">
        <div className="nav-logo" onClick={()=>setPage("home")}>
          <div className="nav-logo-icon">⚡</div>ClutchIQ
        </div>
        <div className="nav-links">
          <button className={`nav-link ${page==="meta"?"active":""}`} onClick={()=>setPage("meta")}>Meta Decks</button>
          <button className={`nav-link ${page==="pricing"?"active":""}`} onClick={()=>setPage("pricing")}>Pricing</button>
          {playerLoaded&&<button className={`nav-link ${page==="dashboard"?"active":""}`} onClick={()=>setPage("dashboard")}>Dashboard</button>}
          <span className={`badge ${tier==="free"?"badge-blue":tier==="climb"?"badge-gold":"badge-purple"}`} style={{marginRight:4}}>{tier.toUpperCase()}</span>
          <button className="btn-nav-cta" onClick={()=>setPage(tier==="free"?"pricing":"billing")}>
            {tier==="free"?"Upgrade ⚡":"Manage Plan"}
          </button>
        </div>
        <button className="nav-mobile-menu" onClick={()=>setSidebarOpen(!sidebarOpen)}>☰</button>
      </nav>

      <div className="app-shell">
        {(playerLoaded||page!=="home")&&(
          <aside className={`sidebar ${sidebarOpen?"open":""}`}>
            <div className="sidebar-section">Navigation</div>
            {navLinks.map(link=>(
              (!link.requiresPlayer||playerLoaded)&&(
                <button key={link.id} className={`sidebar-link ${page===link.id?"active":""}`}
                  onClick={()=>{setPage(link.id);setSidebarOpen(false);}}>
                  <span className="icon">{link.icon}</span>
                  {link.label}
                  {link.badge&&<span className="sidebar-badge">{link.badge}</span>}
                </button>
              )
            ))}
            {playerLoaded&&(
              <>
                <div className="sidebar-section" style={{marginTop:8}}>Player</div>
                <div style={{padding:"10px 12px",background:"rgba(255,255,255,0.03)",borderRadius:"var(--radius-sm)",margin:"0 4px"}}>
                  <div style={{fontSize:13,fontWeight:600,marginBottom:2}}>{MOCK_PLAYER.name}</div>
                  <div style={{fontSize:11,color:"var(--muted)",marginBottom:6}}>{MOCK_PLAYER.tag}</div>
                  <span className="badge badge-gold" style={{fontSize:10}}>🏆 {MOCK_PLAYER.trophies}</span>
                </div>
              </>
            )}
            <div style={{marginTop:"auto",paddingBottom:8}}>
              <div style={{background:"linear-gradient(135deg,rgba(56,189,248,0.08),rgba(129,140,248,0.08))",border:"1px solid rgba(56,189,248,0.15)",borderRadius:"var(--radius-sm)",padding:"14px 12px",margin:"0 4px",fontSize:13}}>
                <div style={{fontWeight:600,marginBottom:4}}>
                  {tier==="free"?"⚡ Go Climb":tier==="climb"?"👑 Go Pro":"✅ You're on Pro"}
                </div>
                <div style={{color:"var(--muted)",fontSize:12,marginBottom:8,lineHeight:1.4}}>
                  {tier==="free"?"Unlock AI coaching & more":tier==="climb"?"Unlock priority coaching + change tag anytime":"All features unlocked!"}
                </div>
                {tier!=="pro"&&(
                  <button className="btn btn-primary" style={{width:"100%",justifyContent:"center",padding:"8px",fontSize:12}} onClick={()=>setPage("pricing")}>Upgrade →</button>
                )}
              </div>
            </div>
          </aside>
        )}

        <main className="main">
          {loading?(
            <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"80vh",gap:16}}>
              <div className="spinner" style={{width:48,height:48}}/>
              <div style={{fontFamily:"var(--font-head)",fontSize:18,color:"var(--muted)"}}>Analyzing profile…</div>
            </div>
          ):(
            <>
              {page==="home"      && <HomePage       onSearch={handleSearch} onNav={setPage}/>}
              {page==="dashboard" && <DashboardPage  player={MOCK_PLAYER} tier={tier} tagLastChanged={tagLastChanged} onChangeTag={handleChangeTag}/>}
              {page==="meta"      && <MetaDecksPage/>}
              {page==="builder"   && <DeckBuilderPage tier={tier} onNav={setPage}/>}
              {page==="pricing"   && <PricingPage    onUpgrade={handleUpgrade} currentTier={tier}/>}
              {page==="billing"   && <BillingPage    tier={tier} tagLastChanged={tagLastChanged} onNav={setPage}/>}
            </>
          )}
        </main>
      </div>

      {/* TAG CHANGE MODAL */}
      {showTagModal&&(
        <div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)setShowTagModal(false);}}>
          <div className="card card-glow modal fade-up">
            <div className="card-title">✏️ Change Player Tag</div>
            <p style={{fontSize:14,color:"var(--muted)",marginBottom:18,lineHeight:1.5}}>
              {tier==="pro"
                ?"As a Pro member, you can change your tag at any time."
                :"You can change your tag once every 30 days. This will reset your 30-day window."}
            </p>
            <input className={`input ${tagModalError?"error":""}`} placeholder="#ABC123"
              value={newTag} onChange={e=>{setNewTag(e.target.value.toUpperCase());setTagModalError("");}}
              onKeyDown={e=>e.key==="Enter"&&submitTagChange()}
              style={{marginBottom:8,fontFamily:"var(--font-head)",fontSize:18,letterSpacing:".05em"}}/>
            {tagModalError&&<div style={{color:"var(--red)",fontSize:13,marginBottom:12}}>❌ {tagModalError}</div>}
            <div style={{display:"flex",gap:8,marginTop:8}}>
              <button className="btn btn-primary" style={{flex:1,justifyContent:"center"}} onClick={submitTagChange}>Confirm Change</button>
              <button className="btn btn-ghost"   style={{flex:1,justifyContent:"center"}} onClick={()=>setShowTagModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {toast&&(
        <div className={`toast ${toast.type}`}>
          <span>{toast.icon}</span><span>{toast.msg}</span>
        </div>
      )}

      {sidebarOpen&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:49}} onClick={()=>setSidebarOpen(false)}/>
      )}
    </>
  );
}
