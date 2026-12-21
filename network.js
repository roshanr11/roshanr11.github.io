// The page as a small model you can inspect.
//
// A network of projects, methods and research questions from my work, wired by real
// relationships between them. It is also the page's index:
//   - moving the mouse fires the nearest node; pulses travel to related ideas and name them
//   - hovering a line of text fires its nodes; firing nodes light up the lines they belong to
//   - clicking a node scrolls to where it appears on the page
//   - a 2019 → 2026 slider grows the network in the order the ideas were learned
//   - where the cursor rests, attention concentrates; when everything is still, it breathes
//   - "inspect" (i) shows each section's top features; "map" (?) lays the whole network out
(function () {
  "use strict";

  // [id, label, year first worked on]
  var CLUSTERS = [
    { key: "agents", title: "agents & evaluation", side: "left", nodes: [
      ["edr", "Enterprise Deep Research", 2025], ["deepres", "deep research agents", 2025], ["tooluse", "tool use", 2024],
      ["mcpeval", "MCPEval", 2025], ["mcp", "Model Context Protocol", 2025], ["locobench", "LoCoBench-Agent", 2025],
      ["erosion", "ErosionBench", 2026], ["judges", "LLM judges", 2025], ["failures", "failure taxonomies", 2025],
      ["simulation", "customer simulation", 2025], ["posttrain", "post-training data", 2024]
    ]},
    { key: "voice", title: "voice", side: "left", nodes: [
      ["voice", "real-time voice agents", 2024], ["bland", "Bland AI", 2024], ["varag", "VoiceAgentRAG", 2026],
      ["turntaking", "turn-taking", 2024], ["asr", "speech recognition", 2020], ["whisper", "Whisper-AuT", 2026],
      ["audiocap", "AudioCapBench", 2026], ["siri", "Siri personalization", 2021]
    ]},
    { key: "early", title: "earlier work", side: "left", nodes: [
      ["quadcopter", "teaching a quadcopter to fly", 2020], ["dqn", "deep Q-learning", 2020], ["marl", "multi-agent RL", 2020],
      ["games", "Tetris & Flappy Food Chain", 2019], ["habitat", "embodied AI", 2021], ["slam", "SLAM", 2020],
      ["geospatial", "geospatial vision", 2020], ["vit", "Vision Transformer", 2020], ["captioning", "image captioning", 2020],
      ["gan", "GAN faces", 2020], ["translation", "machine translation", 2020], ["parsing", "dependency parsing", 2020]
    ]},
    { key: "safety", title: "safety", side: "right", nodes: [
      ["oversight", "scalable oversight", 2026], ["rh", "reward hacking", 2026], ["specgaming", "tests that contradict the spec", 2026],
      ["hardcode", "hardcoded test cheats", 2026], ["evalaware", "evaluation awareness", 2026], ["objectives", "learned objectives", 2026],
      ["generalize", "generalization", 2025], ["interp", "interpretability", 2026], ["probes", "activation probes", 2026],
      ["monitoring", "monitoring", 2026], ["quarantine", "false quarantines", 2026], ["trustguard", "Agent Trust Guard", 2026],
      ["forged", "forged authorization", 2026], ["consent", "consent rules", 2026], ["permission", "The Price of Permission", 2026],
      ["swarm", "Swarm on Fire", 2026], ["sybil", "sybil fronts", 2026], ["fingerprints", "behavioral fingerprints", 2026],
      ["freedom", "Simple Freedom", 2026], ["judgeconf", "judge confounds", 2026]
    ]},
    { key: "mind", title: "mind", side: "right", nodes: [
      ["silence", "models inventing silence", 2026], ["meditation", "meditation", 2023], ["attention", "attention", 2023],
      ["intention", "intention → action", 2023], ["credit", "credit assignment", 2026], ["understand", "what is understanding?", 2023],
      ["sadhanapada", "Sadhanapada", 2023], ["sanskrit", "Sanskrit", 2020]
    ]}
  ];
  // Left to right in the map, like a forward pass from early work to current questions.
  var MAP_ORDER = ["early", "voice", "agents", "safety", "mind"];

  var EDGES = [
    ["edr", "deepres"], ["edr", "mcpeval"], ["edr", "tooluse"], ["mcpeval", "mcp"], ["mcp", "tooluse"],
    ["mcpeval", "judges"], ["locobench", "mcpeval"], ["locobench", "generalize"], ["erosion", "edr"],
    ["erosion", "monitoring"], ["erosion", "objectives"], ["judges", "simulation"], ["simulation", "posttrain"],
    ["failures", "posttrain"], ["failures", "judges"], ["posttrain", "rh"], ["posttrain", "generalize"],
    ["judges", "rh"], ["judges", "oversight"], ["judges", "judgeconf"],
    ["voice", "bland"], ["voice", "varag"], ["varag", "deepres"], ["voice", "audiocap"], ["audiocap", "judges"],
    ["whisper", "audiocap"], ["whisper", "asr"], ["asr", "bland"], ["turntaking", "voice"], ["siri", "voice"],
    ["voice", "meditation"],
    ["quadcopter", "dqn"], ["dqn", "credit"], ["dqn", "rh"], ["marl", "dqn"], ["marl", "swarm"],
    ["marl", "permission"], ["games", "dqn"], ["habitat", "quadcopter"], ["slam", "habitat"],
    ["geospatial", "vit"], ["geospatial", "slam"], ["captioning", "vit"], ["captioning", "audiocap"],
    ["gan", "captioning"], ["parsing", "translation"], ["parsing", "sanskrit"], ["translation", "asr"],
    ["rh", "hardcode"], ["rh", "specgaming"], ["hardcode", "specgaming"], ["evalaware", "hardcode"],
    ["evalaware", "judgeconf"], ["rh", "objectives"], ["rh", "credit"], ["objectives", "interp"],
    ["objectives", "generalize"], ["interp", "probes"], ["probes", "monitoring"], ["interp", "attention"],
    ["monitoring", "trustguard"], ["monitoring", "swarm"], ["trustguard", "forged"], ["trustguard", "quarantine"],
    ["quarantine", "monitoring"], ["forged", "consent"], ["permission", "consent"], ["oversight", "monitoring"],
    ["oversight", "permission"], ["swarm", "sybil"], ["sybil", "fingerprints"], ["fingerprints", "swarm"],
    ["freedom", "silence"], ["freedom", "judgeconf"], ["freedom", "objectives"],
    ["meditation", "attention"], ["attention", "intention"], ["intention", "objectives"], ["credit", "intention"],
    ["understand", "interp"], ["understand", "meditation"], ["sadhanapada", "meditation"],
    ["sanskrit", "sadhanapada"], ["silence", "meditation"], ["freedom", "meditation"]
  ];

  var YEAR_MIN = 2019, YEAR_MAX = 2026.99, COL = 700, MAX_LABELS = 7;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- state ----------
  var canvas = document.createElement("canvas");
  canvas.id = "network";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);
  var ctx = canvas.getContext("2d");

  var nodes = [], byId = {}, adj = {}, pulses = [], held = {};
  var W = 0, H = 0, dpr = 1, colors = {}, narrow = false, colLeft = 0, colRight = 0;
  var running = false, last = 0;
  var mouse = { x: -1e4, y: -1e4, moved: -1e9 }, attn = 0;
  var lastInput = performance.now(), breath = 0;
  var year = YEAR_MAX, playing = false, playFrom = 0, playDur = 9000, playStart = 0;
  var mapT = 0, mapTarget = 0, titles = [];
  var inspecting = false;

  CLUSTERS.forEach(function (c, ci) {
    c.nodes.forEach(function (d, i) {
      var n = { id: d[0], label: d[1], year: d[2], cluster: ci, fid: "#" + String((nodes.length * 677 + 211) % 9973).padStart(4, "0"),
                x: 0, y: 0, mx: 0, my: 0, px: 0, py: 0, energy: 0, labelT: 0, named: false, lastFire: -1e9, born: 1 };
      nodes.push(n); byId[n.id] = n; adj[n.id] = [];
    });
  });
  EDGES.forEach(function (e) { adj[e[0]].push(e[1]); adj[e[1]].push(e[0]); });

  // Page elements that mention each node.
  var elsByNode = {};
  var contentEls = Array.prototype.slice.call(document.querySelectorAll("[data-nodes]"));
  contentEls.forEach(function (el) {
    el._nodes = el.getAttribute("data-nodes").split(/\s+/).filter(function (id) { return byId[id]; });
    el._nodes.forEach(function (id) { (elsByNode[id] = elsByNode[id] || []).push(el); });
  });

  // ---------- helpers ----------
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function rgba(hex, a) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h.replace(/./g, "$&$&");
    var n = parseInt(h, 16);
    return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + Math.max(0, Math.min(1, a)) + ")";
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    colors.ink = cs.getPropertyValue("--muted").trim() || "#737069";
    colors.hot = cs.getPropertyValue("--text").trim() || "#1c1c1c";
    colors.bg = cs.getPropertyValue("--bg").trim() || "#fcfbf8";
  }

  // ---------- layouts ----------
  // Margin layout: clusters in the side margins (or stacked bands on phones).
  // Map layout: one column per cluster across the whole screen.
  function layout() {
    var margin = (W - COL) / 2;
    narrow = margin < 150;
    colLeft = narrow ? 0 : margin; colRight = narrow ? W : W - margin;
    var rand = rng(7), regions;

    if (!narrow) {
      var L = [16, margin - 12], R = [W - margin + 12, W - 16], count = { left: 0, right: 0 }, y = { left: 0.04, right: 0.04 };
      var span = { left: W >= 1160 ? 0.8 : 0.92, right: 0.92 }; // leave room for the timeline control bottom-left
      CLUSTERS.forEach(function (c) { count[c.side] += c.nodes.length; });
      regions = CLUSTERS.map(function (c) {
        var s = span[c.side] * c.nodes.length / count[c.side], x = c.side === "left" ? L : R, y0 = y[c.side];
        y[c.side] += s;
        return [x[0], x[1], y0 * H, (y0 + s) * H - 14];
      });
    } else {
      var yy = 0.03;
      regions = CLUSTERS.map(function (c) {
        var s = 0.94 * c.nodes.length / nodes.length, r = [16, W - 16, yy * H, (yy + s) * H - 10];
        yy += s; return r;
      });
    }
    CLUSTERS.forEach(function (c, ci) {
      var r = regions[ci], rw = r[1] - r[0], rh = r[3] - r[2];
      var cols = Math.max(2, Math.min(4, Math.round(rw / 95))), rows = Math.ceil(c.nodes.length / cols);
      var cw = rw / cols, ch = rh / rows;
      c.nodes.forEach(function (d, i) {
        var n = byId[d[0]], row = Math.floor(i / cols), col = i % cols;
        if (row % 2) col = cols - 1 - col;
        n.mx = r[0] + (col + 0.5 + (rand() - 0.5) * 0.7) * cw;
        n.my = r[2] + (row + 0.5 + (rand() - 0.5) * 0.6) * ch;
      });
    });

    // Map layout.
    titles = [];
    var rand2 = rng(11);
    if (W >= 760) {
      var colW = (W - 48) / MAP_ORDER.length, top = 0.14 * H, bottom = 0.9 * H;
      MAP_ORDER.forEach(function (key, k) {
        var c = CLUSTERS.filter(function (cl) { return cl.key === key; })[0];
        var x0 = 24 + k * colW + 14;
        titles.push({ text: c.title, x: x0, y: top - 34 });
        c.nodes.forEach(function (d, i) {
          var n = byId[d[0]];
          n.px = x0 + rand2() * Math.min(40, colW * 0.15);
          n.py = top + (i + 0.5) * (bottom - top) / c.nodes.length;
        });
      });
    } else {
      var rowsNeeded = MAP_ORDER.length;
      CLUSTERS.forEach(function (c) { rowsNeeded += Math.ceil(c.nodes.length / 2); });
      var yb = 0.07 * H, perRow = Math.max(15, (H - 0.07 * H - 120) / rowsNeeded);
      MAP_ORDER.forEach(function (key) {
        var c = CLUSTERS.filter(function (cl) { return cl.key === key; })[0];
        titles.push({ text: c.title, x: 16, y: yb });
        yb += perRow;
        c.nodes.forEach(function (d, i) {
          var n = byId[d[0]];
          n.px = 22 + (i % 2) * (W - 28) / 2;
          n.py = yb + Math.floor(i / 2) * perRow;
        });
        yb += Math.ceil(c.nodes.length / 2) * perRow;
      });
    }
    place();
  }

  function place() {
    var m = ease(mapT);
    nodes.forEach(function (n) { n.x = n.mx + (n.px - n.mx) * m; n.y = n.my + (n.py - n.my) * m; });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
    draw(performance.now());
  }

  // ---------- drawing ----------
  function focusOf(n) {
    if (attn <= 0.001) return 1;
    var d = Math.hypot(n.x - mouse.x, n.y - mouse.y), g = Math.exp(-d * d / (2 * 170 * 170));
    return 1 + attn * (1.5 * g - 0.45);
  }

  function veil() {
    var a = (narrow ? 0.6 : 0.72) * (1 - ease(mapT));
    if (a <= 0.01) return;
    var edge = 50, left = narrow ? -edge : colLeft - 10, right = narrow ? W + edge : colRight + 10;
    var g = ctx.createLinearGradient(left - edge, 0, right + edge, 0), f = edge / (right - left + 2 * edge);
    g.addColorStop(0, rgba(colors.bg, 0)); g.addColorStop(f, rgba(colors.bg, a));
    g.addColorStop(1 - f, rgba(colors.bg, a)); g.addColorStop(1, rgba(colors.bg, 0));
    ctx.fillStyle = g;
    ctx.fillRect(left - edge, 0, right - left + 2 * edge, H);
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    var b = breath * (0.5 - 0.5 * Math.cos(2 * Math.PI * (now % 10000) / 10000));
    var m = ease(mapT);

    ctx.lineWidth = 1;
    EDGES.forEach(function (e) {
      var a = byId[e[0]], c = byId[e[1]], born = Math.min(a.born, c.born);
      if (born <= 0) return;
      var len = Math.hypot(a.x - c.x, a.y - c.y), f = (focusOf(a) + focusOf(c)) / 2;
      var base = (len > 300 && m < 0.5 ? 0.11 : 0.24) * (narrow ? 1 - 0.45 * m : 1) * (1 + 0.8 * b) * f * born;
      ctx.strokeStyle = rgba(colors.ink, base);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    });

    pulses.forEach(function (p) {
      var a = byId[p.from], c = byId[p.to], t = Math.min(p.t, 1);
      var hx = a.x + (c.x - a.x) * t, hy = a.y + (c.y - a.y) * t;
      ctx.strokeStyle = rgba(colors.hot, 0.5 * (1 - t * 0.4));
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = rgba(colors.hot, 0.8);
      ctx.beginPath(); ctx.arc(hx, hy, 2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.lineWidth = 1;

    nodes.forEach(function (n) {
      if (n.born <= 0) return;
      var f = focusOf(n);
      ctx.fillStyle = n.energy > 0.02
        ? rgba(colors.hot, (0.45 + 0.55 * n.energy) * n.born)
        : rgba(colors.ink, (0.55 + 0.3 * b) * f * n.born);
      var r = (2.4 + 2.3 * n.energy + 1.1 * b) * (0.4 + 0.6 * n.born);
      ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2); ctx.fill();
    });

    veil();

    // Cluster titles in the map.
    if (m > 0.02) {
      ctx.font = "italic 14px 'Source Serif 4', Georgia, serif";
      ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillStyle = rgba(colors.hot, 0.75 * m);
      titles.forEach(function (t) { ctx.fillText(t.text, t.x, t.y); });
    }

    drawLabels(m);
  }

  // Names: newest first, never overlapping each other or (outside the map) the text column.
  function drawLabels(m) {
    var mapping = m > 0.6;
    ctx.font = "italic " + (narrow && mapping ? 11 : 13) + "px 'Source Serif 4', Georgia, serif";
    ctx.textBaseline = "middle"; ctx.textAlign = "left";
    var list = nodes.filter(function (n) { return n.born > 0.5 && (mapping || (n.labelT > 0 && n.named)); });
    list.sort(function (p, q) { return (q.labelT + q.energy * 1000) - (p.labelT + p.energy * 1000); });
    var placed = mapping ? titles.map(function (t) { return { x: t.x, y: t.y - (narrow ? 8 : 10), w: narrow ? 130 : 160, h: narrow ? 16 : 20 }; }) : [];
    list.forEach(function (n) {
      if (!mapping && (narrow || placed.length >= MAX_LABELS)) return;
      var w = ctx.measureText(n.label).width, h = narrow && mapping ? 13 : 16, outward = mapping ? 1 : (n.x < W / 2 ? -1 : 1);
      var cands = [
        [outward < 0 ? n.x - 9 - w : n.x + 9, n.y - h / 2],
        [outward < 0 ? n.x + 9 : n.x - 9 - w, n.y - h / 2],
        [n.x - w / 2, n.y - 8 - h], [n.x - w / 2, n.y + 8]
      ];
      for (var i = 0; i < (narrow && mapping ? 1 : cands.length); i++) {
        var r = { x: cands[i][0] - 3, y: cands[i][1], w: w + 6, h: h };
        if (r.x < 2 || r.x + r.w > W - 2 || r.y < 2 || r.y + r.h > H - 2) continue;
        if (!mapping && !narrow && r.x < colRight && r.x + r.w > colLeft) continue;
        if (placed.some(function (o) { return r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h; })) continue;
        placed.push(r);
        var a = mapping ? Math.max(0.85 * m, Math.min(1, n.labelT / 600) + n.energy) : Math.min(1, n.labelT / 600);
        a = Math.min(1, a) * n.born;
        ctx.fillStyle = rgba(colors.bg, 0.85 * a);
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = rgba(n.energy > 0.3 ? colors.hot : colors.ink, a);
        ctx.fillText(n.label, r.x + 3, r.y + h / 2 + 1);
        return;
      }
    });
  }

  // ---------- activity ----------
  function lightElements(id, ms) {
    (elsByNode[id] || []).slice(0, 2).forEach(function (el) {
      if (el === hoverEl) return;
      el.classList.add("lit");
      clearTimeout(el._litTimer);
      el._litTimer = setTimeout(function () { el.classList.remove("lit"); }, ms);
    });
  }

  function fire(n, depth, now) {
    if (!n || n.born < 0.5 || now - n.lastFire < 500) return;
    n.lastFire = now; n.energy = 1; n.labelT = 1500; n.named = depth <= 1;
    if (depth <= 1 && !playing) lightElements(n.id, 1300);
    if (depth >= 2 || reduceMotion.matches) { start(); return; }
    adj[n.id].forEach(function (id) {
      var m = byId[id];
      if (m.born < 0.5 || (depth === 1 && Math.random() < 0.55)) return;
      var len = Math.hypot(m.x - n.x, m.y - n.y);
      pulses.push({ from: n.id, to: id, t: 0, dur: Math.max(350, len * 1.6), depth: depth + 1 });
    });
    start();
  }

  function isActive(now) {
    if (pulses.length || playing || Math.abs(mapT - mapTarget) > 0.001) return true;
    if (Object.keys(held).length) return true;
    if (attn > 0.003 || breath > 0.003) return true;
    if (!reduceMotion.matches && now - lastInput > 10000 && document.visibilityState === "visible") return true;
    return nodes.some(function (n) { return n.energy > 0 || n.labelT > 0 || (n.born > 0 && n.born < 1); });
  }

  function step(now) {
    var dt = Math.min(64, now - last); last = now;

    // Timeline playback.
    if (playing) {
      var t = clamp((now - playStart) / playDur, 0, 1);
      setYear(playFrom + (YEAR_MAX - playFrom) * t, true);
      if (t >= 1) { playing = false; updatePlayButton(); }
    }
    nodes.forEach(function (n) {
      var target = clamp((year - n.year + 0.25) * 4, 0, 1);
      n.born += clamp(target - n.born, -dt / 300, dt / 300);
      n.energy = Math.max(0, n.energy - dt / 900);
      n.labelT = Math.max(0, n.labelT - dt);
      if (held[n.id] && n.born > 0.5) { n.energy = Math.max(n.energy, 0.8); n.labelT = Math.max(n.labelT, 700); n.named = true; }
    });
    for (var i = pulses.length - 1; i >= 0; i--) {
      var p = pulses[i];
      p.t += dt / p.dur;
      if (p.t >= 1) { pulses.splice(i, 1); fire(byId[p.to], p.depth, now); }
    }

    // Attention follows a recently moved cursor, then relaxes.
    var attnTarget = !reduceMotion.matches && now - mouse.moved < 1500 ? 1 : 0;
    attn += (attnTarget - attn) * Math.min(1, dt / 250);
    if (attn < 0.003 && !attnTarget) attn = 0;

    // Breathing after 10 s of stillness.
    var breathTarget = !reduceMotion.matches && now - lastInput > 10000 ? 1 : 0;
    breath += (breathTarget - breath) * Math.min(1, dt / (breathTarget ? 2000 : 300));
    if (breath < 0.003 && !breathTarget) breath = 0;

    // Map transition.
    if (mapT !== mapTarget) {
      mapT += clamp(mapTarget - mapT, -dt / 700, dt / 700);
      if (reduceMotion.matches) mapT = mapTarget;
      place();
    }

    draw(now);
    if (isActive(now)) requestAnimationFrame(step); else running = false;
  }

  function start() {
    if (running) return;
    running = true; last = performance.now();
    requestAnimationFrame(step);
  }

  function nearest(x, y, maxDist) {
    var best = null, bd = maxDist;
    nodes.forEach(function (n) {
      if (n.born < 0.5) return;
      var d = Math.hypot(n.x - x, n.y - y);
      if (d < bd) { bd = d; best = n; }
    });
    return best;
  }

  // ---------- timeline ----------
  var slider = document.getElementById("epoch"), yearOut = document.getElementById("epoch-year"), playBtn = document.getElementById("epoch-play");

  function setYear(v, fromPlay) {
    var prev = year;
    year = clamp(v, YEAR_MIN, YEAR_MAX);
    if (slider) slider.value = year;
    if (yearOut) yearOut.textContent = Math.floor(year);
    // Announce ideas as they are learned.
    var now = performance.now();
    nodes.forEach(function (n) {
      var born = n.year - 0.25;
      if (prev < born && year >= born) {
        n.lastFire = -1e9;
        setTimeout(function () { fire(n, 1, performance.now()); }, Math.random() * 400);
      }
    });
    start();
  }
  function updatePlayButton() {
    if (playBtn) { playBtn.textContent = playing ? "❚❚" : "▶"; playBtn.setAttribute("aria-label", playing ? "Pause" : "Replay from 2019"); }
  }
  if (slider) {
    slider.addEventListener("input", function () { playing = false; updatePlayButton(); setYear(parseFloat(slider.value), false); });
  }
  if (playBtn) {
    playBtn.addEventListener("click", function () {
      if (playing) { playing = false; updatePlayButton(); return; }
      if (year >= YEAR_MAX - 0.01) setYear(YEAR_MIN, false);
      playFrom = year; playDur = 9000 * (YEAR_MAX - year) / (YEAR_MAX - YEAR_MIN); playStart = performance.now();
      playing = true; updatePlayButton(); start();
    });
  }

  // ---------- content <-> network ----------
  var hoverEl = null;
  contentEls.forEach(function (el) {
    el.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      hoverEl = el; held = {};
      el._nodes.forEach(function (id, i) {
        held[id] = true;
        var n = byId[id];
        setTimeout(function () { n.lastFire = -1e9; fire(n, 0, performance.now()); }, i * 90);
      });
      if (inspecting) showLens(el, e.clientX, e.clientY);
      start();
    });
    el.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      if (hoverEl === el) { hoverEl = null; held = {}; }
      hideLens();
    });
    el.addEventListener("pointermove", function (e) { if (inspecting && e.pointerType === "mouse") moveLens(e.clientX, e.clientY); });
  });

  function scrollToNode(n) {
    var el = (elsByNode[n.id] || [])[0];
    if (!el) {
      // No line of its own: jump to the line of its closest neighbour that has one.
      var nb = adj[n.id].filter(function (id) { return elsByNode[id]; })[0];
      el = nb && elsByNode[nb][0];
    }
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "center" });
    el.classList.add("lit");
    clearTimeout(el._litTimer);
    el._litTimer = setTimeout(function () { el.classList.remove("lit"); }, 2200);
  }

  function overContent(target) { return target && target.closest && target.closest("main, .controls, .lens, .map-close, a, button, input"); }

  // ---------- pointer ----------
  var lx = null, ly = null, travelled = 0;
  window.addEventListener("pointermove", function (e) {
    lastInput = performance.now();
    if (e.pointerType !== "mouse") return;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = lastInput;
    var hit = nearest(e.clientX, e.clientY, 12);
    document.body.classList.toggle("on-node", !!hit && !overContent(e.target));
    if (lx !== null) travelled += Math.hypot(e.clientX - lx, e.clientY - ly);
    lx = e.clientX; ly = e.clientY;
    if (travelled >= 28) {
      travelled = 0;
      var n = nearest(e.clientX, e.clientY, 160);
      if (n) fire(n, 0, performance.now());
    }
    start();
  }, { passive: true });

  window.addEventListener("pointerdown", function (e) {
    lastInput = performance.now();
    if (e.pointerType === "mouse") return;
    var el = e.target.closest && e.target.closest("[data-nodes]");
    if (el && !mapTarget) {
      el._nodes.forEach(function (id) { byId[id].lastFire = -1e9; fire(byId[id], 0, performance.now()); });
      if (inspecting) showLens(el, e.clientX, e.clientY);
      return;
    }
    var n = nearest(e.clientX, e.clientY, 220);
    if (n) fire(n, 0, performance.now());
  }, { passive: true });

  window.addEventListener("click", function (e) {
    if (overContent(e.target) && !mapTarget) return;
    if (e.target.closest && e.target.closest("a, button, input, .controls")) return;
    var n = nearest(e.clientX, e.clientY, mapTarget ? 24 : 14);
    if (!n) return;
    if (mapTarget) { setMap(false); setTimeout(function () { scrollToNode(n); }, 450); }
    else scrollToNode(n);
  });

  ["scroll", "keydown", "wheel", "touchstart"].forEach(function (ev) {
    window.addEventListener(ev, function () { lastInput = performance.now(); }, { passive: true });
  });
  setInterval(function () { if (performance.now() - lastInput > 10000) start(); }, 1000);

  // ---------- inspect lens ----------
  var lens = document.createElement("div");
  lens.className = "lens"; lens.setAttribute("aria-hidden", "true"); lens.hidden = true;
  document.body.appendChild(lens);

  function features(ids) {
    var score = {};
    ids.forEach(function (id, i) { score[id] = 0.94 - 0.06 * i; });
    ids.forEach(function (id) {
      adj[id].forEach(function (nb) { if (ids.indexOf(nb) < 0) score[nb] = Math.min(0.62, (score[nb] || 0.18) + 0.14); });
    });
    return Object.keys(score).filter(function (id) { return byId[id].born > 0.5; })
      .map(function (id) { return { n: byId[id], v: score[id] }; })
      .sort(function (a, b) { return b.v - a.v; }).slice(0, 6);
  }

  function showLens(el, x, y) {
    var text = el.textContent.replace(/\s+/g, " ").trim();
    if (text.length > 42) text = text.slice(0, 40) + "…";
    var rows = features(el._nodes).map(function (f) {
      return '<div class="feat"><span class="fid">' + f.n.fid + '</span><span class="fname">' + f.n.label +
        '</span><span class="bar"><i style="width:' + Math.round(f.v * 100) + '%"></i></span><span class="val">' + f.v.toFixed(2) + "</span></div>";
    }).join("");
    lens.innerHTML = '<div class="lens-head">top features · <em>' + text.replace(/</g, "&lt;") + "</em></div>" + rows;
    lens.hidden = false;
    moveLens(x, y);
  }
  function moveLens(x, y) {
    if (lens.hidden) return;
    var w = lens.offsetWidth, h = lens.offsetHeight;
    var lx2 = x + 18 + w > W - 8 ? x - 18 - w : x + 18, ly2 = y + 18 + h > H - 8 ? y - 18 - h : y + 18;
    lens.style.transform = "translate(" + Math.max(8, lx2) + "px," + Math.max(8, ly2) + "px)";
  }
  function hideLens() { lens.hidden = true; }

  function setInspect(on) {
    inspecting = on;
    document.body.classList.toggle("inspecting", on);
    var btn = document.getElementById("inspect-toggle");
    if (btn) btn.setAttribute("aria-pressed", on ? "true" : "false");
    if (!on) hideLens();
  }

  // ---------- map ----------
  function setMap(on) {
    mapTarget = on ? 1 : 0;
    document.body.classList.toggle("mapping", on);
    var btn = document.getElementById("map-toggle");
    if (btn) btn.setAttribute("aria-pressed", on ? "true" : "false");
    if (on) { setInspect(false); window.scrollTo({ top: window.scrollY }); }
    start();
  }

  var inspectBtn = document.getElementById("inspect-toggle"), mapBtn = document.getElementById("map-toggle"), mapClose = document.querySelector(".map-close");
  if (inspectBtn) inspectBtn.addEventListener("click", function () { setInspect(!inspecting); });
  if (mapBtn) mapBtn.addEventListener("click", function () { setMap(!mapTarget); });
  if (mapClose) mapClose.addEventListener("click", function () { setMap(false); });

  window.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "textarea" || (tag === "input" && e.target.type !== "range")) return;
    if (e.key === "i") setInspect(!inspecting);
    else if (e.key === "?" || e.key === "m") setMap(!mapTarget);
    else if (e.key === "Escape") { setMap(false); setInspect(false); }
  });

  // ---------- theme & resize ----------
  function recolor() { readColors(); draw(performance.now()); }
  new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolor);
  window.addEventListener("resize", resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(performance.now()); });

  readColors();
  resize();

  // First visit this session: grow the network from 2019 to today.
  var intro = false;
  try { intro = !sessionStorage.getItem("grown"); sessionStorage.setItem("grown", "1"); } catch (e) { intro = true; }
  if (intro && !reduceMotion.matches) {
    year = YEAR_MIN;
    nodes.forEach(function (n) { n.born = clamp((year - n.year + 0.25) * 4, 0, 1); });
    setYear(YEAR_MIN, false);
    playFrom = YEAR_MIN; playDur = 5000; playStart = performance.now() + 400; playing = true;
    updatePlayButton(); start();
  } else {
    setYear(YEAR_MAX, false);
  }
})();
