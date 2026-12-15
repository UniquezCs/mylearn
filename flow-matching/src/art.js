// All diagrams are deterministic functions of local clip time. The same drawing code
// drives Remotion and the offline audio-synchronised canvas.
const clamp = (x) => Math.max(0, Math.min(1, x)),
  lerp = (a, b, t) => a + (b - a) * t;
function ease(x) {
  const a = clamp(x);
  return a * a * (3 - 2 * a);
}
const rnd = (i) => {
  let a = Math.sin(i * 54.143 + 5.79) * 33921;
  return a - Math.floor(a);
};
const tau = 2 * Math.PI,
  sin = Math.sin,
  cos = Math.cos;
const aqua = "#63f1d1",
  amber = "#ffb26f",
  dim = "#a4bbd5",
  white = "#f6f9ff",
  line = "#344861",
  blue = "#91aeff",
  bg = "#091526";
const format = (x, d = 2) => Number(x.toFixed(d)).toString().replace("-", "−");
const chapters = [
  "从噪声到声音",
  "构造训练样本",
  "标出速度",
  "训练模型",
  "生成语音块",
  "拆开一步",
  "条件平均",
  "生成多样性",
  "回到声音",
];
const titles = [
  "Flow Matching",
  "给声音和噪声各取一个数",
  "这条线的速度是多少？",
  "让模型学会看位置、报速度",
  "生成时，沿时间反方向走",
  "速度是 2，为什么只走了半格？",
  "在不同位置，分别求平均",
  "同一句话，可以有不同读法",
  "把语音块接回一句话",
];
// An exact conditional-mean velocity for a 2D Gaussian noise prior and a
// two-component data mixture. The arrows below point towards decreasing t.
function drift(x, y, t) {
  const q = 1 - t,
    w = t * t + q * q * 0.0484,
    k = (t - q * 0.0484) / w,
    m = 2 * Math.tanh((2 * q * x) / w);
  return [m - k * (x - q * m), -k * y];
}
const paths = Array.from({ length: 360 }, (_, i) => {
  const r = Math.sqrt(-2 * Math.log(0.012 + 0.988 * rnd(2 * i))),
    a = tau * rnd(2 * i + 1);
  let x = r * cos(a),
    y = r * sin(a);
  const arr = [[x, y]];
  for (let k = 0; k < 160; k++) {
    let [dx, dy] = drift(x, y, 1 - k / 160);
    x += dx / 160;
    y += dy / 160;
    arr.push([x, y]);
  }
  return arr;
});
export function paint(g, j, s, lengths, voice, step = null) {
  const half = lengths[2 * j],
    dur = half + lengths[2 * j + 1],
    u = s / half,
    w = (s - half) / (dur - half),
    p = clamp(s / dur);
  const stage = (a, b) => ease((s - a) / (b - a)),
    h = (a, b) => ease((u - a) / (b - a)),
    b = (a, c) => ease((w - a) / (c - a));
  const mid = 800;
  g.save();
  g.scale(g.canvas.width / 1600, g.canvas.height / 900);
  function alpha(op, fn) {
    g.save();
    g.globalAlpha *= clamp(op);
    fn();
    g.restore();
  }
  function text(
    value,
    x,
    y,
    size,
    color = white,
    weight = 550,
    align = "center",
    mw = 1470,
  ) {
    g.font =
      weight +
      " " +
      size +
      'px "Helvetica Neue","PingFang SC","Microsoft YaHei",sans-serif';
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillStyle = color;
    g.fillText(value, x, y, mw);
  }
  function dot(x, y, r, c, blur = 0) {
    g.save();
    g.fillStyle = c;
    g.shadowBlur = blur;
    g.shadowColor = c;
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fill();
    g.restore();
  }
  function stroke(points, c, l = 2, dashes = []) {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = c;
    g.lineWidth = l;
    g.lineJoin = "round";
    g.lineCap = "round";
    g.setLineDash(dashes);
    g.stroke();
    g.setLineDash([]);
  }
  function seg(x, y, x2, y2, c, l, d) {
    stroke(
      [
        [x, y],
        [x2, y2],
      ],
      c,
      l,
      d,
    );
  }
  function arrow(x, y, xx, yy, c, l = 4, tip = 15) {
    if (Math.hypot(xx - x, yy - y) < 4) return;
    const a = Math.atan2(yy - y, xx - x);
    seg(x, y, xx, yy, c, l);
    for (const n of [-1, 1])
      seg(
        xx,
        yy,
        xx - tip * cos(a + 0.55 * n),
        yy - tip * sin(a + 0.55 * n),
        c,
        l,
      );
  }
  function bead(x, y, c, r = 12) {
    dot(x, y, r + 9, c + "26");
    dot(x, y, r, c, 16);
    dot(x, y, r * 0.36, white);
  }
  function wave(x, y, width, amp, t, c, n = 93, noise = false) {
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1),
        a = [0.18, 0.49, 0.79].reduce(
          (v, m) => v + Math.exp(-(((k - m) * 10) ** 2)),
          0,
        );
      const ht =
        amp *
        (noise
          ? 0.12 + 0.85 * rnd(i * 9)
          : 0.03 + a * (0.45 + 0.43 * rnd(i * 2))) *
        (0.89 + 0.11 * sin(i + t * 4));
      seg(x + k * width, y - ht, x + k * width, y + ht, c, (width / n) * 0.54);
    }
  }
  function axis(y, lo = -2, hi = 2, from = 190, to = 1410) {
    const X = (v) => lerp(from, to, (v - lo) / (hi - lo));
    seg(from - 26, y, to + 26, y, line, 4);
    for (let k = lo; k <= hi + 0.01; k += 0.25) {
      let a = Number.isInteger(k);
      seg(
        X(k),
        y - (a ? 13 : 6),
        X(k),
        y + (a ? 13 : 6),
        a ? dim : line,
        a ? 3 : 2,
      );
      if (a) text(format(k), X(k), y + 52, 31, dim);
    }
    return X;
  }
  function info(txt, col = white) {
    text(txt, 800, 661, 43, col, 600);
  }
  function noise(x, y, r, t) {
    for (let i = 0; i < 240; i++) {
      let a = rnd(i) * tau + t * 0.18 * (i % 2 ? 1 : -1),
        rr =
          (0.1 + 0.92 * rnd(i + 22) ** 0.57) * r * (0.91 + 0.08 * sin(i + t));
      dot(
        x + rr * cos(a),
        y + rr * sin(a),
        1.6 + 3 * rnd(i + 50),
        i % 3 ? amber : "#ffddb0",
      );
    }
  }
  g.fillStyle = bg;
  g.fillRect(0, 0, 1600, 900);
  const glow = g.createRadialGradient(780, 394, 30, 790, 425, 875);
  glow.addColorStop(0, "#142d44");
  glow.addColorStop(1, "#081220");
  g.fillStyle = glow;
  g.fillRect(0, 0, 1600, 900);
  alpha(0.24, () => {
    for (let i = 64; i < 1560; i += 38)
      for (let n = 120; n < 705; n += 38) dot(i, n, 1.2, "#7195ad");
  });
  for (let i = 0; i < 5; i++) {
    let z = 4 + 11 * Math.abs(sin(i * 0.8 + s * 2));
    seg(80 + i * 8, 56 - z, 80 + i * 8, 56 + z, aqua, 4);
  }
  text(
    "VOXCPM2    /    " + (j ? "FLOW MATCHING" : "声音生成原理"),
    137,
    57,
    23,
    dim,
    650,
    "left",
  );
  text(
    "0" + (j + 1) + "    /    09      " + chapters[j],
    1520,
    57,
    24,
    dim,
    550,
    "right",
  );
  if (j)
    text(
      step === null ? titles[j] : "拖动步长，看看两点各走多远",
      mid,
      152 + 12 * (1 - stage(0, 0.5)),
      61,
      white,
      700,
    );
  if (j === 0) {
    text("Flow Matching", 800, 185, 106, white, 750);
    text("一团噪声，怎样变成一句「明天见」？", 800, 282, 46, aqua, 600);
    noise(287, 480, 125, s);
    for (let i = 0; i < 19; i++) {
      const offset = (i - 9) * 10,
        col = i % 3 === 0 ? blue : aqua;
      function curve(t) {
        return [
          432 + 702 * t,
          480 +
            offset * (0.88 + 0.15 * cos(t * tau)) +
            61 * sin(t * tau + i * 0.09 + s * 0.24) * sin(t * Math.PI),
        ];
      }
      alpha(0.22, () =>
        stroke(
          Array.from({ length: 80 }, (_, n) => curve(n / 79)),
          col,
          1.7,
        ),
      );
      for (let k = 0; k < 3; k++) {
        const a = (s * 0.185 + rnd(i + 17) + k / 3) % 1,
          [x, y] = curve(a);
        alpha(Math.min(1, a * 7, (1 - a) * 7), () => dot(x, y, 3.5, col, 5));
      }
    }
    wave(1165, 480, 300, 108, s, aqua, 54);
    text("随机噪声", 287, 657, 34, amber);
    text("跟着方向走", 788, 657, 34, dim);
    text("语音特征", 1315, 657, 34, aqua);
  }
  if (j === 1) {
    const X = axis(530, 1, 3, 300, 1300);
    wave(1110, 316, 380, 86, s, aqua, 71);
    text("语音特征", 1300, 210, 31, aqua);
    alpha(h(0.23, 0.55), () => {
      seg(1300, 420, 1300, 504, aqua, 3, [5, 9]);
      bead(X(3), 530, aqua, 15);
    });
    alpha(b(0.01, 0.24), () => {
      noise(300, 314, 90, s);
      text("随机噪声", 300, 210, 31, amber);
      seg(300, 420, 300, 504, amber, 3, [5, 9]);
      bead(X(1), 530, amber, 15);
    });
    let a = b(0.31, 0.67);
    alpha(a, () => {
      seg(1290, 530, X(3 - 1.95 * a), 530, white, 5);
      bead(1300 - 500 * b(0.5, 0.89), 530, white);
      text("取中间的点", 800, 381, 42, white, 600);
      seg(800, 429, 800, 501, dim, 2, [5, 8]);
    });
    info(
      w < 0 ? "只看语音特征中的一个数" : "两端已知，中间的点就能算出来",
      dim,
    );
  }
  if (j === 2 || j === 4) {
    const inference = j === 4;
    const k = inference ? clamp((s - 1.5) / (dur - 3.7)) * 6 : 0;
    const progress = inference
      ? (Math.floor(k) + ease((k % 1) * 1.4)) / 6
      : 0.5 * h(0.16, 0.72) + 0.5 * b(0.04, 0.41);
    const t = Number((inference ? 1 - progress : progress).toFixed(2)),
      x = 3 - 2 * t,
      px = 1320 - 1040 * t;
    text(
      inference ? "从随机噪声出发" : "训练样本     y(t) = (1 − t) × 3 + t × 1",
      800,
      257,
      40,
      dim,
    );
    text("噪声端", 280, 365, 37, amber, 600);
    text("语音端", 1320, 365, 37, aqua, 600);
    seg(280, 460, 1320, 460, line, 5);
    for (let i = 0; i <= (inference ? 6 : 4); i++) {
      let fx = 280 + (1040 * i) / (inference ? 6 : 4);
      seg(fx, 447, fx, 473, dim, 3);
    }
    dot(280, 460, 13, amber);
    dot(1320, 460, 13, aqua);
    arrow(
      inference ? 280 : 1320,
      460,
      px,
      460,
      inference ? aqua : amber,
      6,
      22,
    );
    bead(px, 460, white, 14);
    text("t = 1", 280, 520, 32, dim);
    text("t = 0", 1320, 520, 32, dim);
    text("t = " + t.toFixed(2), 800, 355, 40, white);
    text("当前值   " + x.toFixed(2), 800, 545, 45, white, 650);
    if (inference)
      info("起点是噪声     →     预测速度     →     更新位置", aqua);
    else
      info(
        w < 0 ? "时间走到一半，数值也走到中点" : "速度标签   v = 1 − 3 = −2",
        w < 0 ? white : amber,
      );
  }
  if (j === 3) {
    const labels = ["当前特征  y", "采样时间  t", "文本与音色等条件"];
    labels.forEach((a, i) => {
      const yy = 295 + i * 106;
      text(a, 386, yy, 35, [aqua, amber, blue][i], 550, "right");
      seg(420, yy, 661, 400, line, 3);
      let f = (s * 0.55 + 0.28 * i) % 1;
      dot(lerp(420, 661, f), lerp(yy, 400, f), 7, [aqua, amber, blue][i], 10);
    });
    for (let l = 0; l < 3; l++)
      for (let a = 0; a < 5; a++)
        for (let d = 0; d < 5; d++) {
          alpha(0.25 + 0.14 * cos(s * 3 + l + a + d), () =>
            seg(
              675 + 85 * l,
              288 + 56 * a,
              760 + 85 * l,
              288 + 56 * d,
              blue,
              2,
            ),
          );
        }
    for (let l = 0; l < 4; l++)
      for (let i = 0; i < 5; i++)
        dot(
          675 + l * 85,
          288 + 56 * i,
          9,
          lerp(0, 1, (s * 0.54) % 1) * 4 > l ? aqua : blue,
          9,
        );
    text("LocDiT", 800, 570, 38, white, 700);
    arrow(960, 400, 1120, 400, dim, 4);
    text("预测速度", 1310, 318, 35, dim);
    const v = Number(lerp(0.5, -2, b(0.07, 0.6)).toFixed(2));
    text(format(v), 1310, 411, 80, aqua, 700);
    alpha(b(0, 0.15), () => text("目标速度   −2", 1310, 520, 33, amber));
    if (w < 0) info("看条件，猜速度");
    else if (w < 0.62) info("平方误差   " + format((v + 2) ** 2, 4), amber);
    else {
      for (let i = 0; i < 24; i++) {
        let xx = i * 57 + 135;
        const dy = 18 * sin(i * 0.55 + s);
        arrow(xx, 657, xx + 32, 657 + dy, aqua, 3, 9);
      }
    }
  }
  if (j === 5) {
    const X = axis(478, -2, 0, 260, 1340),
      q = b(0.13, 0.57),
      v = -1 - 0.5 * q;
    text("采样时间   0.50 → 0.25", 438, 261, 36, dim);
    text("步长   0.25", 1140, 261, 36, amber);
    text("预测速度   +2", 1100, 365, 39, blue, 600);
    alpha(0.48, () => dot(X(-1), 478, 17, aqua));
    arrow(X(-1), 477, X(v), 477, aqua, 7, 20);
    bead(X(v), 477, aqua, 15);
    text(format(v), X(v), 392, 48, aqua, 700);
    info(
      w < 0
        ? "新位置  =  原位置  −  步长  ×  速度"
        : "−1  −  0.25  ×  2   =   −1.5",
      w < 0 ? dim : white,
    );
  }
  if (j === 6) {
    const X = axis(470),
      q = step === null ? Math.round(25 * b(0.38, 0.75)) / 25 : step * 4,
      z = 1 + 0.5 * q;
    text("同一时刻  ·  同一段文本  ·  相同音色条件", 800, 235, 32, dim);
    [-1, 1].forEach((d) => {
      const col = d < 0 ? aqua : amber,
        l = d < 0 ? 1 : b(0.02, 0.19);
      alpha(l, () => {
        text(
          d < 0 ? "(+1 + 3) ÷ 2 = +2" : "(−1 − 3) ÷ 2 = −2",
          X(d),
          307,
          40,
          col,
          630,
        );
      });
      alpha(0.5, () => dot(X(d), 470, 13, col));
      arrow(X(d), 470, X(d * z), 470, col, 6, 20);
      bead(X(d * z), 470, col, 14);
      text(format(d * z), X(d * z), 393, 41, col, 700);
    });
    const a = X(-z),
      e = X(z);
    seg(a, 548, a, 610, dim, 2, [4, 6]);
    seg(e, 548, e, 610, dim, 2, [4, 6]);
    arrow(655, 602, a, 602, dim, 3);
    arrow(945, 602, e, 602, dim, 3);
    text("间距  " + format(2 * z), 800, 601, 40, white, 650);
    text("t = " + (0.5 - 0.25 * q).toFixed(2), 800, 681, 32, dim);
  }
  if (j === 7) {
    const q = stage(0.5, dur - 2.3),
      t = 1 - q;
    const screen = (x, y) => [800 + x * 202, 439 + y * 77];
    text("反向采样方向    /    二维示意", 100, 226, 26, dim, 500, "left");
    text("t = " + t.toFixed(2), 1480, 226, 28, dim, 550, "right");
    g.save();
    g.beginPath();
    g.rect(60, 252, 1480, 382);
    g.clip();
    for (let c = -12; c <= 12; c++)
      for (let r = -3; r <= 3; r++) {
        const x = c * 0.28,
          y = r * 0.69,
          [dx, dy] = drift(x, y, t),
          [xx, yy] = screen(x, y);
        let mag = Math.hypot(dx, dy * 0.38),
          sc = 36 / (1 + mag);
        alpha(0.46, () =>
          arrow(xx, yy, xx + dx * sc, yy + dy * sc * 0.38, "#87aaca", 2.1, 7),
        );
      }
    for (let i = 0; i < paths.length; i++) {
      const path = paths[i],
        a = Math.min(159, Math.floor(160 * q)),
        r = 160 * q - a;
      const pos = screen(...path[a].map((u, k) => lerp(u, path[a + 1][k], r)));
      const c = pos[0] < 800 ? aqua : amber;
      if (i % 5 === 0)
        alpha(0.28, () =>
          stroke(
            path
              .slice(Math.max(0, a - 20), a + 1)
              .map((pt) => screen(...pt))
              .concat([pos]),
            c,
            2.5,
          ),
        );
      alpha(i % 9 === 0 ? 1 : 0.76, () =>
        dot(...pos, i % 9 === 0 ? 6 : 3.1, c),
      );
    }
    g.restore();
    if (p < 0.56) info("每个点代表一次生成", dim);
    else {
      text("读法 A   ·   明天见", 397, 670, 38, aqua, 600);
      text("读法 B   ·   明天见", 1203, 670, 38, amber, 600);
    }
  }
  if (j === 8) {
    const q = h(0.03, 0.94);
    const left = 196,
      right = 1404,
      n = 162;
    for (let i = 0; i < n; i++) {
      let k = i / (n - 1),
        f = ease((q * 1.2 - k) / 0.2),
        x = lerp(left, right, k),
        a = [0.15, 0.5, 0.83].reduce(
          (v, m) => v + Math.exp(-(((k - m) * 10) ** 2)),
          0,
        );
      let height = lerp(
        14 + 85 * rnd(i + 220) * (0.7 + 0.27 * cos(i + s * 5)),
        4 + a * (50 + 90 * rnd(i)),
        f,
      );
      seg(x, 405 - height, x, 405 + height, f > 0.5 ? aqua : amber, 4.2);
    }
    if (q < 1) {
      seg(lerp(left, right, q), 267, lerp(left, right, q), 551, white, 2);
    }
    for (let i = 0; i < 3; i++) {
      let xx = left + ((right - left) * (i + 0.5)) / 3;
      text("明天见"[i], xx, 240, 44, q > (i + 0.3) / 3 ? aqua : dim);
    }
    if (w < 0) info("语音特征   →   音频解码器   →   声音", white);
    else {
      text("训练    两端已知，学速度", 805, 593, 38, amber, 650);
      text("生成    从噪声出发，按速度一步步更新", 805, 670, 39, aqua, 650);
    }
  }
  // Caption blocks fit in at most two lines, split at Chinese punctuation.
  seg(82, 734, 1518, 734, line, 2);
  const sentence =
    step === null
      ? voice[j][w >= 0 ? 1 : 0]
      : "从 t = 0.5 出发，步长 " +
        step.toFixed(2) +
        " × 速度大小 2，每个点移动 " +
        (2 * step).toFixed(2) +
        "。";
  let lines = [sentence];
  if (sentence.length > 28) {
    let split = 0;
    for (let k = 1; k < sentence.length; k++)
      if (
        "，。？".includes(sentence[k - 1]) &&
        Math.abs(k - sentence.length / 2) <
          Math.abs(split - sentence.length / 2)
      )
        split = k;
    if (split > 0) lines = [sentence.slice(0, split), sentence.slice(split)];
  }
  lines.forEach((l, i) =>
    text(
      l,
      mid,
      808 + (i - (lines.length - 1) * 0.5) * 51,
      38,
      white,
      500,
      "center",
      1420,
    ),
  );
  for (let n = 0; n < 9; n++) {
    const x = 80 + n * 161;
    seg(x, 884, x + 148, 884, line, 4);
    if (j >= n) seg(x, 884, x + 148 * (n === j ? p : 1), 884, aqua, 4);
  }
  if (j > 0)
    alpha(0.28 * (1 - stage(0, 0.31)), () => {
      g.fillStyle = bg;
      g.fillRect(0, 0, 1600, 900);
    });
  g.restore();
}
