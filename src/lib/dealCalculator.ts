export type BuyerType = "single" | "invest";
export type ConstructionOption = 1 | 2 | 3;
export type InvestMethod = "spitzer" | "partial" | "full";
export type CalculatorTab = "A" | "C" | "B";

export interface ExtraExpenseRow {
  id: string;
  label: string;
  amount: string;
  month?: string;
}

export interface ScheduleRow {
  id: string;
  month: string;
  pct: string;
}

export interface ContractorState {
  price: string;
  market: string;
  appr: string;
  type: BuyerType;
  buyLawyer: string;
  buyBroker: string;
  extras: ExtraExpenseRow[];
  deliv: string;
  indexed: boolean;
  idxShare: string;
  idxRate: string;
  schedule: ScheduleRow[];
  equity: string;
  rate: string;
  term: string;
  option: ConstructionOption;
  rent: string;
  rentGrowth: string;
  vacancy: string;
  fitout: string;
  opex: ExtraExpenseRow[];
  sellAfter: string;
  salePrice: string;
  sellBroker: string;
  sellCosts: string;
  exempt: boolean;
  shevahRate: string;
}

export interface InvestState {
  price: string;
  type: BuyerType;
  lawyer: string;
  advisor: string;
  buyBroker: string;
  vat: string;
  extras: ExtraExpenseRow[];
  loan: string;
  rate: string;
  term: string;
  method: InvestMethod;
  earlyYears: string;
  rent: string;
  rentGrowth: string;
  opex: ExtraExpenseRow[];
  extraIncome: ExtraExpenseRow[];
  sellMonths: string;
  salePrice: string;
  appr: string;
  renovation: string;
  sellBroker: string;
  exempt: boolean;
  shevahRate: string;
  sellExtras: ExtraExpenseRow[];
}

export interface MortgageTrackResult {
  pay: number[];
  bal: number[];
  interest: number;
  payoff: number;
  maxBuild: number;
  atDelivery: number;
  afterDelivery: number;
}

export interface ContractorResult {
  S: number;
  D: number;
  tax: number;
  schedPct: number;
  schedIdx: number;
  indexCost: number;
  buyOther: number;
  totalCost: number;
  loan: number;
  first: number;
  salePrice: number;
  saleBroker: number;
  gain: number;
  shevah: number;
  saleNet: number;
  payoff: number;
  profit: number;
  invested: number;
  roi: number;
  irr: number | null;
  monthlyAfter: number;
  tracks: Record<ConstructionOption, MortgageTrackResult>;
  debt: number[];
  equityLine: number[];
}

export interface InvestResult {
  tax: number;
  buyBroker: number;
  buyOther: number;
  totalCost: number;
  equity: number;
  ltv: number;
  firstPay: number;
  totInterest: number;
  noi: number;
  monthlyNet: number;
  gross: number;
  net: number;
  S: number;
  salePrice: number;
  gain: number;
  shevah: number;
  sellBroker: number;
  sellOther: number;
  balAtSale: number;
  rentTot: number;
  opexTot: number;
  mortTot: number;
  profit: number;
  roi: number;
  roiYear: number | null;
  irr: number | null;
  invested: number;
  debt: number[];
  equityLine: number[];
}

// 2025 Israeli Purchase Tax Brackets
const TAX: Record<BuyerType, [number, number, number][]> = {
  single: [
    [0, 1978745, 0],
    [1978745, 2347040, 0.035],
    [2347040, 6055070, 0.05],
    [6055070, 20183565, 0.08],
    [20183565, 1e15, 0.1],
  ],
  invest: [
    [0, 6055070, 0.08],
    [6055070, 1e15, 0.1],
  ],
};

export function parseNum(s: string | number | undefined | null): number {
  if (s === undefined || s === null || s === "") return 0;
  const v = parseFloat(String(s).replace(/[^\d.-]/g, ""));
  return Number.isNaN(v) ? 0 : v;
}

export function formatMoneyInput(s: string | number): string {
  const str = String(s).trim();
  if (str === "") return "";
  const n = parseNum(str);
  return Math.round(n).toLocaleString("he-IL");
}

export function formatCurrency(v: number): string {
  if (!Number.isFinite(v)) return "₪0";
  return (v < 0 ? "-" : "") + "₪" + Math.round(Math.abs(v)).toLocaleString("he-IL");
}

export function formatPercent(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "לא ניתן לחשב";
  return (v * 100).toFixed(1) + "%";
}

export function purchaseTax(price: number, type: BuyerType): number {
  return TAX[type === "single" ? "single" : "invest"].reduce(
    (s, [lo, hi, r]) => s + Math.max(0, Math.min(price, hi) - lo) * r,
    0
  );
}

export function pmt(r: number, n: number, pv: number): number {
  if (n <= 0) return pv;
  if (Math.abs(r) < 1e-12) return pv / n;
  return (pv * r) / (1 - Math.pow(1 + r, -n));
}

export function irr(flows: number[]): number | null {
  const npv = (r: number) =>
    flows.reduce((s, f, i) => s + f / Math.pow(1 + r, i), 0);
  let lo = -0.99;
  let hi = 1;
  if (npv(lo) * npv(hi) > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (npv(lo) * npv(mid) <= 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

const sum = (a: number[]) => a.reduce((s, x) => s + (+x || 0), 0);

let rowCounter = 1;
export const uid = (prefix = "r") => `${prefix}_${rowCounter++}_${Math.random().toString(36).slice(2, 6)}`;

export function createDefaultStateA(): ContractorState {
  return {
    price: "1,600,000",
    market: "2,100,000",
    appr: "3",
    type: "single",
    buyLawyer: "7,500",
    buyBroker: "0",
    extras: [
      { id: "a_ex_1", label: "שמאות ובדק בית", amount: "3,000", month: "36" },
      { id: "a_ex_2", label: "פתיחת תיק משכנתא", amount: "1,500", month: "0" },
    ],
    deliv: "36",
    indexed: true,
    idxShare: "40",
    idxRate: "3",
    schedule: [
      { id: "a_sc_1", month: "0", pct: "7" },
      { id: "a_sc_2", month: "6", pct: "13" },
      { id: "a_sc_3", month: "12", pct: "15" },
      { id: "a_sc_4", month: "18", pct: "15" },
      { id: "a_sc_5", month: "24", pct: "15" },
      { id: "a_sc_6", month: "30", pct: "15" },
      { id: "a_sc_7", month: "36", pct: "20" },
    ],
    equity: "450,000",
    rate: "4.8",
    term: "25",
    option: 1,
    rent: "5,500",
    rentGrowth: "2.5",
    vacancy: "2",
    fitout: "30,000",
    opex: [
      { id: "a_op_1", label: "ועד בית", amount: "2,400" },
      { id: "a_op_2", label: "ביטוח מבנה", amount: "1,500" },
      { id: "a_op_3", label: "תיקונים ותחזוקה", amount: "2,000" },
    ],
    sellAfter: "60",
    salePrice: "",
    sellBroker: "2",
    sellCosts: "8,000",
    exempt: true,
    shevahRate: "25",
  };
}

export function createDefaultStateC(): ContractorState {
  return {
    price: "2,400,000",
    market: "2,400,000",
    appr: "3",
    type: "single",
    buyLawyer: "8,000",
    buyBroker: "0",
    extras: [
      { id: "c_ex_1", label: 'שכר טרחת עו"ד הקבלן', amount: "9,440", month: "0" },
      { id: "c_ex_2", label: "שמאות ובדק בית", amount: "3,000", month: "30" },
      { id: "c_ex_3", label: "פתיחת תיק משכנתא", amount: "1,500", month: "0" },
    ],
    deliv: "30",
    indexed: true,
    idxShare: "40",
    idxRate: "3",
    schedule: [
      { id: "c_sc_1", month: "0", pct: "20" },
      { id: "c_sc_2", month: "30", pct: "80" },
    ],
    equity: "600,000",
    rate: "4.8",
    term: "25",
    option: 1,
    rent: "6,500",
    rentGrowth: "2.5",
    vacancy: "2",
    fitout: "40,000",
    opex: [
      { id: "c_op_1", label: "ועד בית", amount: "3,000" },
      { id: "c_op_2", label: "ביטוח מבנה", amount: "1,500" },
      { id: "c_op_3", label: "תיקונים ותחזוקה", amount: "2,000" },
    ],
    sellAfter: "60",
    salePrice: "",
    sellBroker: "2",
    sellCosts: "8,000",
    exempt: true,
    shevahRate: "25",
  };
}

export function createDefaultStateB(): InvestState {
  return {
    price: "2,000,000",
    type: "invest",
    lawyer: "8,000",
    advisor: "6,000",
    buyBroker: "2",
    vat: "18",
    extras: [{ id: "b_ex_1", label: "שמאות", amount: "2,500" }],
    loan: "1,000,000",
    rate: "4.5",
    term: "25",
    method: "spitzer",
    earlyYears: "",
    rent: "6,500",
    rentGrowth: "2.5",
    opex: [
      { id: "b_op_1", label: "תחזוקה", amount: "3,000" },
      { id: "b_op_2", label: "ניהול הנכס", amount: "6,500" },
      { id: "b_op_3", label: "ביטוח", amount: "1,200" },
    ],
    extraIncome: [],
    sellMonths: "120",
    salePrice: "",
    appr: "3",
    renovation: "80,000",
    sellBroker: "2",
    exempt: true,
    shevahRate: "25",
    sellExtras: [{ id: "b_sx_1", label: "עורך דין במכירה", amount: "8,000" }],
  };
}

export function calcContractor(state: ContractorState, forceSingle = false): ContractorResult {
  const price = parseNum(state.price);
  const market = parseNum(state.market);
  const appr = parseNum(state.appr) / 100;
  const type: BuyerType = forceSingle ? "single" : state.type;
  const buyLawyer = parseNum(state.buyLawyer);
  const buyBroker = parseNum(state.buyBroker) / 100;
  const extras: [number, number][] = state.extras.map((r) => [
    parseNum(r.amount),
    r.month === undefined || r.month.trim() === "" ? 0 : Math.round(parseNum(r.month)),
  ]);
  const D = Math.max(0, Math.min(600, Math.round(parseNum(state.deliv))));
  const sellAfter = Math.max(0, Math.min(600, Math.round(parseNum(state.sellAfter))));
  const indexed = state.indexed;
  const idxShare = parseNum(state.idxShare) / 100;
  const idxRate = parseNum(state.idxRate) / 100;
  const schedule: [number | null, number][] = state.schedule.map((r) => [
    r.month.trim() === "" ? null : parseNum(r.month),
    parseNum(r.pct) / 100,
  ]);
  const equity = parseNum(state.equity);
  const rate = parseNum(state.rate) / 100;
  const term = parseNum(state.term) || 25;
  const option = state.option;
  const rentVal = parseNum(state.rent);
  const rentGrowth = parseNum(state.rentGrowth) / 100;
  const vacancy = Math.max(0, Math.round(parseNum(state.vacancy)));
  const fitout = parseNum(state.fitout);
  const annualExpList = state.opex.map((r) => parseNum(r.amount));
  const salePriceOverride = parseNum(state.salePrice);
  const sellBroker = parseNum(state.sellBroker) / 100;
  const sellCosts = parseNum(state.sellCosts);
  const exempt = state.exempt;
  const shevahRate = parseNum(state.shevahRate) / 100;

  const S = D + sellAfter;
  const tax = purchaseTax(price, type);
  const n = S + 1;
  const costs = new Array<number>(n).fill(0);
  const contractor = new Array<number>(n).fill(0);

  let schedPct = 0;
  let schedBase = 0;
  let schedIdx = 0;

  schedule.forEach(([m, pct]) => {
    if (m === null || !pct) return;
    const monthInt = Math.max(0, Math.round(m));
    schedPct += pct;
    const base = pct * price;
    const f = indexed ? 1 + idxShare * (Math.pow(1 + idxRate, monthInt / 12) - 1) : 1;
    schedBase += base;
    schedIdx += base * f;
    if (monthInt < n) contractor[monthInt] += base * f;
  });

  const buyOther = buyLawyer + buyBroker * price + sum(extras.map((e) => e[0]));

  for (let m = 0; m < n; m++) {
    let o = (m === 0 ? tax + buyLawyer + buyBroker * price : 0) + (m === D ? fitout : 0);
    extras.forEach(([amt, mm]) => {
      if (mm === m) o += amt || 0;
    });
    costs[m] = contractor[m] + o;
  }

  const draw = new Array<number>(n).fill(0);
  const own = new Array<number>(n).fill(0);
  let cum = 0;
  for (let m = 0; m < n; m++) {
    const prev = cum;
    cum += costs[m];
    const eqUsed = Math.min(cum, equity) - Math.min(prev, equity);
    draw[m] = m <= D ? costs[m] - eqUsed : 0;
    own[m] = costs[m] - draw[m];
  }

  let first = draw.findIndex((x) => x > 0.5);
  if (first < 0) first = D;

  const r = rate / 12;
  const N = term * 12;

  function track(opt: ConstructionOption): MortgageTrackResult {
    const end = opt === 3 ? first + N : D + N;
    let bal = 0;
    const out: MortgageTrackResult = {
      pay: new Array<number>(n).fill(0),
      bal: new Array<number>(n).fill(0),
      interest: 0,
      payoff: 0,
      maxBuild: 0,
      atDelivery: 0,
      afterDelivery: 0,
    };
    for (let m = 0; m < n; m++) {
      const i = bal * r;
      let pay = 0;
      if (bal > 0.005) {
        pay =
          m <= D
            ? opt === 1
              ? i
              : opt === 2
              ? 0
              : pmt(r, Math.max(1, end - m + 1), bal)
            : pmt(r, Math.max(1, end - m + 1), bal);
      }
      let close = bal + draw[m] + i - pay;
      out.interest += i;
      out.pay[m] = pay;
      if (m <= D) out.maxBuild = Math.max(out.maxBuild, pay);
      if (m === S) {
        out.payoff = close;
        close = 0;
      }
      out.bal[m] = close;
      bal = close;
    }
    out.atDelivery = out.bal[Math.min(D, n - 1)];
    out.afterDelivery = out.pay[D + 1] || 0;
    return out;
  }

  const tracks: Record<ConstructionOption, MortgageTrackResult> = {
    1: track(1),
    2: track(2),
    3: track(3),
  };
  const t = tracks[option];

  const salePrice = salePriceOverride > 0 ? salePriceOverride : market * Math.pow(1 + appr, S / 12);
  const saleBrokerAmt = salePrice * sellBroker;
  const totalCost = schedIdx + tax + buyOther + fitout;
  const gain = Math.max(0, salePrice - saleBrokerAmt - sellCosts - totalCost);
  const shevah = type === "single" && exempt ? 0 : gain * shevahRate;
  const saleNet = salePrice - saleBrokerAmt - sellCosts - shevah;
  const annualExp = sum(annualExpList);

  const flows: number[] = [];
  const equityLine: number[] = [];
  let eqCum = 0;
  for (let m = 0; m < n; m++) {
    const rent = m > D + vacancy ? rentVal * Math.pow(1 + rentGrowth, Math.floor(m / 12)) : 0;
    const opex = m > D ? annualExp / 12 : 0;
    const f = -own[m] - t.pay[m] - (m === S ? t.payoff : 0) + rent - opex + (m === S ? saleNet : 0);
    flows.push(f);
    eqCum += Math.max(0, -f);
    equityLine.push(eqCum);
  }

  const profit = sum(flows);
  const invested = eqCum;
  const mi = irr(flows);
  const firstRent = D + vacancy + 1;

  return {
    S,
    D,
    tax,
    schedPct,
    schedIdx,
    indexCost: schedIdx - schedBase,
    buyOther,
    totalCost,
    loan: sum(draw),
    first,
    salePrice,
    saleBroker: saleBrokerAmt,
    gain,
    shevah,
    saleNet,
    payoff: t.payoff,
    profit,
    invested,
    roi: invested ? profit / invested : 0,
    irr: mi === null ? null : Math.pow(1 + mi, 12) - 1,
    monthlyAfter: firstRent <= S ? flows[firstRent] : 0,
    tracks,
    debt: t.bal,
    equityLine,
  };
}

export function calcInvest(state: InvestState): InvestResult {
  const price = parseNum(state.price);
  const type = state.type;
  const lawyer = parseNum(state.lawyer);
  const advisor = parseNum(state.advisor);
  const buyBrokerRate = parseNum(state.buyBroker) / 100;
  const vat = parseNum(state.vat) / 100;
  const extras = state.extras.map((r) => parseNum(r.amount));
  const loan = parseNum(state.loan);
  const rate = parseNum(state.rate) / 100;
  const term = parseNum(state.term) || 25;
  const method = state.method;
  const earlyYears = parseNum(state.earlyYears);
  const rentVal = parseNum(state.rent);
  const rentGrowth = parseNum(state.rentGrowth) / 100;
  const opexList = state.opex.map((r) => parseNum(r.amount));
  const extraIncomeList = state.extraIncome.map((r) => parseNum(r.amount));
  const sellMonthsRaw = Math.max(1, Math.round(parseNum(state.sellMonths) || 1));
  const salePriceOverride = parseNum(state.salePrice);
  const appr = parseNum(state.appr) / 100;
  const renovation = parseNum(state.renovation);
  const sellBrokerRate = parseNum(state.sellBroker) / 100;
  const exempt = state.exempt;
  const shevahRate = parseNum(state.shevahRate) / 100;
  const sellExtras = state.sellExtras.map((r) => parseNum(r.amount));

  const S = Math.min(sellMonthsRaw, 360);
  const tax = purchaseTax(price, type);
  const buyBroker = price * buyBrokerRate * (1 + vat);
  const buyOther = lawyer + advisor + sum(extras);
  const totalCost = price + tax + buyBroker + buyOther;
  const equity = totalCost + renovation - loan;

  const r = rate / 12;
  const N = term * 12;
  const E = earlyYears > 0 ? earlyYears * 12 : Infinity;
  const END = Math.min(S, N, E);

  const salePrice = salePriceOverride > 0 ? salePriceOverride : price * Math.pow(1 + appr, S / 12);
  const sellBroker = salePrice * sellBrokerRate * (1 + vat);
  const sellOther = sum(sellExtras);
  const gain = Math.max(
    0,
    salePrice - price - tax - buyBroker - buyOther - renovation - sellBroker - sellOther
  );
  const shevah = type === "single" && exempt ? 0 : gain * shevahRate;
  const saleNet = salePrice - sellBroker - sellOther - shevah;
  const opexY = sum(opexList);
  const extraM = sum(extraIncomeList);

  let bal = loan;
  const flows = [-equity];
  const debt = [bal];
  const eqLine = [equity];
  let eqCum = equity;
  let rentTot = 0;
  let opexTot = 0;
  let mortTot = 0;
  let firstPay = 0;
  let balAtSale = 0;

  for (let m = 1; m <= S; m++) {
    const i = bal * r;
    let pay = 0;
    if (bal > 0.005) {
      pay =
        method === "spitzer"
          ? pmt(r, Math.max(1, N - m + 1), bal)
          : method === "partial"
          ? i
          : 0;
    }
    let close = bal + i - pay;
    let payoff = 0;
    if (m === END && bal > 0.005) {
      payoff = close;
      close = 0;
    }
    if (m === S) balAtSale = payoff && END === S ? payoff : 0;
    const rent = rentVal * Math.pow(1 + rentGrowth, Math.floor((m - 1) / 12)) + extraM;
    const opex = opexY / 12;
    const f = rent - opex - pay - payoff + (m === S ? saleNet : 0);
    if (m === 1) firstPay = pay;
    rentTot += rent;
    opexTot += opex;
    mortTot += pay + payoff;
    bal = close;
    flows.push(f);
    eqCum += Math.max(0, -f);
    eqLine.push(eqCum);
    debt.push(bal);
  }

  const totInterest =
    method === "spitzer"
      ? pmt(r, N, loan) * N - loan
      : method === "partial"
      ? loan * rate * term
      : loan * (Math.pow(1 + r, N) - 1);

  const noi = rentVal * 12 + extraM * 12 - opexY;
  const profit = sum(flows);
  const roi = equity ? profit / equity : 0;
  const mi = irr(flows);
  const roiYear = roi > -1 ? Math.pow(1 + roi, 12 / S) - 1 : null;

  return {
    tax,
    buyBroker,
    buyOther,
    totalCost,
    equity,
    ltv: price ? loan / price : 0,
    firstPay,
    totInterest,
    noi,
    monthlyNet: noi / 12 - firstPay,
    gross: price ? (rentVal * 12) / price : 0,
    net: price ? noi / price : 0,
    S,
    salePrice,
    gain,
    shevah,
    sellBroker,
    sellOther,
    balAtSale,
    rentTot,
    opexTot,
    mortTot,
    profit,
    roi,
    roiYear,
    irr: mi === null ? null : Math.pow(1 + mi, 12) - 1,
    invested: eqCum,
    debt,
    equityLine: eqLine,
  };
}
