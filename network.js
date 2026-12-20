// Background "neural network" built from the ideas in my work.
// Nodes are projects, methods and research questions from my GitHub and papers;
// edges are real relationships between them. Moving the mouse fires the nearest
// node, and pulses travel along its connections, lighting up related ideas.
(function () {
  "use strict";

  // Clusters, in the order they are laid out. Related nodes are listed next to each other.
  var CLUSTERS = [
    { side: "left", nodes: [
      ["edr", "Enterprise Deep Research"], ["deepres", "deep research agents"], ["tooluse", "tool use"],
      ["mcpeval", "MCPEval"], ["mcp", "Model Context Protocol"], ["locobench", "LoCoBench-Agent"],
      ["erosion", "ErosionBench"], ["judges", "LLM judges"], ["failures", "failure taxonomies"],
      ["simulation", "customer simulation"], ["posttrain", "post-training data"]
    ]},
    { side: "left", nodes: [
      ["voice", "real-time voice agents"], ["bland", "Bland AI"], ["varag", "VoiceAgentRAG"],
      ["turntaking", "turn-taking"], ["asr", "speech recognition"], ["whisper", "Whisper-AuT"],
      ["audiocap", "AudioCapBench"], ["siri", "Siri personalization"]
    ]},
    { side: "left", nodes: [
      ["quadcopter", "teaching a quadcopter to fly"], ["dqn", "deep Q-learning"], ["marl", "multi-agent RL"],
      ["games", "Tetris & Flappy Food Chain"], ["habitat", "embodied AI"], ["slam", "SLAM"],
      ["geospatial", "geospatial vision"], ["vit", "Vision Transformer"], ["captioning", "image captioning"],
      ["gan", "GAN faces"], ["translation", "machine translation"], ["parsing", "dependency parsing"]
    ]},
    { side: "right", nodes: [
      ["oversight", "scalable oversight"], ["rh", "reward hacking"], ["specgaming", "tests that contradict the spec"],
      ["hardcode", "hardcoded test cheats"], ["evalaware", "evaluation awareness"], ["objectives", "learned objectives"],
      ["generalize", "generalization"], ["interp", "interpretability"], ["probes", "activation probes"],
      ["monitoring", "monitoring"], ["quarantine", "false quarantines"], ["trustguard", "Agent Trust Guard"],
      ["forged", "forged authorization"], ["consent", "consent rules"], ["permission", "The Price of Permission"],
      ["swarm", "Swarm on Fire"], ["sybil", "sybil fronts"], ["fingerprints", "behavioral fingerprints"],
      ["freedom", "Simple Freedom"], ["judgeconf", "judge confounds"]
    ]},
    { side: "right", nodes: [
      ["silence", "models inventing silence"], ["meditation", "meditation"], ["attention", "attention"],
      ["intention", "intention → action"], ["credit", "credit assignment"], ["understand", "what is understanding?"],
      ["sadhanapada", "Sadhanapada"], ["sanskrit", "Sanskrit"]
    ]}
  ];

  var EDGES = [
    // agents & evaluation
    ["edr", "deepres"], ["edr", "mcpeval"], ["edr", "tooluse"], ["mcpeval", "mcp"], ["mcp", "tooluse"],
    ["mcpeval", "judges"], ["locobench", "mcpeval"], ["locobench", "generalize"], ["erosion", "edr"],
    ["erosion", "monitoring"], ["erosion", "objectives"], ["judges", "simulation"], ["simulation", "posttrain"],
    ["failures", "posttrain"], ["failures", "judges"], ["posttrain", "rh"], ["posttrain", "generalize"],
    ["judges", "rh"], ["judges", "oversight"], ["judges", "judgeconf"],
    // voice
    ["voice", "bland"], ["voice", "varag"], ["varag", "deepres"], ["voice", "audiocap"], ["audiocap", "judges"],
    ["whisper", "audiocap"], ["whisper", "asr"], ["asr", "bland"], ["turntaking", "voice"], ["siri", "voice"],
    ["voice", "meditation"],
    // earlier work
    ["quadcopter", "dqn"], ["dqn", "credit"], ["dqn", "rh"], ["marl", "dqn"], ["marl", "swarm"],
    ["marl", "permission"], ["games", "dqn"], ["habitat", "quadcopter"], ["slam", "habitat"],
    ["geospatial", "vit"], ["geospatial", "slam"], ["captioning", "vit"], ["captioning", "audiocap"],
    ["gan", "captioning"], ["parsing", "translation"], ["parsing", "sanskrit"], ["translation", "asr"],
    // safety
    ["rh", "hardcode"], ["rh", "specgaming"], ["hardcode", "specgaming"], ["evalaware", "hardcode"],
    ["evalaware", "judgeconf"], ["rh", "objectives"], ["rh", "credit"], ["objectives", "interp"],
    ["objectives", "generalize"], ["interp", "probes"], ["probes", "monitoring"], ["interp", "attention"],
    ["monitoring", "trustguard"], ["monitoring", "swarm"], ["trustguard", "forged"], ["trustguard", "quarantine"],
    ["quarantine", "monitoring"], ["forged", "consent"], ["permission", "consent"], ["oversight", "monitoring"],
    ["oversight", "permission"], ["swarm", "sybil"], ["sybil", "fingerprints"], ["fingerprints", "swarm"],
    ["freedom", "silence"], ["freedom", "judgeconf"], ["freedom", "objectives"],
    // mind
    ["meditation", "attention"], ["attention", "intention"], ["intention", "objectives"], ["credit", "intention"],
    ["understand", "interp"], ["understand", "meditation"], ["sadhanapada", "meditation"],
    ["sanskrit", "sadhanapada"], ["silence", "meditation"], ["freedom", "meditation"]
  ];

  var canvas = document.createElement("canvas");
  canvas.id = "network";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);
  var ctx = canvas.getContext("2d");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var nodes = [], byId = {}, adj = {}, pulses = [];
  var W = 0, H = 0, dpr = 1, colors = {}, running = false, last = 0;
  var colLeft = 0, colRight = 0, narrow = false;
  var COL = 700, MAX_LABELS = 7;

  CLUSTERS.forEach(function (c, ci) {
    c.nodes.forEach(function (d) {
      var n = { id: d[0], label: d[1], cluster: ci, x: 0, y: 0, energy: 0, labelT: 0, lastFire: -1e9 };
      nodes.push(n); byId[n.id] = n; adj[n.id] = [];
    });
  });
  EDGES.forEach(function (e) {
    if (!byId[e[0]] || !byId[e[1]]) return;
    adj[e[0]].push(e[1]); adj[e[1]].push(e[0]);
  });

  // Small seeded random so the layout is the same on every visit.
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function layout() {
    var margin = (W - COL) / 2;
    narrow = margin < 150;
    colLeft = narrow ? 0 : margin; colRight = narrow ? W : W - margin;
    var rand = rng(7);

    // Regions: margins on wide screens, stacked bands across the full width on narrow ones.
    var regions;
    if (!narrow) {
      var L = [16, margin - 12], R = [W - margin + 12, W - 16];
      var leftCounts = 0, rightCounts = 0;
      CLUSTERS.forEach(function (c) { if (c.side === "left") leftCounts += c.nodes.length; else rightCounts += c.nodes.length; });
      var yl = 0.04, yr = 0.04;
      regions = CLUSTERS.map(function (c) {
        var span = 0.92 * c.nodes.length / (c.side === "left" ? leftCounts : rightCounts);
        var x = c.side === "left" ? L : R;
        var y0 = c.side === "left" ? yl : yr;
        if (c.side === "left") yl += span; else yr += span;
        return [x[0], x[1], y0 * H, (y0 + span) * H - 14];
      });
    } else {
      var total = nodes.length, y = 0.03;
      regions = CLUSTERS.map(function (c) {
        var span = 0.94 * c.nodes.length / total, r = [16, W - 16, y * H, (y + span) * H - 10];
        y += span; return r;
      });
    }

    CLUSTERS.forEach(function (c, ci) {
      var r = regions[ci], rw = r[1] - r[0], rh = r[3] - r[2];
      var cols = Math.max(2, Math.min(4, Math.round(rw / 95)));
      var rows = Math.ceil(c.nodes.length / cols);
      var cw = rw / cols, ch = rh / rows;
      c.nodes.forEach(function (d, i) {
        var n = byId[d[0]], row = Math.floor(i / cols), col = i % cols;
        if (row % 2) col = cols - 1 - col; // snake order keeps listed neighbours close
        n.x = r[0] + (col + 0.5 + (rand() - 0.5) * 0.7) * cw;
        n.y = r[2] + (row + 0.5 + (rand() - 0.5) * 0.6) * ch;
      });
    });
  }

  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    colors.ink = cs.getPropertyValue("--muted").trim() || "#737069";
    colors.hot = cs.getPropertyValue("--text").trim() || "#1c1c1c";
    colors.bg = cs.getPropertyValue("--bg").trim() || "#fcfbf8";
  }

  function rgba(hex, a) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h.replace(/./g, "$&$&");
    var n = parseInt(h, 16);
    return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")";
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
    draw();
  }

  // Fade whatever sits behind the text column so the page stays readable.
  function veil() {
    var edge = 50, a = narrow ? 0.78 : 0.92;
    var left = narrow ? -edge : colLeft - 10, right = narrow ? W + edge : colRight + 10;
    var g = ctx.createLinearGradient(left - edge, 0, right + edge, 0);
    var f = edge / (right - left + 2 * edge);
    g.addColorStop(0, rgba(colors.bg, 0)); g.addColorStop(f, rgba(colors.bg, a));
    g.addColorStop(1 - f, rgba(colors.bg, a)); g.addColorStop(1, rgba(colors.bg, 0));
    ctx.fillStyle = g;
    ctx.fillRect(left - edge, 0, right - left + 2 * edge, H);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    ctx.lineWidth = 1;
    EDGES.forEach(function (e) {
      var a = byId[e[0]], b = byId[e[1]];
      if (!a || !b) return;
      var len = Math.hypot(a.x - b.x, a.y - b.y);
      ctx.strokeStyle = rgba(colors.ink, len > 300 ? 0.11 : 0.24);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });

    pulses.forEach(function (p) {
      var a = byId[p.from], b = byId[p.to], t = Math.min(p.t, 1);
      var hx = a.x + (b.x - a.x) * t, hy = a.y + (b.y - a.y) * t;
      ctx.strokeStyle = rgba(colors.hot, 0.5 * (1 - t * 0.4));
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = rgba(colors.hot, 0.8);
      ctx.beginPath(); ctx.arc(hx, hy, 2, 0, Math.PI * 2); ctx.fill();
    });

    nodes.forEach(function (n) {
      ctx.fillStyle = n.energy > 0.02 ? rgba(colors.hot, 0.45 + 0.55 * n.energy) : rgba(colors.ink, 0.55);
      ctx.beginPath(); ctx.arc(n.x, n.y, 2.4 + 2.3 * n.energy, 0, Math.PI * 2); ctx.fill();
    });

    veil();

    // Names of nodes that just fired: newest first, never overlapping each other
    // or (on wide screens) the text column, at most MAX_LABELS at a time.
    ctx.font = "italic 13px 'Source Serif 4', Georgia, serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    var placed = [];
    nodes.filter(function (n) { return n.labelT > 0 && n.named; })
      .sort(function (p, q) { return q.labelT - p.labelT; })
      .forEach(function (n) {
        // Phones have no margins, so names would land on the text: pulses only.
        if (narrow || placed.length >= MAX_LABELS) return;
        var w = ctx.measureText(n.label).width, h = 16;
        var outward = n.x < W / 2 ? -1 : 1;
        var cands = [
          [outward < 0 ? n.x - 9 - w : n.x + 9, n.y - h / 2],
          [outward < 0 ? n.x + 9 : n.x - 9 - w, n.y - h / 2],
          [n.x - w / 2, n.y - 8 - h], [n.x - w / 2, n.y + 8]
        ];
        for (var i = 0; i < cands.length; i++) {
          var r = { x: cands[i][0] - 3, y: cands[i][1], w: w + 6, h: h };
          if (r.x < 2 || r.x + r.w > W - 2 || r.y < 2 || r.y + r.h > H - 2) continue;
          if (!narrow && r.x < colRight && r.x + r.w > colLeft) continue;
          if (placed.some(function (o) { return r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h; })) continue;
          placed.push(r);
          var a = Math.min(1, n.labelT / 600);
          ctx.fillStyle = rgba(colors.bg, 0.85 * a);
          ctx.fillRect(r.x, r.y, r.w, r.h);
          ctx.fillStyle = rgba(colors.ink, a);
          ctx.fillText(n.label, r.x + 3, r.y + h / 2 + 1);
          return;
        }
      });
  }

  function fire(n, depth, now) {
    if (now - n.lastFire < 500) return;
    n.lastFire = now; n.energy = 1; n.labelT = 1500; n.named = depth <= 1;
    if (depth >= 2) return;
    adj[n.id].forEach(function (id) {
      if (depth === 1 && Math.random() < 0.55) return;
      var m = byId[id], len = Math.hypot(m.x - n.x, m.y - n.y);
      pulses.push({ from: n.id, to: id, t: 0, dur: Math.max(350, len * 1.6), depth: depth + 1 });
    });
    start();
  }

  function step(now) {
    var dt = Math.min(64, now - last); last = now;
    nodes.forEach(function (n) {
      n.energy = Math.max(0, n.energy - dt / 900);
      n.labelT = Math.max(0, n.labelT - dt);
    });
    for (var i = pulses.length - 1; i >= 0; i--) {
      var p = pulses[i];
      p.t += dt / p.dur;
      if (p.t >= 1) { pulses.splice(i, 1); fire(byId[p.to], p.depth, now); }
    }
    draw();
    var alive = pulses.length || nodes.some(function (n) { return n.energy > 0 || n.labelT > 0; });
    if (alive) requestAnimationFrame(step); else running = false;
  }

  function start() {
    if (running || reduceMotion.matches) return;
    running = true; last = performance.now();
    requestAnimationFrame(step);
  }

  function nearest(x, y, maxDist) {
    var best = null, bd = maxDist;
    nodes.forEach(function (n) {
      var d = Math.hypot(n.x - x, n.y - y);
      if (d < bd) { bd = d; best = n; }
    });
    return best;
  }

  // Every small movement of the mouse fires the closest neuron.
  var lx = null, ly = null, travelled = 0;
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || reduceMotion.matches) return;
    if (lx !== null) travelled += Math.hypot(e.clientX - lx, e.clientY - ly);
    lx = e.clientX; ly = e.clientY;
    if (travelled < 28) return;
    travelled = 0;
    var n = nearest(e.clientX, e.clientY, 160);
    if (n) fire(n, 0, performance.now());
  }, { passive: true });

  // On touch screens, a tap fires the closest neuron.
  window.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" || reduceMotion.matches) return;
    var n = nearest(e.clientX, e.clientY, 220);
    if (n) fire(n, 0, performance.now());
  }, { passive: true });

  function recolor() { readColors(); draw(); }
  new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolor);
  window.addEventListener("resize", resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);

  readColors();
  resize();
})();
