/* acacia-pdash.js - Payroll dashboard in the same look as the Acacia Inventory / CRM dashboard.
   Provides window.payDash() (returns the dashboard HTML) and the period buttons. Uses the app's own state, ui, goTo(). */
(function(){
  var P = { key: '365', from: '', to: '' }, PK = { '7': 7, '30': 30, '90': 90, '365': 365 };
  var num = function(v){ var n = parseFloat(v); return isNaN(n) ? 0 : n; };
  var iso = function(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var kfmt = function(n){ n = num(n); var a = Math.abs(n); if (a >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M'; if (a >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K'; return String(Math.round(n)); };
  var E = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var inR = function(d, a, b){ d = String(d || '').slice(0, 10); return !!d && d >= a && d <= b; };
  var pct = function(a, b){ if (!b) return a ? 100 : null; return Math.round((a - b) / b * 100); };
  function range(){
    var t = new Date(); t.setHours(0, 0, 0, 0); var s, e = new Date(t), n, ps, pe;
    if (P.key === 'custom' && P.from && P.to && P.from <= P.to) { s = new Date(P.from + 'T00:00:00'); e = new Date(P.to + 'T00:00:00'); n = Math.round((e - s) / 864e5) + 1; }
    else { if (!PK[P.key] && P.key !== 'custom') P.key = '365'; n = PK[P.key] || 365; s = new Date(t); s.setDate(t.getDate() - n + 1); }
    pe = new Date(s); pe.setDate(s.getDate() - 1); ps = new Date(pe); ps.setDate(pe.getDate() - n + 1);
    return { s: iso(s), e: iso(e), ps: iso(ps), pe: iso(pe), n: n, sd: s, psd: ps };
  }
  /* items: [{d:'YYYY-MM-DD', v:amount}] summed into B buckets across n days starting at "from" */
  function series(items, from, n, B){
    var a = new Array(B).fill(0), span = n / B;
    items.forEach(function(it){ var d = String(it.d || '').slice(0, 10); if (!d) return; var k = Math.round((new Date(d + 'T00:00:00') - from) / 864e5); if (k < 0 || k >= n) return; a[Math.min(B - 1, Math.floor(k / span))] += (it.v == null ? 1 : it.v); });
    return a;
  }
  function smooth(p){ var d = 'M' + p[0][0].toFixed(1) + ',' + p[0][1].toFixed(1); for (var i = 1; i < p.length; i++) { var cx = (p[i - 1][0] + p[i][0]) / 2; d += ' C' + cx.toFixed(1) + ',' + p[i - 1][1].toFixed(1) + ' ' + cx.toFixed(1) + ',' + p[i][1].toFixed(1) + ' ' + p[i][0].toFixed(1) + ',' + p[i][1].toFixed(1); } return d; }
  function spark(ev, R, color){
    var B = Math.max(2, Math.min(10, R.n)), a = series(ev, R.sd, R.n, B), mx = Math.max.apply(null, a.concat([1]));
    var p = a.map(function(v, i){ return [i * 100 / (B - 1), 28 - v / mx * 24]; });
    return '<svg class="dz-spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><path d="' + smooth(p) + '" fill="none" stroke="' + color + '" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>';
  }
  function chip(a, b){
    var p = pct(a, b);
    if (p === null) return '<span class="dz-chip flat"><i class="fa-solid fa-minus"></i> 0%</span>';
    return '<span class="dz-chip ' + (p < 0 ? 'down' : 'up') + '"><i class="fa-solid fa-caret-' + (p < 0 ? 'down' : 'up') + '"></i> ' + (p > 0 ? '+' : '') + p + '%</span>';
  }
  function actChart(ev, R){
    var B = Math.max(2, Math.min(12, R.n)), span = R.n / B;
    var cu = series(ev, R.sd, R.n, B), pv = series(ev, R.psd, R.n, B);
    var raw = Math.max.apply(null, cu.concat(pv, [1])), step = Math.pow(10, Math.floor(Math.log10(raw / 4 || 1))), mx = Math.max(4, Math.ceil(raw / 4 / step) * step * 4);
    var W = 640, H = 250, L = 52, Bm = 28, T = 14, RR = 14, pw = W - L - RR, ph = H - Bm - T, g = '', lab = '', hit = '';
    for (var t = 0; t <= 4; t++) { var y = T + ph - ph * t / 4; g += '<line x1="' + L + '" x2="' + (W - RR) + '" y1="' + y + '" y2="' + y + '" class="dz-gl"/><text x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end" class="dz-ax">' + kfmt(mx * t / 4) + '</text>'; }
    var X = function(i){ return L + i * pw / (B - 1); }, Y = function(v){ return T + ph - ph * v / mx; };
    var pc = cu.map(function(v, i){ return [X(i), Y(v)]; }), pp = pv.map(function(v, i){ return [X(i), Y(v)]; }), every = Math.ceil(B / 6);
    for (var i = 0; i < B; i++) {
      var d0 = new Date(R.sd); d0.setDate(d0.getDate() + Math.floor(i * span));
      var l = R.n <= 62 ? d0.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : d0.toLocaleDateString('en-GB', { month: 'short' });
      if (i % every === 0) lab += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" class="dz-ax">' + l + '</text>';
      hit += '<circle cx="' + pc[i][0].toFixed(1) + '" cy="' + pc[i][1].toFixed(1) + '" r="11" fill="transparent"><title>' + l + ': KES ' + Math.round(cu[i]).toLocaleString('en-KE') + '</title></circle>';
    }
    var last = pc[B - 1], base = T + ph, curve = smooth(pc);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="dz-chart" role="img" aria-label="Gross payroll, this period against the previous one"><defs><linearGradient id="dzg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8f135" stop-opacity=".7"/><stop offset="1" stop-color="#c8f135" stop-opacity="0"/></linearGradient></defs>' + g + lab +
      '<path d="' + smooth(pp) + '" fill="none" class="dz-prev" stroke-width="2" stroke-dasharray="5 5" stroke-linecap="round"/>' +
      '<path d="' + curve + ' L' + last[0].toFixed(1) + ',' + base + ' L' + pc[0][0].toFixed(1) + ',' + base + ' Z" fill="url(#dzg)"/>' +
      '<path d="' + curve + '" fill="none" class="dz-cur" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="6" fill="#c8f135" class="dz-dot" stroke-width="2.5"/>' + hit + '</svg>';
  }
  function rb(go){ return 'onclick="' + go + '" role="button" tabindex="0" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.click()}"'; }
  function card(title, sub, link, body, cls){
    return '<section class="dz-card ' + (cls || '') + '"><header class="dz-ch"><div><h3>' + title + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (link ? '<button class="dz-go" aria-label="' + link[1] + '" title="' + link[1] + '" onclick="goTo(\'' + link[0] + '\')"><i class="fa-solid fa-arrow-up"></i></button>' : '') + '</header>' + body + '</section>';
  }
  function css(){
    if (document.getElementById('dzFonts')) return;
    var l = document.createElement('link'); l.id = 'dzFonts'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Instrument+Serif:ital@1&display=swap'; document.head.appendChild(l);
    var s = document.createElement('style'); s.id = 'dzStyle'; s.textContent = ":root{--dz-lime:#c8f135;--dz-lime2:#b4e61d;--dz-ink:#111312;--dz-mut:#6d716a;--dz-card:#fff;--dz-bd:#e6e6e1;--dz-bg:#f3f3f0;--dz-chip:#f1f1ed}\nhtml[data-theme=dark]{--dz-ink:#f1f3ec;--dz-mut:#9ba293;--dz-card:#1b2520;--dz-bd:#2c3a33;--dz-bg:#121b17;--dz-chip:#26332c}\nmain:has(.dz){background:var(--dz-bg)}\n.dz{font-family:Inter,system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;color:var(--dz-ink);max-width:1500px;margin:0 auto}.dz *{box-sizing:border-box}.dz h1,.dz h2,.dz h3,.dz p,.dz b,.dz small,.dz span,.dz button,.dz input,.dz div{font-family:inherit}.dz button{cursor:pointer}.dz-head h1 em{font-family:\"Instrument Serif\",Georgia,serif}\n.dz-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:4px 0 22px}\n.dz-eye{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--dz-mut);margin-bottom:10px}.dz-eye i{width:7px;height:7px;border-radius:50%;background:#2fb344;box-shadow:0 0 0 3px rgba(47,179,68,.2)}\n.dz-head h1{margin:0;font-size:clamp(30px,4.2vw,46px);font-weight:600;letter-spacing:-.035em;line-height:1.05}.dz-head h1 em{font-family:\"Instrument Serif\",Georgia,serif;font-style:italic;font-weight:400;letter-spacing:-.01em;font-size:1.08em}\n.dz-head p{margin:10px 0 0;font-size:14px;color:var(--dz-mut)}\n.dz-hr{display:flex;align-items:center;gap:10px;flex-wrap:wrap}\n.dz-range{display:flex;align-items:center;gap:2px}.dz-range button{border:0;background:transparent;color:var(--dz-mut);font-size:12.5px;font-weight:600;padding:8px 13px;border-radius:999px;transition:background .15s,color .15s}.dz-range button:hover{color:var(--dz-ink)}.dz-range button.on{background:var(--dz-ink);color:var(--dz-card)}\n.dz-btn{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--dz-bd);background:var(--dz-card);color:var(--dz-ink);font-size:13px;font-weight:600;padding:10px 16px;border-radius:999px;transition:filter .15s,transform .15s}.dz-btn:hover{filter:brightness(.97)}.dz-btn.lime{background:var(--dz-lime);border-color:var(--dz-lime);color:#111312}.dz-btn.lime:hover{background:var(--dz-lime2);filter:none}\n.dz-cust{display:flex;gap:8px;align-items:center;margin:-10px 0 18px;font-size:13px;color:var(--dz-mut)}.dz-cust input{padding:7px 10px;border:1px solid var(--dz-bd);border-radius:10px;background:var(--dz-card);color:var(--dz-ink)}\n.dz-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}\n.dz-kpi,.dz-card{background:var(--dz-card);border:1px solid var(--dz-bd);border-radius:24px;min-width:0}\n.dz-kpi{position:relative;overflow:hidden;padding:18px 20px 16px;min-height:170px;display:flex;flex-direction:column}\n.dz-kpi.lime{background:linear-gradient(150deg,#d9fa56,#bdea22);border-color:transparent;color:#111312}\n.dz-kh{display:flex;align-items:center;gap:10px}.dz-ic{width:34px;height:34px;border-radius:50%;background:var(--dz-chip);display:inline-flex;align-items:center;justify-content:center;font-size:14px;flex:none}.dz-kpi.lime .dz-ic{background:#111312;color:var(--dz-lime)}\n.dz-kl{font-size:13px;font-weight:500;color:var(--dz-mut);flex:1}.dz-kpi.lime .dz-kl{color:rgba(17,19,18,.7)}\n.dz-go{width:30px;height:30px;border-radius:50%;border:0;background:var(--dz-chip);color:var(--dz-ink);display:inline-flex;align-items:center;justify-content:center;font-size:12px;flex:none;transition:transform .15s}.dz-go i{transform:rotate(45deg)}.dz-go:hover{transform:scale(1.08)}.dz-kpi.lime .dz-go{background:rgba(17,19,18,.1);color:#111312}\n.dz-kv{font-size:clamp(26px,2.6vw,34px);font-weight:700;letter-spacing:-.035em;margin:18px 0 10px;line-height:1.05;position:relative;z-index:1}.dz-cu{font-size:.46em;font-weight:600;letter-spacing:0;margin-right:5px;opacity:.65;vertical-align:.5em}\n.dz-kf{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:auto;position:relative;z-index:1}.dz-kf small{font-size:12px;color:var(--dz-mut)}.dz-kpi.lime .dz-kf small{color:rgba(17,19,18,.65)}.dz-kf small .dz-cu{font-size:1em;vertical-align:0;margin-right:3px}\n.dz-spark{position:absolute;right:18px;top:62px;width:34%;height:34px;opacity:.9}\n.dz-chip{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;white-space:nowrap}.dz-chip.up{background:#e3f6c5;color:#2c6b0f}.dz-chip.down{background:#fde5e2;color:#b4301f}.dz-chip.flat{background:var(--dz-chip);color:var(--dz-mut)}.dz-kpi.lime .dz-chip{background:rgba(17,19,18,.12);color:#111312}\nhtml[data-theme=dark] .dz-chip.up{background:#26401a;color:#b6ea85}html[data-theme=dark] .dz-chip.down{background:#4a2420;color:#f1a79c}\n.dz-g{display:grid;gap:16px;margin-top:16px}.dz-g.a{grid-template-columns:2fr 1fr}.dz-g.b{grid-template-columns:repeat(3,1fr)}.dz-g.c{grid-template-columns:1.2fr 1fr}\n.dz-card{padding:20px 22px}.dz-ch{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:14px}.dz-ch h3{margin:0;font-size:16px;font-weight:600;letter-spacing:-.01em}.dz-ch p{margin:5px 0 0;font-size:12.5px;color:var(--dz-mut);display:flex;align-items:center;gap:8px;flex-wrap:wrap}\n.dz-big{font-size:22px;font-weight:700;letter-spacing:-.03em;color:var(--dz-ink)}.dz-big .dz-cu{font-size:.55em}\n.dz-key{display:inline-flex;align-items:center;gap:6px;font-size:12px;margin-left:6px}.dz-key i{width:14px;height:3px;border-radius:2px;background:var(--dz-ink);display:inline-block;margin-left:8px}.dz-key i:first-child{margin-left:0}.dz-key i.prev{background:repeating-linear-gradient(90deg,#b9bcb3 0 4px,transparent 4px 8px)}\n.dz-chart{width:100%;height:auto;display:block}.dz-gl{stroke:var(--dz-bd)}.dz-ax{font-size:10.5px;fill:var(--dz-mut);font-family:Inter,system-ui,sans-serif}.dz-cur{stroke:var(--dz-ink)}.dz-prev{stroke:#b9bcb3}.dz-dot{stroke:var(--dz-ink)}\n.dz-card.dark{background:#111413;border-color:#111413;color:#f4f5ef}.dz-card.dark .dz-ch p{color:#9da398}.dz-card.dark .dz-go{background:rgba(255,255,255,.12);color:#fff}\nhtml[data-theme=dark] .dz-card.dark{background:#0b100e;border-color:#2c3a33}\n.dz-stg{display:flex;flex-direction:column;gap:14px}.dz-st{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;margin-bottom:6px;color:#c9cdc2}.dz-st b{color:#fff;font-size:14px;font-weight:600}.dz-st small{font-weight:400;font-size:11.5px;color:#9da398;margin-left:8px}\n.dz-bar{height:8px;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden}.dz-bar i{display:block;height:100%;border-radius:99px;background:var(--dz-lime)}.dz-bar.sm{height:6px;margin-top:7px;background:var(--dz-chip)}.dz-bar.sm i{background:var(--dz-ink)}\n.dz-conv{display:flex;align-items:baseline;gap:10px;margin-top:20px;padding-top:16px;border-top:1px solid rgba(255,255,255,.12);font-size:13px;color:#c9cdc2}.dz-conv b{font-size:24px;font-weight:700;color:var(--dz-lime);letter-spacing:-.03em}.dz-conv small{margin-left:auto;font-size:12px;color:#9da398}\n.dz-row{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--dz-bd);min-width:0}.dz-ch+.dz-row{border-top:0;padding-top:0}.dz-row[role=button]{cursor:pointer;border-radius:10px}.dz-row[role=button]:hover{background:var(--dz-chip)}\n.dz-ri{width:36px;height:36px;border-radius:50%;background:var(--dz-chip);display:inline-flex;align-items:center;justify-content:center;font-size:14px;flex:none}\n.dz-rm{flex:1;min-width:0}.dz-rm b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dz-rm small{display:block;font-size:12px;color:var(--dz-mut);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.dz-rr{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none}.dz-rr b{font-size:13px;font-weight:700}\n.dz-date{width:44px;height:44px;border-radius:12px;background:var(--dz-chip);text-align:center;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}.dz-date small{font-size:10px;font-weight:600;color:var(--dz-mut);text-transform:uppercase;letter-spacing:.05em}.dz-date b{font-size:17px;font-weight:700}\n.dz-av{width:38px;height:38px;border-radius:50%;background:var(--dz-lime);color:#111312;font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex:none}\n.dz-tag,.dz-card .dx-pill{font-size:11.5px;padding:3px 10px;border-radius:999px;font-weight:600;white-space:nowrap}.dz-tag{background:#e3f6c5;color:#2c6b0f}.dz-tag.kCall,.dz-tag.kEmail,.dz-tag.soon{background:#e3f0fd;color:#1565c0}.dz-tag.kTask{background:#fff1d6;color:#9a5b00}.dz-tag.over{background:#fde5e2;color:#b4301f}.dz-tag.today{background:#fff1d6;color:#9a5b00}\n.dz-card .dx-pill.p{background:#fff1d6;color:#9a5b00}.dz-card .dx-pill.n{background:#efe4f8;color:#7b3fa0}.dz-card .dx-pill.q{background:#e3f0fd;color:#1565c0}.dz-card .dx-pill.w{background:#e3f6c5;color:#2c6b0f}.dz-card .dx-pill.l{background:#fde5e2;color:#b4301f}\nhtml[data-theme=dark] .dz-tag,html[data-theme=dark] .dz-card .dx-pill{filter:brightness(.92)}\n.dz-empty{color:var(--dz-mut);font-size:13px;padding:10px 0}\n.dz-ai{display:flex;align-items:center;gap:16px}.dz-ai>div{flex:1;min-width:0}.dz-ai h3{margin:0 0 6px;font-size:18px;font-weight:600;letter-spacing:-.02em}.dz-ai p{margin:0;font-size:13px;line-height:1.5;color:var(--dz-mut)}.dz-bot{width:56px;height:56px;border-radius:18px;background:var(--dz-ink);color:var(--dz-lime);font-size:22px;display:flex;align-items:center;justify-content:center;flex:none}\n.dz :focus-visible{outline:2px solid var(--dz-ink);outline-offset:2px}html[data-theme=dark] .dz :focus-visible{outline-color:var(--dz-lime)}\n@media(max-width:1180px){.dz-kpis{grid-template-columns:repeat(2,1fr)}.dz-g.b{grid-template-columns:1fr 1fr}.dz-g.b>:last-child{grid-column:1/-1}}\n@media(max-width:1000px){.dz-g.a,.dz-g.c{grid-template-columns:1fr}}\n@media(max-width:720px){.dz-kpis,.dz-g.b{grid-template-columns:1fr}.dz-hr{width:100%}.dz-range{width:100%;overflow-x:auto}.dz-card{padding:16px}.dz-ai{flex-wrap:wrap}.dz-btn.lime[onclick^=dxAI]{width:100%;justify-content:center}.dz-spark{width:34%}}"; document.head.appendChild(s);
  }

  window.payDash = function(){
    css();
    var R = range(), st = (typeof state !== 'undefined' && state) || {}, emps = st.employees || [], runs = (st.payRuns || []).slice();
    var active = emps.filter(function(e){ return e.status === 'Active'; }), inactive = emps.length - active.length;
    var money = function(n){ return '<span class="dz-cu">KES</span>' + kfmt(n); };
    var g = function(r){ return num(r.totals && r.totals.gross); }, nt = function(r){ return num(r.totals && r.totals.net); };
    var stat = function(r){ var t = r.totals || {}; return num(t.paye) + num(t.nssf) * 2 + num(t.shif) + num(t.housingLevy) * 2; };
    var inRange = function(a, b){ return runs.filter(function(r){ return inR(r.payDate, a, b); }); };
    var cur = inRange(R.s, R.e), prv = inRange(R.ps, R.pe);
    var sum = function(list, f){ return list.reduce(function(s, r){ return s + f(r); }, 0); };
    var gross = sum(cur, g), grossP = sum(prv, g), net = sum(cur, nt), netP = sum(prv, nt);
    var takeHome = gross ? Math.round(net / gross * 100) : 0;
    var ev = runs.map(function(r){ return { d: r.payDate, v: g(r) }; });
    var evNet = runs.map(function(r){ return { d: r.payDate, v: nt(r) }; });
    var byNew = runs.slice().sort(function(a, b){ return (b.createdAt || 0) - (a.createdAt || 0); });
    var latest = byNew[0], comp = (typeof complianceItems === 'function') ? complianceItems() : null;
    var depts = {}; active.forEach(function(e){ var d = e.department || 'Unassigned'; depts[d] = depts[d] || { v: 0, n: 0 }; depts[d].v += num(e.basicSalary); depts[d].n += 1; });
    var drows = Object.keys(depts).map(function(k){ return { n: k, v: depts[k].v, c: depts[k].n }; }).sort(function(a, b){ return b.v - a.v; });
    var dmax = Math.max.apply(null, drows.map(function(x){ return x.v; }).concat([1])), totalBasic = sum(drows, function(x){ return x.v; });
    var ready = active.filter(function(e){ return e.bankAccount && e.kraPin; }).length;
    var readyPct = active.length ? Math.round(ready / active.length * 100) : 100;
    var att = (st.attendance || []).filter(function(a){ return inR(a.date, R.s, R.e); });
    var attDays = att.reduce(function(s, a){ return s + num(a.days); }, 0);
    var vs = 'vs previous ' + (P.key === '365' ? '12 months' : R.n + ' days');
    var label = P.key === '7' ? 'over the last 7 days' : P.key === '30' ? 'over the last 30 days' : P.key === '90' ? 'over the last 90 days' : P.key === 'custom' && P.from && P.to ? 'from ' + P.from + ' to ' + P.to : 'over the last 12 months';
    var nm = ((document.getElementById('userNameLabel') || {}).textContent || '').trim().split(/\s+/)[0] || 'there';
    var co = (st.company && st.company.name) || 'your company';
    var hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    var dstr = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

    var kpi = function(o){
      return '<div class="dz-kpi' + (o.lime ? ' lime' : '') + '"><div class="dz-kh"><span class="dz-ic"><i class="fa-solid fa-' + o.icon + '"></i></span><span class="dz-kl">' + o.label + '</span><button class="dz-go" aria-label="Open ' + o.label + '" onclick="goTo(\'' + o.go + '\')"><i class="fa-solid fa-arrow-up"></i></button></div><div class="dz-kv">' + o.value + '</div><div class="dz-kf">' + o.chip + '<small>' + o.sub + '</small></div>' + (o.spark || '') + '</div>';
    };
    var due = comp ? (comp.remitted ? '<span class="dz-chip up"><i class="fa-solid fa-check"></i> Remitted</span>' : comp.daysLeft < 0 ? '<span class="dz-chip down"><i class="fa-solid fa-caret-down"></i> ' + Math.abs(comp.daysLeft) + 'd overdue</span>' : '<span class="dz-chip flat"><i class="fa-solid fa-clock"></i> Due in ' + comp.daysLeft + 'd</span>') : '<span class="dz-chip flat">No run yet</span>';
    var kpis = '<div class="dz-kpis">' +
      kpi({ lime: 1, icon: 'sack-dollar', label: 'Gross payroll', go: 'reports', value: money(gross), chip: chip(gross, grossP), sub: cur.length + ' pay run' + (cur.length === 1 ? '' : 's') + ' ' + vs.replace('vs previous', 'in period ·') }) +
      kpi({ icon: 'users', label: 'Active employees', go: 'employees', value: String(active.length), chip: '<span class="dz-chip flat">' + inactive + ' inactive</span>', sub: 'in ' + drows.length + ' department' + (drows.length === 1 ? '' : 's') }) +
      kpi({ icon: 'wallet', label: 'Net pay', go: 'payruns', value: money(net), chip: chip(net, netP), sub: takeHome + '% of gross', spark: spark(evNet, R, '#2e9e47') }) +
      kpi({ icon: 'landmark', label: 'Statutory dues', go: 'taxes', value: money(comp ? comp.rows.reduce(function(s, r){ return s + num(r.amount); }, 0) : 0), chip: due, sub: comp ? E(comp.period) : 'PAYE, NSSF, SHIF, Levy' }) + '</div>';

    var act = card('Payroll cost', '<b class="dz-big">KES ' + kfmt(gross) + '</b> gross ' + chip(gross, grossP) + ' <span class="dz-key"><i class="cur"></i>This period <i class="prev"></i>Previous</span>', ['payruns', 'Open pay runs'], actChart(ev, R), 'rev');

    var wp = card('Payroll by department', drows.length + ' department' + (drows.length === 1 ? '' : 's') + ' · KES ' + kfmt(totalBasic) + ' basic', ['employees', 'Open employees'],
      '<div class="dz-stg">' + (drows.length ? drows.slice(0, 5).map(function(x){ return '<div class="dz-sr"><div class="dz-st"><span>' + E(x.n) + '</span><b>' + x.c + '<small>KES ' + kfmt(x.v) + '</small></b></div><div class="dz-bar"><i style="width:' + (x.v ? Math.max(4, Math.round(x.v / dmax * 100)) : 0) + '%"></i></div></div>'; }).join('') : '<div class="dz-empty" style="color:#9da398">No employees yet. Add one to see departments here.</div>') + '</div>' +
      '<div class="dz-conv"><span>Payroll ready</span><b>' + readyPct + '%</b><small>' + ready + ' of ' + active.length + ' with bank &amp; KRA PIN</small></div>', 'dark');

    /* needs attention (same checks as before) */
    var al = [], period = new Date().toLocaleString('en-KE', { month: 'long', year: 'numeric' });
    if (!active.length) al.push(['user-plus', 'Add your first employee', 'No active employees on record yet', "goTo('employees')", 'Add', 'over']);
    if (active.length && !runs.some(function(r){ return r.period === period; })) al.push(['play', period + ' payroll not run', 'Run it to generate payslips', "goTo('runpayroll')", 'Run', 'today']);
    if (typeof ui !== 'undefined' && ui.activeRunDraft && ['Draft', 'Calculated'].indexOf(ui.activeRunDraft.status) > -1) al.push(['pen', ui.activeRunDraft.period + ' draft', 'Saved, not yet approved', "goTo('runpayroll')", 'Continue', 'today']);
    runs.filter(function(r){ return r.status === 'Approved'; }).forEach(function(r){ al.push(['check', r.period + ' approved', 'Waiting to be posted to the ledger', "ui.openRunId='" + r.id + "';goTo('payruns')", 'Post', 'today']); });
    runs.filter(function(r){ return r.status === 'Posted'; }).forEach(function(r){ al.push(['money-check-dollar', r.period + ' posted', 'Waiting to be marked as paid', "ui.openRunId='" + r.id + "';goTo('payruns')", 'Mark paid', 'today']); });
    if (active.length - ready > 0) al.push(['id-card', (active.length - ready) + ' employee' + (active.length - ready === 1 ? '' : 's') + ' incomplete', 'Missing bank details or KRA PIN', "goTo('employees')", 'Review', 'today']);
    if (comp && !comp.remitted && comp.daysLeft <= 5) al.push(['landmark', 'Statutory remittance', E(comp.period) + (comp.daysLeft < 0 ? ' · ' + Math.abs(comp.daysLeft) + ' days overdue' : ' · due in ' + comp.daysLeft + ' days'), "goTo('taxes')", comp.daysLeft < 0 ? 'Overdue' : 'Due soon', comp.daysLeft < 0 ? 'over' : 'today']);
    var la = card('Needs attention', 'Things to do before the next pay run', ['runpayroll', 'Run payroll'], al.length ? al.slice(0, 5).map(function(a){
      return '<div class="dz-row" ' + rb(a[3]) + '><span class="dz-ri"><i class="fa-solid fa-' + a[0] + '"></i></span><div class="dz-rm"><b>' + E(a[1]) + '</b><small>' + a[2] + '</small></div><span class="dz-tag ' + a[5] + '">' + E(a[4]) + '</span></div>';
    }).join('') : '<div class="dz-empty">All clear — nothing needs your attention.</div>');

    var sc = { Paid: '', Posted: 'today', Approved: 'today', Draft: 'over', Calculated: 'over', 'Pending Approval': 'today' };
    var ra = card('Recent pay runs', 'Latest payrolls and their status', ['payruns', 'View all'], byNew.length ? byNew.slice(0, 5).map(function(r){
      return '<div class="dz-row" ' + rb("openPayRun('" + r.id + "')") + '><span class="dz-ri"><i class="fa-solid fa-file-invoice-dollar"></i></span><div class="dz-rm"><b>' + E(r.period) + '</b><small>Pay date ' + E(String(r.payDate || '').slice(0, 10)) + ' · KES ' + kfmt(g(r)) + ' gross</small></div><span class="dz-tag ' + (sc[r.status] || '') + '">' + E(r.status) + '</span></div>';
    }).join('') : '<div class="dz-empty">No pay runs yet. Run payroll to see it here.</div>');

    var top = active.slice().sort(function(a, b){ return num(b.basicSalary) - num(a.basicSalary); }).slice(0, 5);
    var ta = card('Top earners', 'Highest basic salaries', ['employees', 'View employees'], top.length ? top.map(function(e){
      return '<div class="dz-row" ' + rb("openEmployeeModal('" + e.id + "','view')") + '><span class="dz-av">' + E(String(e.name || '?').trim().slice(0, 2).toUpperCase()) + '</span><div class="dz-rm"><b>' + E(e.name) + '</b><small>' + E(e.jobTitle || '—') + ' · ' + E(e.department || '—') + '</small></div><div class="dz-rr"><b>KES ' + kfmt(num(e.basicSalary)) + '</b></div></div>';
    }).join('') : '<div class="dz-empty">No employees yet.</div>');

    var ops = [['attendance', 'calendar-check', 'Attendance & leave records', att.length + ' in period'], ['payslips', 'file-lines', 'Pay runs on record', runs.length], ['taxes', 'landmark', 'Statutory remittance', comp ? (comp.remitted ? 'Remitted' : comp.daysLeft < 0 ? 'Overdue' : 'Due in ' + comp.daysLeft + 'd') : '—'], ['allowances', 'plus', 'Absent / leave days', attDays]];
    var oa = card('Operations overview', 'Everything else in Payroll', null, ops.map(function(o){
      return '<div class="dz-row" ' + rb("goTo('" + o[0] + "')") + '><span class="dz-ri"><i class="fa-solid fa-' + o[1] + '"></i></span><div class="dz-rm"><b>' + o[2] + '</b></div><div class="dz-rr"><b>' + o[3] + '</b></div></div>';
    }).join(''));
    var qa = card('Quick actions', 'Jump straight to the job', null, [["goTo('runpayroll')", 'play', 'Run payroll'], ["openEmployeeModal()", 'user-plus', 'Add an employee'], ["goTo('payslips')", 'file-lines', 'Generate payslips'], ["goTo('reports')", 'chart-pie', 'Payroll reports']].map(function(o){
      return '<div class="dz-row" ' + rb(o[0]) + '><span class="dz-ri"><i class="fa-solid fa-' + o[1] + '"></i></span><div class="dz-rm"><b>' + o[2] + '</b></div><span class="dz-go"><i class="fa-solid fa-arrow-up"></i></span></div>';
    }).join(''));

    var pills = [['7', '7D'], ['30', '30D'], ['90', '90D'], ['365', '12M'], ['custom', 'Custom']].map(function(s){ return '<button class="' + (P.key === s[0] ? 'on' : '') + '" aria-pressed="' + (P.key === s[0]) + '" onclick="pdP(\'' + s[0] + '\')">' + s[1] + '</button>'; }).join('');
    var cust = P.key === 'custom' ? '<div class="dz-cust"><input type="date" id="dzFrom" aria-label="From date" value="' + P.from + '" onchange="pdC()"><span>to</span><input type="date" id="dzTo" aria-label="To date" value="' + P.to + '" onchange="pdC()"></div>' : '';
    return '<div class="dz"><div class="dz-head"><div class="dz-hl"><div class="dz-eye"><i></i>' + E(dstr) + ' · ' + active.length + ' employees</div><h1>' + greet + ', <em>' + E(nm) + '</em></h1><p>Here\'s how payroll looks at ' + E(co) + ' ' + label + '.</p></div>' +
      '<div class="dz-hr"><div class="dz-range" role="group" aria-label="Period">' + pills + '</div><button class="dz-btn" onclick="pdExport()"><i class="fa-solid fa-download"></i> Export</button><button class="dz-btn lime" onclick="goTo(\'runpayroll\')"><i class="fa-solid fa-play"></i> Run payroll</button></div></div>' + cust + kpis +
      '<div class="dz-g a">' + act + wp + '</div><div class="dz-g b">' + la + ra + ta + '</div><div class="dz-g c">' + oa + qa + '</div></div>';
  };
  window.pdP = function(k){ P.key = k; if (k !== 'custom') { P.from = P.to = ''; } renderAll(); };
  window.pdC = function(){ P.from = (document.getElementById('dzFrom') || {}).value || ''; P.to = (document.getElementById('dzTo') || {}).value || ''; if (P.from && P.to) renderAll(); };
  /* Export: the pay runs in the chosen period as a CSV */
  window.pdExport = function(){
    var R = range(), runs = (((typeof state !== 'undefined' && state) || {}).payRuns || []).filter(function(r){ return inR(r.payDate, R.s, R.e); });
    var rows = [['Period', 'Pay date', 'Status', 'Gross', 'PAYE', 'NSSF', 'SHIF', 'Housing levy', 'Net']].concat(runs.map(function(r){ var t = r.totals || {}; return [r.period, r.payDate, r.status, t.gross, t.paye, t.nssf, t.shif, t.housingLevy, t.net]; }));
    var csv = rows.map(function(r){ return r.map(function(c){ return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv); a.download = 'payroll-' + R.s + '-to-' + R.e + '.csv'; a.click();
  };
})();
