const canvas = document.querySelector("#signal-canvas");
const ctx = canvas.getContext("2d");

let width = 0;
let height = 0;
let dpr = 1;
let points = [];
let pointer = { x: 0, y: 0, active: false };

function resizeCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  createPoints();
}

function createPoints() {
  const count = width < 760 ? 42 : 72;
  points = Array.from({ length: count }, (_, index) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.22,
    vy: (Math.random() - 0.5) * 0.22,
    phase: Math.random() * Math.PI * 2,
    role: index % 6 === 0 ? "signal" : index % 9 === 0 ? "risk" : "flow",
  }));
}

function draw(timestamp) {
  ctx.clearRect(0, 0, width, height);

  const centerX = width / 2;
  const centerY = Math.min(height * 0.42, 420);

  points.forEach((point) => {
    point.x += point.vx + Math.cos(timestamp * 0.00035 + point.phase) * 0.035;
    point.y += point.vy + Math.sin(timestamp * 0.00028 + point.phase) * 0.035;

    if (point.x < -40) point.x = width + 40;
    if (point.x > width + 40) point.x = -40;
    if (point.y < -40) point.y = height + 40;
    if (point.y > height + 40) point.y = -40;
  });

  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    for (let j = i + 1; j < points.length; j += 1) {
      const b = points[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const distance = Math.hypot(dx, dy);

      if (distance < 148) {
        const alpha = (1 - distance / 148) * 0.18;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    const pull = Math.hypot(a.x - centerX, a.y - centerY);
    if (pull < 360) {
      const alpha = (1 - pull / 360) * 0.34;
      const gradient = ctx.createLinearGradient(a.x, a.y, centerX, centerY);
      gradient.addColorStop(0, signalColor(a.role, alpha * 0.15));
      gradient.addColorStop(1, signalColor(a.role, alpha));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(centerX, centerY);
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    const radius = a.role === "signal" ? 2.1 : 1.4;
    ctx.beginPath();
    ctx.arc(a.x, a.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = signalColor(a.role, a.role === "flow" ? 0.34 : 0.62);
    ctx.fill();
  }

  drawPricePath(timestamp);
  drawPointerField();
  requestAnimationFrame(draw);
}

function signalColor(role, alpha) {
  if (role === "signal") return `rgba(255, 157, 45, ${alpha})`;
  if (role === "risk") return `rgba(255, 85, 112, ${alpha})`;
  return `rgba(39, 228, 255, ${alpha})`;
}

function drawPricePath(timestamp) {
  const baseline = height * 0.68;
  const left = width * 0.06;
  const right = width * 0.94;
  const steps = 80;

  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const progress = i / steps;
    const x = left + (right - left) * progress;
    const wave =
      Math.sin(progress * Math.PI * 5 + timestamp * 0.00055) * 26 +
      Math.sin(progress * Math.PI * 13 + timestamp * 0.00028) * 10;
    const trend = (0.5 - progress) * 54;
    const y = baseline + wave + trend;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }

  const pathGradient = ctx.createLinearGradient(left, baseline, right, baseline);
  pathGradient.addColorStop(0, "rgba(255, 157, 45, 0)");
  pathGradient.addColorStop(0.22, "rgba(255, 157, 45, 0.42)");
  pathGradient.addColorStop(0.62, "rgba(53, 240, 181, 0.42)");
  pathGradient.addColorStop(1, "rgba(39, 228, 255, 0)");
  ctx.strokeStyle = pathGradient;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawPointerField() {
  if (!pointer.active) return;

  const radius = 110;
  const gradient = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, radius);
  gradient.addColorStop(0, "rgba(255, 157, 45, 0.18)");
  gradient.addColorStop(0.55, "rgba(39, 228, 255, 0.08)");
  gradient.addColorStop(1, "rgba(39, 228, 255, 0)");
  ctx.beginPath();
  ctx.arc(pointer.x, pointer.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("pointermove", (event) => {
  pointer = { x: event.clientX, y: event.clientY, active: true };
});
window.addEventListener("pointerleave", () => {
  pointer.active = false;
});

resizeCanvas();
requestAnimationFrame(draw);

/* ================================================================
   DISCOVER PAGE — data-driven feed
   - Data pool: synthesized cards illustrating cross-outlet news aggregation
     + KOL tracking + AI signal engine
   - Category filter + time-window filter (1H / 4H / 12H / 24H)
   - Auto-refresh every 5 minutes + manual refresh button
   - Top Opportunities band shows top 3 tradeable cards
   - Each source pill links to the original outlet / X account
   - Tradeable cards get a "Trade {TICKER}" button → exchange URL
   ================================================================ */

const feedContainer = document.querySelector("#news-feed-container");
const topOppsGrid = document.querySelector("#top-opps-grid");
const lastUpdateLabel = document.querySelector("#last-update-label");
const refreshBtn = document.querySelector("#refresh-btn");
const filterButtons = document.querySelectorAll(".redesign-filter button[data-filter]");
const windowButtons = document.querySelectorAll(".time-window button[data-window]");

// only run if the discover page is loaded
if (feedContainer && topOppsGrid) {
  const WINDOW_MINUTES = { "1h": 60, "4h": 240, "12h": 720, "24h": 1440 };

  // category → CSS class on card
  const CATEGORY_CLASS = {
    "科技": "tech-card",
    "股票市场": "stock-card",
    "Crypto": "crypto-card",
    "监管": "reg-card",
    "宏观": "macro-card",
  };

  // signal → badge label + class
  const SIGNAL_BADGE = {
    long: { label: "做多", cls: "sig-long" },
    short: { label: "做空", cls: "sig-short" },
    neutral: { label: "中性", cls: "sig-neutral" },
  };

  // Master data pool — 每条都对应一条聚合后的市场叙事。
  // sources[].url 指向原始推文 / 媒体栏目；tradeUrl 是交易/行情按钮的跳转地址。
  const POOL = [
    {
      id: "hype-breakout",
      category: "Crypto",
      headline: "Hyperliquid HYPE 链上深度持续放大，KOL 关注度领跑全市场。",
      summary:
        "推特端抓到 @HyperliquidX 与多位 perp 交易员同时讨论 HYPE 流动性扩张和 vault 收益。跨媒体确认现货 + perp 双增长，AI 影响分进入 90+ 区间。",
      sources: [
        { name: "@HyperliquidX", url: "https://x.com/HyperliquidX", type: "twitter" },
        { name: "CoinDesk · Hyperliquid", url: "https://www.coindesk.com/tag/hyperliquid", type: "news" },
        { name: "The Block", url: "https://www.theblock.co/category/markets", type: "news" },
      ],
      minutesAgo: 4,
      impact: 92,
      signal: "long",
      hot: true,
      ticker: "HYPE",
      tradeUrl: "https://app.hyperliquid.xyz/trade/HYPE",
      tradeLabel: "交易 HYPE",
      tags: ["KOL 热度 ↑", "Perp 深度 ↑", "Vault TVL ↑"],
    },
    {
      id: "nvda-ai-infra",
      category: "科技",
      altCategory: "股票市场",
      headline: "NVIDIA 财报前夕，AI 基建叙事从算力扩散到电力与高压链。",
      summary:
        "跨 14 家媒体聚合显示，市场关注从 GPU 单品转向数据中心电力、变压器、HVDC 与液冷。推特端@rbendaud、@TheTranscript_ 等账号热度同步上升。",
      sources: [
        { name: "Bloomberg · Tech", url: "https://www.bloomberg.com/technology", type: "news" },
        { name: "Reuters · Markets", url: "https://www.reuters.com/markets/", type: "news" },
        { name: "@nvidia", url: "https://x.com/nvidia", type: "twitter" },
      ],
      minutesAgo: 11,
      impact: 88,
      signal: "long",
      hot: true,
      ticker: "NVDA",
      tradeUrl: "https://www.tradingview.com/symbols/NASDAQ-NVDA/",
      tradeLabel: "查看 NVDA 行情",
      tags: ["AI 资本开支", "电力基建", "财报窗"],
    },
    {
      id: "sol-etf",
      category: "Crypto",
      headline: "Solana ETF 审批节奏加快，SOL 流入预期被重新定价。",
      summary:
        "新闻监控显示多家美国资管机构与 SEC 之间的沟通节奏加快，Solana 主题 ETF 进入下一轮审议窗口。推特端@SolanaFndn 与 @blockworksres 讨论度同步升高。",
      sources: [
        { name: "@SolanaFndn", url: "https://x.com/SolanaFndn", type: "twitter" },
        { name: "CoinDesk", url: "https://www.coindesk.com/policy", type: "news" },
        { name: "Blockworks", url: "https://blockworks.co/category/markets", type: "news" },
      ],
      minutesAgo: 17,
      impact: 84,
      signal: "long",
      hot: true,
      ticker: "SOL",
      tradeUrl: "https://app.hyperliquid.xyz/trade/SOL",
      tradeLabel: "交易 SOL",
      tags: ["ETF 资金流", "政策清晰", "流入结构"],
    },
    {
      id: "btc-funding-reset",
      category: "Crypto",
      headline: "BTC 永续 funding 回到中性，杠杆释压但现货需求未失踪。",
      summary:
        "信号引擎读到 funding 由正转中性，杠杆压力下降。新闻确认 ETF 净流仍偏多。短线方向未定，但确认型突破的风险收益比改善。",
      sources: [
        { name: "CoinDesk", url: "https://www.coindesk.com/markets", type: "news" },
        { name: "Cointelegraph", url: "https://cointelegraph.com/tags/bitcoin", type: "news" },
        { name: "@CryptoQuant_QL", url: "https://x.com/cryptoquant_com", type: "twitter" },
      ],
      minutesAgo: 22,
      impact: 76,
      signal: "neutral",
      ticker: "BTC",
      tradeUrl: "https://app.hyperliquid.xyz/trade/BTC",
      tradeLabel: "交易 BTC",
      tags: ["Funding 重置", "ETF 净流"],
    },
    {
      id: "power-grid",
      category: "股票市场",
      headline: "美股 AI 电力链：变压器与电网设备供应商订单可见度延伸到 2027。",
      summary:
        "Financial Times、WSJ 与 Reuters 三家集中报道电网设备公司的长期订单和电力资本开支加速。这是 AI 基建二阶机会最直接的盈利落点。",
      sources: [
        { name: "Financial Times", url: "https://www.ft.com/markets", type: "news" },
        { name: "WSJ Markets", url: "https://www.wsj.com/news/markets", type: "news" },
        { name: "Reuters · Energy", url: "https://www.reuters.com/business/energy/", type: "news" },
      ],
      minutesAgo: 28,
      impact: 80,
      signal: "long",
      ticker: "GEV",
      tradeUrl: "https://www.tradingview.com/symbols/NYSE-GEV/",
      tradeLabel: "查看 GEV 行情",
      tags: ["AI 资本开支", "电网设备", "订单可见度"],
    },
    {
      id: "eth-defi-rotation",
      category: "Crypto",
      headline: "DeFi 收益重新定价，stETH 与再质押赛道吸引中期资金。",
      summary:
        "推特端@DefiLlama、@aave、@LidoFinance 的讨论度同步抬升。新闻来自 The Block 与 Cointelegraph 的多篇分析显示 DeFi TVL 重新爬坡。",
      sources: [
        { name: "@DefiLlama", url: "https://x.com/DefiLlama", type: "twitter" },
        { name: "The Block · DeFi", url: "https://www.theblock.co/category/defi", type: "news" },
        { name: "Cointelegraph", url: "https://cointelegraph.com/tags/defi", type: "news" },
      ],
      minutesAgo: 34,
      impact: 73,
      signal: "long",
      ticker: "ETH",
      tradeUrl: "https://app.hyperliquid.xyz/trade/ETH",
      tradeLabel: "交易 ETH",
      tags: ["DeFi TVL ↑", "再质押资金流"],
    },
    {
      id: "stablecoin-policy",
      category: "监管",
      headline: "稳定币立法草案进入新阶段，发行商合规成本曲线开始重定价。",
      summary:
        "在Reuters、Bloomberg、Cointelegraph 三家媒体上抓到相近时间窗的报道。监管不直接定方向，但会改变交易场所与合规币种的市场预期。",
      sources: [
        { name: "Reuters · Policy", url: "https://www.reuters.com/world/us/", type: "news" },
        { name: "Bloomberg · Policy", url: "https://www.bloomberg.com/politics", type: "news" },
        { name: "Cointelegraph", url: "https://cointelegraph.com/tags/regulation", type: "news" },
      ],
      minutesAgo: 41,
      impact: 71,
      signal: "neutral",
      tags: ["稳定币", "美国政策", "合规成本"],
    },
    {
      id: "fed-rate",
      category: "宏观",
      headline: "美元流动性预期再次摇摆，下一次 FOMC 会议成为风险资产关键拐点。",
      summary:
        "Bloomberg、Nikkei、FT 多源新闻显示市场对降息节奏分歧加大。短线风险资产更适合等待确认型信号，而不是抢跑 headline。",
      sources: [
        { name: "Bloomberg · Macro", url: "https://www.bloomberg.com/economics", type: "news" },
        { name: "Nikkei Asia", url: "https://asia.nikkei.com/", type: "news" },
        { name: "FT · Markets", url: "https://www.ft.com/markets", type: "news" },
      ],
      minutesAgo: 48,
      impact: 70,
      signal: "neutral",
      tags: ["美元流动性", "FOMC 窗口", "等确认"],
    },
    {
      id: "openai-compute",
      category: "科技",
      headline: "OpenAI 算力采购曝出新框架协议，链条上的电、芯片、云三方再受关注。",
      summary:
        "跨多家科技媒体抓到一致报道。推特端@sama 与多位 AI 行业账号讨论显著升高，AI 基础设施一线公司可能短线受益。",
      sources: [
        { name: "Bloomberg · Tech", url: "https://www.bloomberg.com/technology", type: "news" },
        { name: "@sama", url: "https://x.com/sama", type: "twitter" },
        { name: "The Information", url: "https://www.theinformation.com/", type: "news" },
      ],
      minutesAgo: 55,
      impact: 79,
      signal: "long",
      tags: ["AI 基建", "算力供给"],
    },
    {
      id: "us-tech-earnings",
      category: "股票市场",
      headline: "本周美股科技股财报密集，市场关注资本开支指引与 AI 用量定价。",
      summary:
        "WSJ、Reuters、Bloomberg 三家集中报道。期权隐含波动率提示市场已经为大幅波动做准备，财报后方向比财报本身更重要。",
      sources: [
        { name: "WSJ", url: "https://www.wsj.com/news/business", type: "news" },
        { name: "Reuters · Earnings", url: "https://www.reuters.com/markets/us/", type: "news" },
        { name: "Bloomberg", url: "https://www.bloomberg.com/markets", type: "news" },
      ],
      minutesAgo: 63,
      impact: 72,
      signal: "long",
      tags: ["财报周", "AI 资本开支"],
    },
    {
      id: "memecoin-rotation",
      category: "Crypto",
      headline: "Solana 链上 memecoin 资金加速轮动，链上手续费短线冲高。",
      summary:
        "推特端抓到链上分析账号集中讨论新一轮 SOL 链 meme 资金流入。短线交易型机会，需要注意流动性快进快出风险。",
      sources: [
        { name: "@SolanaFloor", url: "https://x.com/SolanaFloor", type: "twitter" },
        { name: "The Block", url: "https://www.theblock.co/category/markets", type: "news" },
      ],
      minutesAgo: 72,
      impact: 65,
      signal: "long",
      ticker: "SOL",
      tradeUrl: "https://app.hyperliquid.xyz/trade/SOL",
      tradeLabel: "交易 SOL",
      tags: ["Memecoin 轮动", "链上手续费 ↑"],
    },
    {
      id: "asia-liquidity",
      category: "宏观",
      headline: "亚洲时段流动性收缩，A 股与日股节后表现分化。",
      summary:
        "Nikkei、SCMP、Reuters 集中报道。亚洲时段对加密的边际定价影响仍在，尤其是稳定币与大币种 perp 流。",
      sources: [
        { name: "Nikkei Asia", url: "https://asia.nikkei.com/Markets", type: "news" },
        { name: "SCMP · Business", url: "https://www.scmp.com/business", type: "news" },
        { name: "Reuters · Asia", url: "https://www.reuters.com/world/asia-pacific/", type: "news" },
      ],
      minutesAgo: 82,
      impact: 64,
      signal: "neutral",
      tags: ["亚洲流动性", "A 股 / 日股"],
    },
    {
      id: "exchange-flow",
      category: "Crypto",
      headline: "交易所储备 BTC 余额回升，短线供给压力关注度提升。",
      summary:
        "信号引擎读到链上 BTC 流向 CEX 节奏加快，但 ETF 净流仍偏多。短线区间震荡概率提升，趋势型仓位风险收益比变差。",
      sources: [
        { name: "@glassnode", url: "https://x.com/glassnode", type: "twitter" },
        { name: "CryptoQuant", url: "https://cryptoquant.com/", type: "news" },
      ],
      minutesAgo: 95,
      impact: 67,
      signal: "short",
      ticker: "BTC",
      tradeUrl: "https://app.hyperliquid.xyz/trade/BTC",
      tradeLabel: "交易 BTC",
      tags: ["交易所流入", "区间震荡偏空"],
    },
    {
      id: "regulation-asia",
      category: "监管",
      headline: "香港 / 新加坡数字资产牌照流程更新，区域合规拼图继续推进。",
      summary:
        "跨 SCMP、Bloomberg、Reuters 抓到牌照流程相关稿件。亚洲合规叙事不直接拉价，但会改变本地化项目与所选交易所的预期。",
      sources: [
        { name: "SCMP", url: "https://www.scmp.com/business/banking-finance", type: "news" },
        { name: "Bloomberg · Asia", url: "https://www.bloomberg.com/asia", type: "news" },
        { name: "Reuters", url: "https://www.reuters.com/world/asia-pacific/", type: "news" },
      ],
      minutesAgo: 108,
      impact: 62,
      signal: "neutral",
      tags: ["香港", "新加坡", "牌照"],
    },
    {
      id: "ai-chip-supply",
      category: "科技",
      headline: "先进封装与 HBM 供应链产能爬坡进度成为下一阶段定价核心。",
      summary:
        "Reuters、Nikkei、FT 集中报道台、韩、日 HBM 与封装产能。推特端半导体研究账号讨论度上行，链条公司受益顺序值得跟踪。",
      sources: [
        { name: "Reuters · Tech", url: "https://www.reuters.com/technology/", type: "news" },
        { name: "Nikkei Asia · Tech", url: "https://asia.nikkei.com/Business/Tech-Asia", type: "news" },
        { name: "FT", url: "https://www.ft.com/technology", type: "news" },
      ],
      minutesAgo: 125,
      impact: 74,
      signal: "long",
      tags: ["HBM", "先进封装", "供应链"],
    },

    /* ---------- 扩展条目 ---------- */

    {
      id: "btc-etf-inflow",
      category: "Crypto",
      headline: "BTC 现货 ETF 净流连续 5 日转正，机构资金回流确认。",
      summary:
        "新闻聚合抓到 Bloomberg ETF、CoinDesk、Blockworks 同步报道 BTC 现货 ETF 净流连续 5 个交易日转正。推特端ETF 分析师账号讨论度抬升，机构端节奏明显回升。",
      sources: [
        { name: "Bloomberg · ETF", url: "https://www.bloomberg.com/markets/etfs", type: "news" },
        { name: "CoinDesk · ETF", url: "https://www.coindesk.com/policy/etf", type: "news" },
        { name: "@JSeyff", url: "https://x.com/JSeyff", type: "twitter" },
      ],
      minutesAgo: 8,
      impact: 78,
      signal: "long",
      ticker: "BTC",
      tradeUrl: "https://app.hyperliquid.xyz/trade/BTC",
      tradeLabel: "交易 BTC",
      tags: ["ETF 净流", "机构资金"],
    },
    {
      id: "apple-ai-chip",
      category: "科技",
      headline: "Apple 自研 AI 推理芯片细节流出，端侧 AI 战略明显加码。",
      summary:
        "Bloomberg、The Information、Nikkei Asia 多家媒体同步抓到一致信息。端侧推理芯片如果按时落地，意味着 Apple 在 AI 软硬一体上重新拉开节奏。",
      sources: [
        { name: "Bloomberg · Tech", url: "https://www.bloomberg.com/technology", type: "news" },
        { name: "The Information", url: "https://www.theinformation.com/", type: "news" },
        { name: "@markgurman", url: "https://x.com/markgurman", type: "twitter" },
      ],
      minutesAgo: 14,
      impact: 81,
      signal: "long",
      hot: true,
      tags: ["端侧 AI", "Apple"],
    },
    {
      id: "bridge-exploit",
      category: "Crypto",
      headline: "某跨链桥遭遇攻击事件，链上资金损失仍在评估。",
      summary:
        "信号引擎从链上监控读到异常转出，推特端安全研究账号同步示警。这类事件不直接定方向，但会短线压制相关生态币。",
      sources: [
        { name: "@PeckShieldAlert", url: "https://x.com/PeckShieldAlert", type: "twitter" },
        { name: "The Block · Security", url: "https://www.theblock.co/category/markets", type: "news" },
      ],
      minutesAgo: 19,
      impact: 75,
      signal: "short",
      tags: ["安全事件", "桥风险"],
    },
    {
      id: "google-agent",
      category: "科技",
      headline: "Google AI Agent 企业版上线，B 端落地节奏明显加快。",
      summary:
        "在Bloomberg、Reuters、The Verge 同步抓到。推特端AI 行业账号讨论度抬升，AI Agent 从演示阶段进入工作流落地阶段。",
      sources: [
        { name: "Bloomberg · Tech", url: "https://www.bloomberg.com/technology", type: "news" },
        { name: "Reuters · Tech", url: "https://www.reuters.com/technology/", type: "news" },
        { name: "@sundarpichai", url: "https://x.com/sundarpichai", type: "twitter" },
      ],
      minutesAgo: 25,
      impact: 72,
      signal: "long",
      tags: ["AI Agent", "B 端落地"],
    },
    {
      id: "ai-agent-tokens",
      category: "Crypto",
      headline: "AI Agent 代币板块整体抬升，新一轮叙事资金集中流入。",
      summary:
        "多家加密媒体覆盖板块表现，推特端AI × Crypto 账号热度领先。短线交易型叙事，注意流动性差的小盘币波动幅度更大。",
      sources: [
        { name: "Cointelegraph", url: "https://cointelegraph.com/tags/ai", type: "news" },
        { name: "@VirtualsIO", url: "https://x.com/virtuals_io", type: "twitter" },
      ],
      minutesAgo: 27,
      impact: 74,
      signal: "long",
      tags: ["AI Agent", "叙事轮动"],
    },
    {
      id: "eth-pectra",
      category: "Crypto",
      headline: "以太坊 Pectra 升级测试网进度更新，主网时间表更清晰。",
      summary:
        "新闻来源覆盖 The Block、Cointelegraph、CoinDesk。推特端@VitalikButerin 与核心开发者账号讨论度上行，市场对升级落地节奏更乐观。",
      sources: [
        { name: "@VitalikButerin", url: "https://x.com/VitalikButerin", type: "twitter" },
        { name: "The Block · DeFi", url: "https://www.theblock.co/category/defi", type: "news" },
      ],
      minutesAgo: 32,
      impact: 70,
      signal: "neutral",
      tags: ["以太坊", "升级"],
    },
    {
      id: "semi-equipment",
      category: "股票市场",
      headline: "半导体设备股集体走强，订单可见度成为新定价核心。",
      summary:
        "Reuters、Nikkei、Bloomberg 集中报道台、韩、日设备公司订单情况。AI capex 外溢到设备链条的逻辑在二级市场被反复验证。",
      sources: [
        { name: "Reuters · Tech", url: "https://www.reuters.com/technology/", type: "news" },
        { name: "Nikkei Asia · Tech", url: "https://asia.nikkei.com/Business/Tech-Asia", type: "news" },
        { name: "Bloomberg", url: "https://www.bloomberg.com/markets", type: "news" },
      ],
      minutesAgo: 36,
      impact: 72,
      signal: "long",
      tags: ["半导体设备", "订单可见度"],
    },
    {
      id: "gold-haven",
      category: "宏观",
      headline: "黄金重新成为避险资产首选，央行端增持节奏稳定。",
      summary:
        "Bloomberg、FT、Nikkei 集中报道央行黄金储备数据。利率不确定 + 地缘事件双重推动下，黄金的避险属性在交易桌上再被定价。",
      sources: [
        { name: "Bloomberg · Macro", url: "https://www.bloomberg.com/economics", type: "news" },
        { name: "FT · Markets", url: "https://www.ft.com/markets", type: "news" },
        { name: "Reuters · Commodities", url: "https://www.reuters.com/markets/commodities/", type: "news" },
      ],
      minutesAgo: 38,
      impact: 70,
      signal: "long",
      ticker: "GLD",
      tradeUrl: "https://www.tradingview.com/symbols/AMEX-GLD/",
      tradeLabel: "查看 GLD 行情",
      tags: ["黄金", "避险", "央行储备"],
    },
    {
      id: "hk-tech-flow",
      category: "股票市场",
      headline: "港股科技股南向资金流入加速，估值修复行情继续展开。",
      summary:
        "SCMP、Bloomberg、Caixin Global 多家同期报道。南向资金对港科技股的偏好结构性增强，关注互联网与硬科技龙头的位置。",
      sources: [
        { name: "SCMP", url: "https://www.scmp.com/business", type: "news" },
        { name: "Bloomberg · Asia", url: "https://www.bloomberg.com/asia", type: "news" },
      ],
      minutesAgo: 47,
      impact: 68,
      signal: "long",
      tags: ["港股", "南向资金"],
    },
    {
      id: "cftc-options",
      category: "监管",
      headline: "CFTC 加密 ETF 期权审批节奏推进，衍生品工具完善预期升温。",
      summary:
        "跨 Reuters、Bloomberg、CoinDesk 抓到一致报道。期权工具完善后，机构端结构化策略与对冲方案的可行性显著提高。",
      sources: [
        { name: "Reuters · Policy", url: "https://www.reuters.com/world/us/", type: "news" },
        { name: "CoinDesk · Policy", url: "https://www.coindesk.com/policy", type: "news" },
      ],
      minutesAgo: 53,
      impact: 67,
      signal: "long",
      tags: ["ETF 期权", "美国监管"],
    },
    {
      id: "l2-tvl",
      category: "Crypto",
      headline: "Layer 2 锁仓量座次洗牌，Base 与 Arbitrum 节奏拉开。",
      summary:
        "信号引擎读到 L2 资金分布变化。推特端L2 研究账号集中讨论 Base 链 DeFi TVL 抬升，生态资金分流方向值得跟踪。",
      sources: [
        { name: "@DefiLlama", url: "https://x.com/DefiLlama", type: "twitter" },
        { name: "The Block · L2", url: "https://www.theblock.co/category/markets", type: "news" },
      ],
      minutesAgo: 58,
      impact: 66,
      signal: "neutral",
      tags: ["Layer 2", "TVL 洗牌"],
    },
    {
      id: "us-yields",
      category: "股票市场",
      altCategory: "宏观",
      headline: "美国 10 年期国债收益率回落，成长股估值压力短线缓解。",
      summary:
        "Bloomberg、WSJ、FT 同步报道，信号引擎读到利率敏感板块短线机会窗口打开。但下一次通胀数据是关键拐点，方向需要确认。",
      sources: [
        { name: "Bloomberg · Rates", url: "https://www.bloomberg.com/markets/rates-bonds", type: "news" },
        { name: "WSJ Markets", url: "https://www.wsj.com/news/markets", type: "news" },
        { name: "FT", url: "https://www.ft.com/markets", type: "news" },
      ],
      minutesAgo: 64,
      impact: 69,
      signal: "long",
      tags: ["10Y 收益率", "成长股估值"],
    },
    {
      id: "rwa-treasury",
      category: "Crypto",
      headline: "现实资产代币化（RWA）美债产品总规模突破阈值。",
      summary:
        "新闻来源 The Block、Cointelegraph、Bloomberg crypto。机构端拿稳定币换 RWA 美债收益的链路已经形成，DeFi 与传统金融的接口在扩大。",
      sources: [
        { name: "Bloomberg · Crypto", url: "https://www.bloomberg.com/crypto", type: "news" },
        { name: "The Block", url: "https://www.theblock.co/category/markets", type: "news" },
      ],
      minutesAgo: 73,
      impact: 68,
      signal: "long",
      tags: ["RWA", "代币化美债"],
    },
    {
      id: "arm-licensing",
      category: "科技",
      headline: "Arm 授权模式调整传闻发酵，整个授权生态等待回应。",
      summary:
        "FT、Reuters、Nikkei 三家同步抓到相关信息。如果授权条款发生变动，对芯片设计公司与 OEM 的成本结构有直接影响，是中长线变量。",
      sources: [
        { name: "FT · Tech", url: "https://www.ft.com/technology", type: "news" },
        { name: "Reuters", url: "https://www.reuters.com/technology/", type: "news" },
        { name: "Nikkei Asia · Tech", url: "https://asia.nikkei.com/Business/Tech-Asia", type: "news" },
      ],
      minutesAgo: 78,
      impact: 67,
      signal: "neutral",
      tags: ["Arm 授权", "芯片设计"],
    },
    {
      id: "jpy-export",
      category: "宏观",
      headline: "日元疲软推动出口股反弹，日股汽车与电机板块领涨。",
      summary:
        "Nikkei、Reuters、Bloomberg 同步报道。日元位置是日股短线方向最直接的输入变量；汇率拐点也会反向影响日本央行节奏预期。",
      sources: [
        { name: "Nikkei Asia · Markets", url: "https://asia.nikkei.com/Markets", type: "news" },
        { name: "Reuters · Asia", url: "https://www.reuters.com/world/asia-pacific/", type: "news" },
      ],
      minutesAgo: 86,
      impact: 64,
      signal: "neutral",
      tags: ["日元", "日股出口"],
    },
    {
      id: "zk-funding",
      category: "Crypto",
      headline: "ZK Rollup 赛道融资活跃，基础设施侧投资集中度提升。",
      summary:
        "多家加密媒体覆盖近期 ZK 相关融资事件。推特端ZK 研究账号热度同步抬升，基础设施侧的资金信号往往领先生态币行情。",
      sources: [
        { name: "The Block · Funding", url: "https://www.theblock.co/category/markets", type: "news" },
        { name: "Cointelegraph", url: "https://cointelegraph.com/tags/zero-knowledge-proof", type: "news" },
      ],
      minutesAgo: 88,
      impact: 62,
      signal: "neutral",
      tags: ["ZK", "基础设施融资"],
    },
    {
      id: "defensive-rotation",
      category: "股票市场",
      headline: "高股息防御板块开始抢手，资金从科技中部分撤出。",
      summary:
        "WSJ、FT、Bloomberg 同步报道。信号引擎从板块资金流读到防御特性抬升，是市场短线情绪偏谨慎的一种信号。",
      sources: [
        { name: "WSJ", url: "https://www.wsj.com/news/markets", type: "news" },
        { name: "FT · Markets", url: "https://www.ft.com/markets", type: "news" },
      ],
      minutesAgo: 92,
      impact: 66,
      signal: "neutral",
      tags: ["高股息", "防御轮动"],
    },
    {
      id: "eu-mica-2",
      category: "监管",
      headline: "欧盟 MiCA 二期咨询稿曝光，DeFi 与稳定币条款引发关注。",
      summary:
        "在Reuters、Bloomberg、Politico EU 同步抓到。二期咨询若把更多 DeFi 协议拉入监管视野，会改变欧盟本地化项目的预期路径。",
      sources: [
        { name: "Reuters · Policy", url: "https://www.reuters.com/world/europe/", type: "news" },
        { name: "Bloomberg · Policy", url: "https://www.bloomberg.com/politics", type: "news" },
      ],
      minutesAgo: 105,
      impact: 64,
      signal: "neutral",
      tags: ["MiCA", "欧盟", "DeFi 监管"],
    },
    {
      id: "dex-volume",
      category: "Crypto",
      headline: "DEX 周交易量首次超过同周期 CEX 现货数据。",
      summary:
        "链上数据引擎 + 多源新闻覆盖确认这一结构性变化。即便是单周读数，也反映出 onchain 基础设施在用户端的接受度持续抬升。",
      sources: [
        { name: "@DefiLlama", url: "https://x.com/DefiLlama", type: "twitter" },
        { name: "The Block · DEX", url: "https://www.theblock.co/category/markets", type: "news" },
      ],
      minutesAgo: 115,
      impact: 65,
      signal: "long",
      tags: ["DEX", "Onchain 占比"],
    },
    {
      id: "quantum-timeline",
      category: "科技",
      headline: "量子计算商业化时间表更新，前装验证窗口逐步打开。",
      summary:
        "Reuters、FT、MIT Tech Review 同期覆盖。量子相关股票更多是叙事驱动而非业绩驱动，需要区分硬件、软件、错误纠正等不同子赛道。",
      sources: [
        { name: "Reuters · Tech", url: "https://www.reuters.com/technology/", type: "news" },
        { name: "FT · Tech", url: "https://www.ft.com/technology", type: "news" },
      ],
      minutesAgo: 142,
      impact: 58,
      signal: "neutral",
      tags: ["量子计算", "前装验证"],
    },
    {
      id: "china-pmi",
      category: "宏观",
      headline: "中国制造业 PMI 数据小幅回升，市场寻找内需端拐点。",
      summary:
        "Caixin Global、SCMP、Bloomberg Asia 同步报道。数据本身波动较小，但与亚洲风险资产定价的边际相关性在提升。",
      sources: [
        { name: "Bloomberg · Asia", url: "https://www.bloomberg.com/asia", type: "news" },
        { name: "SCMP · Business", url: "https://www.scmp.com/business", type: "news" },
        { name: "Reuters · China", url: "https://www.reuters.com/world/china/", type: "news" },
      ],
      minutesAgo: 158,
      impact: 60,
      signal: "neutral",
      tags: ["中国 PMI", "内需"],
    },
    {
      id: "miner-rev",
      category: "Crypto",
      headline: "BTC 矿工收入结构变化，手续费占比短线显著抬升。",
      summary:
        "链上数据引擎显示矿工费占比抬升，意味着主网活跃度阶段性走强。推特端链上分析账号讨论度同步上升。",
      sources: [
        { name: "@glassnode", url: "https://x.com/glassnode", type: "twitter" },
        { name: "CryptoQuant", url: "https://cryptoquant.com/", type: "news" },
      ],
      minutesAgo: 178,
      impact: 61,
      signal: "neutral",
      tags: ["矿工收入", "链上活跃度"],
    },
    {
      id: "oil-supply",
      category: "宏观",
      headline: "OPEC+ 供应节奏微调，原油价格在区间高位震荡。",
      summary:
        "Reuters、Bloomberg、FT 同步报道。原油位置对通胀路径与航空 / 能源股的方向都是同源输入，建议从结构而非单边视角去看。",
      sources: [
        { name: "Reuters · Energy", url: "https://www.reuters.com/business/energy/", type: "news" },
        { name: "Bloomberg · Energy", url: "https://www.bloomberg.com/energy", type: "news" },
      ],
      minutesAgo: 215,
      impact: 59,
      signal: "neutral",
      tags: ["OPEC+", "原油"],
    },
  ];

  // Working state — these get mutated on refresh
  let workingPool = POOL.map((item) => ({ ...item }));
  let currentFilter = "全部";
  let currentWindow = "4h";
  let lastRefreshAt = Date.now();

  function formatRelative(minutesAgo) {
    if (minutesAgo < 1) return "刚刚";
    if (minutesAgo < 60) return `${Math.round(minutesAgo)} 分钟前`;
    const hours = minutesAgo / 60;
    if (hours < 24) return `${hours.toFixed(hours < 2 ? 1 : 0).replace(".0", "")} 小时前`;
    return `${Math.round(hours / 24)} 天前`;
  }

  function categoryClass(item) {
    return CATEGORY_CLASS[item.category] || "";
  }

  function cardHtml(item, opts = {}) {
    const classes = ["web-news-card"];
    if (item.hot && !opts.compact) classes.push("featured");
    if (categoryClass(item)) classes.push(categoryClass(item));
    if (opts.opportunityCard) classes.push("opp-card");

    const sig = SIGNAL_BADGE[item.signal] || SIGNAL_BADGE.neutral;

    // In opportunity cards we keep things tight: just 1 source, no tag pills.
    // Normal news cards still show everything.
    const sourcesToShow = opts.opportunityCard
      ? item.sources.slice(0, 1)
      : item.sources;
    const sourcePills = sourcesToShow
      .map(
        (s) =>
          `<a href="${s.url}" target="_blank" rel="noreferrer" class="src-pill src-${s.type}">${s.name}</a>`
      )
      .join("");

    const tagsToShow = opts.opportunityCard ? [] : (item.tags || []);
    const tagPills = tagsToShow
      .map((t) => `<span class="tag-pill">${t}</span>`)
      .join("");

    const tradeBtn = item.tradeUrl
      ? `<a href="${item.tradeUrl}" target="_blank" rel="noreferrer" class="trade-btn">
           <span class="trade-icon" aria-hidden="true"></span>
           ${item.tradeLabel || `交易 ${item.ticker || ""}`}
         </a>`
      : "";

    return `
      <article class="${classes.join(" ")}" data-category="${item.category}" data-minutes="${item.minutesAgo}">
        <div class="news-card-top">
          <span>${item.category}${item.altCategory ? " · " + item.altCategory : ""}</span>
          <time>${formatRelative(item.minutesAgo)}</time>
        </div>
        <div class="news-body">
          <div class="impact-row">
            <span class="impact-score" title="AI 影响分">影响 ${item.impact}</span>
            <span class="signal-badge ${sig.cls}">${sig.label}</span>
            ${item.hot ? '<span class="hot-flag">🔥 热点</span>' : ""}
          </div>
          <h2>${item.headline}</h2>
          <p>${item.summary}</p>
          <div class="news-meta-row">
            ${sourcePills}
            ${tagPills}
          </div>
        </div>
        <div class="news-tools">
          ${tradeBtn}
          <button type="button" class="cat-explain-btn">AI 喵解读</button>
        </div>
      </article>
    `;
  }

  function windowMinutes() {
    return WINDOW_MINUTES[currentWindow] || 240;
  }

  function filteredItems() {
    const maxMin = windowMinutes();
    return workingPool
      .filter((item) => item.minutesAgo <= maxMin)
      .filter(
        (item) =>
          currentFilter === "全部" ||
          item.category === currentFilter ||
          item.altCategory === currentFilter
      )
      .sort((a, b) => a.minutesAgo - b.minutesAgo);
  }

  function topOpportunities() {
    // Top 3 tradeable items (have tradeUrl) by impact * (signal weight)
    const weight = { long: 1, neutral: 0.65, short: 0.8 };
    return workingPool
      .filter((item) => item.tradeUrl && item.minutesAgo <= 1440)
      .map((item) => ({ item, score: item.impact * (weight[item.signal] || 0.6) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.item);
  }

  function renderFeed() {
    const items = filteredItems();
    if (!items.length) {
      feedContainer.innerHTML = `
        <div class="empty-feed">
          <strong>当前筛选下没有内容。</strong>
          <span>换个时间窗或者类别试试。</span>
        </div>`;
      return;
    }
    feedContainer.innerHTML = items.map((item) => cardHtml(item)).join("");
  }

  function renderTopOpps() {
    const ops = topOpportunities();
    topOppsGrid.innerHTML = ops
      .map((item) => cardHtml(item, { compact: true, opportunityCard: true }))
      .join("");
  }

  function updateLastUpdateLabel() {
    const minsAgo = Math.max(0, Math.floor((Date.now() - lastRefreshAt) / 60000));
    if (lastUpdateLabel) {
      lastUpdateLabel.textContent =
        minsAgo === 0 ? "刚刚更新" : `${minsAgo} 分钟前更新`;
    }
  }

  function refresh({ injectNew = true } = {}) {
    // Move existing cards' time slightly closer to now (simulates fresh data)
    workingPool.forEach((item) => {
      const drift = Math.floor(Math.random() * 4) + 1; // 1–4 min closer
      item.minutesAgo = Math.max(0, item.minutesAgo - drift);
    });

    // Occasionally inject a "live" card at the top — picks one from the pool,
    // resets its time to <1m, and bumps its impact slightly so it surfaces.
    if (injectNew) {
      const candidate = POOL[Math.floor(Math.random() * POOL.length)];
      const fresh = { ...candidate, minutesAgo: Math.floor(Math.random() * 2) };
      // replace the same-id slot so we don't bloat the list
      const idx = workingPool.findIndex((i) => i.id === candidate.id);
      if (idx >= 0) workingPool[idx] = fresh;
    }

    lastRefreshAt = Date.now();
    renderFeed();
    renderTopOpps();
    updateLastUpdateLabel();

    // brief pulse on refresh dot
    document.querySelectorAll(".refresh-dot").forEach((dot) => {
      dot.classList.remove("pulsing");
      // force reflow then re-add
      void dot.offsetWidth;
      dot.classList.add("pulsing");
    });
  }

  // Initial render
  renderFeed();
  renderTopOpps();
  updateLastUpdateLabel();

  // Category filter
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
      currentFilter = btn.dataset.filter;
      renderFeed();
    });
  });

  // Time window filter
  windowButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      windowButtons.forEach((b) => b.classList.toggle("active", b === btn));
      currentWindow = btn.dataset.window;
      renderFeed();
    });
  });

  // Manual refresh
  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      refreshBtn.classList.add("spinning");
      refresh();
      setTimeout(() => refreshBtn.classList.remove("spinning"), 800);
    });
  }

  // Auto-refresh every 5 minutes
  setInterval(() => refresh(), 5 * 60 * 1000);

  // Update the "X minutes ago updated" label every 30s
  setInterval(updateLastUpdateLabel, 30 * 1000);
}
