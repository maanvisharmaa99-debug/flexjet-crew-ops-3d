// Shared helpers for the Flexjet 3D concept site. Plain script: sets window.FXU.
(() => {
  const D = window.FX;
  const DUTY_MAX = 14, FLIGHT_MAX = 10, REST_MIN = 10, NEAR = 1, Q_CAP = 500, Q_REST = 13;
  const days = D.meta.days, OPS = D.meta.ops, oi = days.indexOf(OPS);
  const FLEETS = [...new Set(D.crews.map((c) => c.fleet))];
  const SHORT = {'Phenom 300': 'Phenom 300', 'Praetor 500': 'Praetor 500', 'Praetor 600': 'Praetor 600', 'Challenger 350/3500': 'Challenger 350/3500', 'Gulfstream G450': 'G450', 'Gulfstream G650': 'G650'};
  const ACT = {F: 'Flying', A: 'Spare', T: 'Travel', R: 'Training', O: 'Off', S: 'Sick'};
  const f1 = (v) => (v == null ? '—' : (Math.round(v * 10) / 10).toFixed(1));
  const f2 = (v) => (v == null ? '—' : v.toFixed(2));
  const sg = (v, d = 1) => (v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const dayDate = (i) => { const [y, m, d] = days[i].split('-').map(Number); return new Date(y, m - 1, d); };
  const at = (i, hhmm) => { const t = dayDate(i); t.setHours(+hhmm.slice(0, 2), +hhmm.slice(2, 4), 0, 0); return t; };
  const hm = (hhmm) => `${hhmm.slice(0, 2)}:${hhmm.slice(2, 4)}`;
  const legT = (s) => { const [d, t] = s.split('T'); const [y, m, dd] = d.split('-').map(Number); const [h, mi] = t.split(':').map(Number); return new Date(y, m - 1, dd, h, mi); };
  const mins = (s) => { const t = s.split('T')[1]; return +t.slice(0, 2) * 60 + +t.slice(3, 5); };
  const fmtWhen = (dt) => dt.toLocaleDateString('en-US', {weekday: 'short'}) + ' ' + String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');

  // Today's duty plan for every crew on duty (flying or spare), checked against Part 91K
  const duty = D.crews.filter((c) => 'FA'.includes(c.act[oi])).map((c) => {
    const [rep, rel] = c.tm[oi].split('-');
    const r0 = at(oi, rep), r1 = at(oi, rel);
    const dutyH = Math.round((r1 - r0) / 36e5 * 10) / 10, flight = c.hrs[oi];
    const prevTm = c.tm[oi - 1];
    const rest = prevTm ? Math.round((r0 - at(oi - 1, prevTm.split('-')[1])) / 36e5 * 10) / 10 : null;
    let status = 'OK';
    if (c.act[oi] === 'A') status = 'Spare';
    else if (rest !== null && rest < REST_MIN) status = 'Not legal: rest';
    else if (dutyH > DUTY_MAX) status = 'Not legal: duty';
    else if (flight > FLIGHT_MAX) status = 'Not legal: flight time';
    else if (dutyH >= DUTY_MAX - NEAR) status = 'Near duty limit';
    else if (flight >= FLIGHT_MAX - NEAR) status = 'Near flight limit';
    else if (rest !== null && rest < REST_MIN + NEAR) status = 'Tight rest';
    const legs = D.legs.filter((l) => l.crew_id === c.crew_id);
    return {crew: c, id: c.crew_id, fleet: c.fleet, spare: c.act[oi] === 'A', report: hm(rep), release: hm(rel), duty: dutyH, flight,
      nLegs: c.nl[oi], rest, legalAgain: fmtWhen(new Date(r1.getTime() + REST_MIN * 36e5)), status, legs};
  });
  const tone = (s) => (s.startsWith('Not legal') ? 'bad' : s === 'OK' ? 'ok' : s === 'Spare' ? 'mute' : 'warn');
  const rank = (s) => (s.startsWith('Not legal') ? 0 : s.startsWith('Near') ? 1 : s === 'Tight rest' ? 2 : s === 'OK' ? 3 : 4);
  const openTrips = () => [...d3group(D.legs.filter((l) => !l.crew_id), (l) => l.trip_id)].map(([trip, legs]) => ({trip, fleet: legs[0].fleet, note: legs[0].note, legs}));
  function d3group(arr, key) { const m = new Map(); arr.forEach((x) => { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return m; }

  // per-day series for a fleet ('' = all)
  const inF = (f) => (c) => !f || c.fleet === f;
  const flyingOn = (i, f) => D.crews.filter(inF(f)).filter((c) => c.act[i] === 'F').length;
  const perDutyDay = (a, b, f) => { let h = 0, n = 0; D.crews.filter(inF(f)).forEach((c) => { for (let i = a; i <= b; i++) if ('FATR'.includes(c.act[i])) { n++; h += c.hrs[i]; } }); return n ? Math.round(h / n * 100) / 100 : null; };
  function kpiSet(f) {
    const flying = flyingOn(oi, f), avg = Math.round(d3sum(range(1, 8), (k) => flyingOn(oi - k, f)) / 7 * 10) / 10;
    const legs = D.legs.filter(inF(f)), open = legs.filter((l) => !l.crew_id);
    const dt = duty.filter(inF(f)).filter((d) => !d.spare);
    const u7 = perDutyDay(oi - 6, oi, f), u0 = perDutyDay(oi - 13, oi - 7, f);
    return {flying, avg, legs: legs.length, open: open.length, openTrips: new Set(open.map((l) => l.trip_id)).size,
      alerts: dt.filter((d) => d.status !== 'OK').length, notLegal: dt.filter((d) => d.status.startsWith('Not legal')).length, onDuty: duty.filter(inF(f)).length,
      u7, u0, uChange: u7 != null && u0 != null ? Math.round((u7 - u0) * 100) / 100 : null,
      flyingSeries: range(0, 14).map((k) => flyingOn(oi - 13 + k, f)), utilSeries: range(0, 14).map((k) => perDutyDay(oi - 13 + k, oi - 13 + k, f) ?? 0)};
  }
  function q4(f) {
    return D.crews.filter(inF(f)).map((c) => ({id: c.crew_id, fleet: c.fleet, hrs: Math.round(d3sum(c.hrs.slice(0, oi + 1), (x) => x) * 10) / 10, off: [...c.act.slice(0, oi + 1)].filter((a) => a === 'O').length}))
      .sort((a, b) => b.hrs - a.hrs);
  }
  function range(a, b) { const r = []; for (let i = a; i < b; i++) r.push(i); return r; }
  function d3sum(arr, fn) { return arr.reduce((s, x) => s + fn(x), 0); }

  // fleet filter shared across pages (one viewer's convenience)
  const getFleet = () => { try { const v = localStorage.getItem('fx-fleet') || ''; return FLEETS.includes(v) ? v : ''; } catch (e) { return ''; } };
  const setFleet = (v) => { try { localStorage.setItem('fx-fleet', v); } catch (e) {} };
  function chips(el, onChange) {
    let cur = getFleet();
    const draw = () => {
      el.replaceChildren();
      const lab = document.createElement('span'); lab.className = 'lbl'; lab.textContent = 'Fleet'; el.append(lab);
      ['', ...FLEETS].forEach((f) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = f ? SHORT[f] : 'All fleets';
        b.setAttribute('aria-pressed', String(f === cur));
        b.onclick = () => { cur = f; setFleet(f); draw(); onChange(f); };
        el.append(b);
      });
    };
    draw(); return () => cur;
  }

  // KPI tile: number with a short roll-in, optional sparkline and comparison
  const ICON = {
    crew: 'M480-480q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 66-47 113t-113 47ZM160-160v-112q0-34 17.5-62.5T224-378q62-31 126-46.5T480-440q66 0 130 15.5T736-378q29 15 46.5 43.5T800-272v112H160Z',
    open: 'M480-280q17 0 28.5-11.5T520-320q0-17-11.5-28.5T480-360q-17 0-28.5 11.5T440-320q0 17 11.5 28.5T480-280Zm-40-160h80v-240h-80v240Zm40 360q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Z',
    shield: 'M480-80q-139-35-229.5-159.5T160-516v-244l320-120 320 120v244q0 152-90.5 276.5T480-80Zm-40-280 226-226-56-57-170 170-84-84-57 57 141 140Z',
    clock: 'M612-306l56-56-148-148v-210h-80v242l172 172ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Z',
    jet: 'M120-200v-80l320-200v-220q0-25 17.5-42.5T500-760q25 0 42.5 17.5T560-700v220l320 200v80L560-380v220l80 60v60l-140-40-140 40v-60l80-60v-220L120-200Z',
    route: 'M360-120q-66 0-113-47t-47-113v-327q-35-13-57.5-43.5T120-720q0-50 35-85t85-35q50 0 85 35t35 85q0 39-22.5 69.5T280-607v327q0 33 23.5 56.5T360-200q33 0 56.5-23.5T440-280v-400q0-66 47-113t113-47q66 0 113 47t47 113v327q35 13 57.5 43.5T840-240q0 50-35 85t-85 35q-50 0-85-35t-35-85q0-39 22.5-70t57.5-43v-327q0-33-23.5-56.5T600-760q-33 0-56.5 23.5T520-680v400q0 66-47 113t-113 47Z',
  };
  function kpi(el, {icon, label, value, unit = '', cmp = '', spark = null, sparkFmt = String}) {
    el.replaceChildren();
    el.className = 'kpi';
    el.insertAdjacentHTML('beforeend', `<span class="kic"><svg viewBox="0 -960 960 960" aria-hidden="true"><path d="${ICON[icon]}"/></svg></span>`);
    const l = document.createElement('div'); l.className = 'kl'; l.textContent = label;
    const v = document.createElement('div'); v.className = 'kv';
    const n = document.createElement('span'); n.className = 'n'; v.append(n);
    String(value).split('').forEach((ch, i) => { const s = document.createElement('span'); s.className = 'dg'; s.style.animationDelay = `${i * 45}ms`; s.textContent = ch; n.append(s); });
    if (unit) { const u = document.createElement('span'); u.className = 'u'; u.textContent = unit; v.append(u); }
    const c = document.createElement('div'); c.className = 'kc'; c.innerHTML = cmp;
    el.append(l, v);
    if (spark) {
      const W = 240, H = 38, mx = Math.max(...spark, 1), mn = Math.min(...spark, 0);
      const x = (i) => (i / (spark.length - 1)) * (W - 6) + 3, y = (vv) => H - 4 - ((vv - mn) / ((mx - mn) || 1)) * (H - 10);
      const pts = spark.map((vv, i) => `${x(i).toFixed(1)},${y(vv).toFixed(1)}`).join(' ');
      el.insertAdjacentHTML('beforeend', `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Last 14 days, ${esc(sparkFmt(spark[0]))} to ${esc(sparkFmt(spark[spark.length - 1]))}"><polyline points="${pts}" fill="none" stroke="#b08d4c" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${x(spark.length - 1)}" cy="${y(spark[spark.length - 1])}" r="3" fill="#16181d"/></svg>`);
    }
    el.append(c);
  }

  // tooltip
  const tip = () => document.getElementById('tip');
  const showTip = (e, html) => { const t = tip(); if (!t) return; t.innerHTML = html; t.hidden = false; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.min(innerWidth - w - 8, e.clientX + 14) + 'px'; t.style.top = Math.min(innerHeight - h - 8, e.clientY + 14) + 'px'; };
  const hideTip = () => { const t = tip(); if (t) t.hidden = true; };

  // card bodies for a crew and for an open trip (all values are our own data, escaped anyway)
  const legRow = (l) => `<div class="leg"><span>${esc(l.origin)} → ${esc(l.dest)}<small>${esc(l.trip_id)} · leg ${l.leg}</small></span><span>${l.dep.slice(11)}–${l.arr.slice(11)}<small>${f1(l.block_hrs)} h</small></span></div>`;
  function crewCard(d) {
    const c = d.crew, prevRel = c.tm[oi - 1] ? hm(c.tm[oi - 1].split('-')[1]) : null;
    let why;
    if (d.spare) why = `On duty ${d.report}–${d.release} with no trip. It can take an open ${esc(d.fleet)} trip if it can reach the departure airport in time.`;
    else if (d.status === 'Not legal: rest') { const e = new Date(at(oi - 1, c.tm[oi - 1].split('-')[1]).getTime() + REST_MIN * 36e5); why = `Planned on ${f1(d.rest)} hours of rest after yesterday’s ${prevRel} release, short of the ${REST_MIN}-hour minimum. The earliest legal report is ${String(e.getHours()).padStart(2, '0')}:${String(e.getMinutes()).padStart(2, '0')}, so move the report or swap the crew.`; }
    else if (d.status === 'Near duty limit') why = `${f1(d.duty)} hours on duty, ${f1(DUTY_MAX - d.duty)} hours from the ${DUTY_MAX}-hour limit. A delay longer than that would break it.`;
    else if (d.status === 'Near flight limit') why = `${f1(d.flight)} hours of flight time, ${f1(FLIGHT_MAX - d.flight)} hours from the ${FLIGHT_MAX}-hour limit for a two-pilot crew.`;
    else if (d.status === 'Tight rest') why = `${f1(d.rest)} hours of rest before today’s report: legal, within ${NEAR} hour of the minimum.`;
    else why = `Within every limit, with ${f1(DUTY_MAX - d.duty)} hours of duty to spare.`;
    return `<div class="ctag">${d.spare ? 'Spare crew' : 'Crew'} · ${esc(d.fleet)}</div><h3>${esc(d.id)}</h3>
      <p class="csub">${esc(c.pic)} and ${esc(c.sic)} · home base ${esc(c.domicile)} · ${esc(c.schedule)}</p>
      <span class="pill ${tone(d.status)}">${esc(d.status)}</span>
      <div class="cgrid" style="margin-top:10px">
        <div><b>${f1(d.duty)} h</b><span>Duty, limit ${DUTY_MAX}</span></div>
        <div><b>${f1(d.flight)} h</b><span>Flight, limit ${FLIGHT_MAX}</span></div>
        <div><b>${d.rest == null ? 'Off' : f1(d.rest) + ' h'}</b><span>Rest before, min ${REST_MIN}</span></div>
        <div><b>${esc(d.legalAgain)}</b><span>Legal again</span></div>
      </div>
      <p class="ctext">${why}</p>
      ${d.legs.length ? `<h4>Legs today · report ${d.report}, release ${d.release}</h4>${d.legs.map(legRow).join('')}` : ''}`;
  }
  function tripCard(t) {
    const spares = duty.filter((d) => d.spare && d.fleet === t.fleet);
    return `<div class="ctag">Trip with no crew · ${esc(t.fleet)}</div><h3>${esc(t.trip)}</h3>
      <p class="csub">${esc(t.note)}</p><span class="pill bad">Needs a crew</span>
      <h4>Legs</h4>${t.legs.map(legRow).join('')}
      <p class="ctext">${spares.length ? `${spares.length} spare ${esc(t.fleet)} ${spares.length === 1 ? 'crew is' : 'crews are'} on duty today: ${spares.map((s) => `${esc(s.id)} (${s.report}–${s.release})`).join(', ')}.` : `No spare ${esc(t.fleet)} crew is on duty today.`}</p>`;
  }

  window.FXU = {crewCard, tripCard, D, DUTY_MAX, FLIGHT_MAX, REST_MIN, NEAR, Q_CAP, Q_REST, days, OPS, oi, FLEETS, SHORT, ACT, f1, f2, sg, esc, at, hm, legT, mins, dayDate,
    duty, tone, rank, openTrips, kpiSet, q4, perDutyDay, flyingOn, inF, getFleet, setFleet, chips, kpi, showTip, hideTip, range};
})();
