import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Phone, RotateCcw, ArrowLeft } from "lucide-react";
import {
  CalculatorTab,
  ContractorState,
  InvestState,
  ConstructionOption,
  InvestMethod,
  BuyerType,
  createDefaultStateA,
  createDefaultStateC,
  createDefaultStateB,
  calcContractor,
  calcInvest,
  formatCurrency,
  formatPercent,
  parseNum,
  uid,
} from "../lib/dealCalculator";
import DealChart from "../components/calculators/DealChart";
import {
  SectionCard,
  FieldInput,
  SegmentedField,
  SelectField,
  ExtraRowsTable,
  ScheduleTable,
  InfoCallout,
} from "../components/calculators/CalculatorFields";

const TABS: { id: CalculatorTab; label: string }[] = [
  { id: "A", label: "מחיר למשתכן / דירה בהנחה" },
  { id: "C", label: "דירה מקבלן" },
  { id: "B", label: "דירה להשקעה" },
];

const TAB_INTROS: Record<CalculatorTab, string> = {
  A: "זכיתם בהגרלה? הדירה במחיר מוזל, אבל הכסף יוצא לאורך כל הבנייה. כאן רואים את כל הדרך: כמה כסף יוצא בכל שלב של הבנייה, כמה מוסיפה ההצמדה, מה ההחזר החודשי לפני ואחרי המסירה, וכמה נשאר ביד ביום המכירה.",
  C: "קונים דירה על הנייר בשוק החופשי? כאן רואים את כל המסלול מול הקבלן: לוח התשלומים, כמה תעלה ההצמדה, מה משלמים לבנק עד המסירה ואחריה, ומה הרווח אם תגורו, תשכירו או תמכרו.",
  B: "שוקלים לקנות דירה להשקעה? מכניסים מחיר, משכנתא ושכירות, ורואים מה התזרים כל חודש, מה התשואה האמיתית על הכסף שלכם, וכמה נשאר אחרי מס ביום שמוכרים.",
};

function ResultRow({
  label,
  value,
  highlightNeg = false,
  isTotal = false,
}: {
  label: string;
  value: string;
  highlightNeg?: boolean;
  isTotal?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 py-2 border-b border-white/10 text-sm ${
        isTotal ? "font-bold text-white" : "text-zinc-200"
      }`}
    >
      <span>{label}</span>
      <span
        dir="ltr"
        className={`font-bold tabular-nums shrink-0 ${
          highlightNeg ? "text-[#ff8a80]" : isTotal ? "text-babun-accent" : "text-white"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function ResultHeading({ children }: { children: React.ReactNode }) {
  return (
    <div className="pt-4 pb-1 text-xs font-extrabold tracking-wide text-babun-accent">
      {children}
    </div>
  );
}

function SidebarCtaAndDisclaimer() {
  return (
    <>
      <div className="mt-4 bg-babun-accent text-babun-primary rounded-2xl p-5">
        <p className="font-display font-black text-base leading-snug">
          רוצים שנעבור על המספרים שלכם יחד?
        </p>
        <p className="text-sm text-babun-primary/85 mt-1">
          מרכז רייניץ לנדל״ן:{" "}
          <a
            href="tel:0504141516"
            className="font-black underline underline-offset-4 hover:opacity-80 inline-flex items-center gap-1 tabular-nums"
            dir="ltr"
          >
            0504-14-15-16
          </a>
        </p>
        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <a
            href="tel:0504141516"
            className="inline-flex items-center gap-1.5 bg-babun-primary text-white text-xs font-bold px-4 py-2.5 rounded-full hover:bg-zinc-800 transition-colors whitespace-nowrap"
          >
            <Phone size={14} />
            <span>חיוג מהיר</span>
          </a>
          <Link
            to="/consulting"
            className="inline-flex items-center gap-1.5 bg-black/10 hover:bg-black/15 text-babun-primary text-xs font-extrabold px-4 py-2.5 rounded-full transition-colors whitespace-nowrap"
          >
            <span>קביעת פגישת ייעוץ</span>
            <ArrowLeft size={14} />
          </Link>
        </div>
      </div>

      <p className="mt-3 text-xs text-zinc-500 leading-relaxed px-1">
        התוצאות הן הערכה בלבד ואינן ייעוץ. מס שבח מחושב באופן מפושט. מדרגות מס רכישה לפי 2025.
      </p>
    </>
  );
}

export default function Calculators() {
  const [activeTab, setActiveTab] = useState<CalculatorTab>("A");
  const [stateA, setStateA] = useState<ContractorState>(() => createDefaultStateA());
  const [stateC, setStateC] = useState<ContractorState>(() => createDefaultStateC());
  const [stateB, setStateB] = useState<InvestState>(() => createDefaultStateB());

  const resultA = useMemo(() => calcContractor(stateA, true), [stateA]);
  const resultC = useMemo(() => calcContractor(stateC, false), [stateC]);
  const resultB = useMemo(() => calcInvest(stateB), [stateB]);

  const handleResetActive = () => {
    if (activeTab === "A") setStateA(createDefaultStateA());
    else if (activeTab === "C") setStateC(createDefaultStateC());
    else setStateB(createDefaultStateB());
  };

  const renderContractorCalculator = (
    variant: "A" | "C",
    state: ContractorState,
    setState: React.Dispatch<React.SetStateAction<ContractorState>>,
    res: ReturnType<typeof calcContractor>
  ) => {
    const isMechir = variant === "A";
    const contractPrice = parseNum(state.price);
    const schedOk = Math.abs(res.schedPct - 1) < 1e-4;

    const setField = <K extends keyof ContractorState>(key: K, value: ContractorState[K]) => {
      setState((prev) => ({ ...prev, [key]: value }));
    };

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
        {/* Input Sections Column */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          {/* Card 1: The Deal */}
          <SectionCard
            step={1}
            title="העסקה"
            subtitle={
              isMechir
                ? "המחיר המוזל מול מה שהדירה שווה בשוק"
                : "המחיר בחוזה וההוצאות שמסביב"
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <FieldInput
                id={`${variant}_price`}
                label={isMechir ? "המחיר המוזל בחוזה" : "מחיר בחוזה"}
                type="money"
                value={state.price}
                onChange={(val) => setField("price", val)}
              />
              <FieldInput
                id={`${variant}_market`}
                label={isMechir ? "שווי שוק של דירה דומה היום" : "שווי הדירה בשוק היום"}
                type="money"
                value={state.market}
                onChange={(val) => setField("market", val)}
                hint={
                  isMechir
                    ? "הפער הזה הוא ההטבה שלכם"
                    : "בדרך כלל קרוב למחיר החוזה. אם קיבלתם הנחה, רשמו כאן את שווי השוק"
                }
              />
              <FieldInput
                id={`${variant}_appr`}
                label="עליית ערך שנתית משוערת"
                type="pct"
                value={state.appr}
                onChange={(val) => setField("appr", val)}
              />
              {!isMechir && (
                <SegmentedField<BuyerType>
                  label="זו הדירה היחידה שלכם?"
                  value={state.type}
                  options={[
                    ["single", "כן, דירה יחידה"],
                    ["invest", "לא, להשקעה"],
                  ]}
                  onChange={(val) => setField("type", val)}
                />
              )}
              <FieldInput
                id={`${variant}_buyLawyer`}
                label={isMechir ? "עורך דין בקנייה" : "עורך דין מטעמכם"}
                type="money"
                value={state.buyLawyer}
                onChange={(val) => setField("buyLawyer", val)}
              />
              <FieldInput
                id={`${variant}_buyBroker`}
                label="תיווך בקנייה"
                type="pct"
                value={state.buyBroker}
                onChange={(val) => setField("buyBroker", val)}
                hint={
                  isMechir
                    ? "אחוז ממחיר החוזה"
                    : "אחוז ממחיר החוזה. במכירה ישירה מהקבלן בדרך כלל 0"
                }
              />
            </div>

            <ExtraRowsTable
              titleCol="עוד הוצאה חד פעמית"
              amountCol="סכום ₪"
              monthCol="באיזה חודש?"
              rows={state.extras}
              onChange={(rows) => setField("extras", rows)}
              onAdd={() =>
                setField("extras", [
                  ...state.extras,
                  { id: uid("ex"), label: "", amount: "", month: "0" },
                ])
              }
              addLabel="עוד הוצאה"
            />
          </SectionCard>

          {/* Card 2: Contractor Payment Schedule */}
          <SectionCard step={2} title="התשלומים לקבלן" subtitle="חודש 0 הוא יום החתימה">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <FieldInput
                id={`${variant}_deliv`}
                label="בעוד כמה חודשים המסירה?"
                type="int"
                value={state.deliv}
                onChange={(val) => setField("deliv", val)}
              />
              <SegmentedField<"1" | "0">
                label="החוזה צמוד למדד תשומות?"
                value={state.indexed ? "1" : "0"}
                options={[
                  ["1", "כן"],
                  ["0", "לא"],
                ]}
                onChange={(val) => setField("indexed", val === "1")}
                hint={
                  !isMechir ? "יש קבלנים שמוותרים על ההצמדה במבצעים" : undefined
                }
              />
              <FieldInput
                id={`${variant}_idxShare`}
                label="איזה חלק מהמחיר צמוד"
                type="pct"
                value={state.idxShare}
                onChange={(val) => setField("idxShare", val)}
              />
              <FieldInput
                id={`${variant}_idxRate`}
                label="עליית מדד שנתית משוערת"
                type="pct"
                value={state.idxRate}
                onChange={(val) => setField("idxRate", val)}
              />
            </div>

            <ScheduleTable
              rows={state.schedule}
              contractPrice={contractPrice}
              onChange={(rows) => setField("schedule", rows)}
              onAdd={() =>
                setField("schedule", [
                  ...state.schedule,
                  { id: uid("sc"), month: "", pct: "" },
                ])
              }
            />

            <InfoCallout
              variant={
                state.schedule.length === 0
                  ? "neutral"
                  : schedOk
                  ? "success"
                  : "warning"
              }
            >
              {state.schedule.length === 0 ? (
                <span>הוסיפו את שלבי התשלום לקבלן (סה״כ 100%)</span>
              ) : schedOk ? (
                <span className="font-bold">סך התשלומים: 100% ✓</span>
              ) : (
                <span className="font-bold">
                  סך התשלומים {(res.schedPct * 100).toFixed(1)}%. כדאי לוודא שהגעתם ל-100%
                </span>
              )}
            </InfoCallout>

            <InfoCallout>
              לפי חוק המכר, הקבלן רשאי להצמיד למדד תשומות הבנייה רק 40% מהמחיר. כל תשלום מוצמד עד היום שבו הוא משולם, ולכן כסף ששילמתם מוקדם מפסיק לצבור הצמדה.
            </InfoCallout>
          </SectionCard>

          {/* Card 3: Financing */}
          <SectionCard
            step={3}
            title="המימון"
            subtitle="קודם נכנס ההון העצמי, והבנק משלים רק כשהוא נגמר"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldInput
                id={`${variant}_equity`}
                label="כמה הון עצמי יש לכם"
                type="money"
                value={state.equity}
                onChange={(val) => setField("equity", val)}
              />
              <FieldInput
                id={`${variant}_rate`}
                label="ריבית שנתית"
                type="pct"
                value={state.rate}
                onChange={(val) => setField("rate", val)}
              />
              <FieldInput
                id={`${variant}_term`}
                label="לכמה שנים המשכנתא"
                type="int"
                value={state.term}
                onChange={(val) => setField("term", val)}
              />
              <SelectField<string>
                id={`${variant}_option`}
                label="מה משלמים לבנק בזמן הבנייה?"
                value={String(state.option)}
                options={[
                  ["1", "רק ריבית (גרייס חלקי)"],
                  ["2", "כלום, הריבית מצטברת (גרייס מלא)"],
                  ["3", "החזר מלא על כל שחרור (שפיצר)"],
                ]}
                onChange={(val) => setField("option", Number(val) as ConstructionOption)}
              />
            </div>
          </SectionCard>

          {/* Card 4: After Delivery */}
          <SectionCard step={4} title="אחרי שמקבלים מפתח" subtitle="השכרה והוצאות שוטפות">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldInput
                id={`${variant}_rent`}
                label="שכירות חודשית צפויה (במחירי היום)"
                type="money"
                value={state.rent}
                onChange={(val) => setField("rent", val)}
                hint={
                  !isMechir ? "גרים בעצמכם? רשמו את השכירות שתחסכו" : undefined
                }
              />
              <FieldInput
                id={`${variant}_rentGrowth`}
                label="עליית שכירות בשנה"
                type="pct"
                value={state.rentGrowth}
                onChange={(val) => setField("rentGrowth", val)}
              />
              <FieldInput
                id={`${variant}_vacancy`}
                label="חודשים עד שמוצאים שוכר"
                type="int"
                value={state.vacancy}
                onChange={(val) => setField("vacancy", val)}
              />
              <FieldInput
                id={`${variant}_fitout`}
                label="השקעה בדירה בזמן המסירה"
                type="money"
                value={state.fitout}
                onChange={(val) => setField("fitout", val)}
                hint={
                  isMechir
                    ? "מטבח, מזגנים, ריהוט"
                    : "מטבח, מזגנים, ריהוט, שדרוגים"
                }
              />
            </div>

            <ExtraRowsTable
              titleCol="הוצאה שנתית"
              amountCol="סכום לשנה ₪"
              rows={state.opex}
              onChange={(rows) => setField("opex", rows)}
              onAdd={() =>
                setField("opex", [
                  ...state.opex,
                  { id: uid("op"), label: "", amount: "" },
                ])
              }
              addLabel="עוד הוצאה שנתית"
            />
          </SectionCard>

          {/* Card 5: Sale Day */}
          <SectionCard step={5} title="יום המכירה" subtitle="מתי מוכרים ובכמה">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <FieldInput
                id={`${variant}_sellAfter`}
                label="מוכרים כמה חודשים אחרי המסירה?"
                type="int"
                value={state.sellAfter}
                onChange={(val) => setField("sellAfter", val)}
              />
              <FieldInput
                id={`${variant}_salePrice`}
                label="מחיר מכירה ידוע"
                type="money"
                value={state.salePrice}
                onChange={(val) => setField("salePrice", val)}
                placeholder="חישוב אוטומטי"
                hint="השאירו ריק לחישוב לפי עליית ערך"
              />
              <FieldInput
                id={`${variant}_sellBroker`}
                label="תיווך במכירה"
                type="pct"
                value={state.sellBroker}
                onChange={(val) => setField("sellBroker", val)}
              />
              <FieldInput
                id={`${variant}_sellCosts`}
                label="עורך דין ועלויות מכירה"
                type="money"
                value={state.sellCosts}
                onChange={(val) => setField("sellCosts", val)}
              />
              <SegmentedField<"1" | "0">
                label="פטורים ממס שבח?"
                value={state.exempt ? "1" : "0"}
                options={[
                  ["1", "כן"],
                  ["0", "לא"],
                ]}
                onChange={(val) => setField("exempt", val === "1")}
                hint="רלוונטי רק לדירה יחידה"
              />
              <FieldInput
                id={`${variant}_shevahRate`}
                label="שיעור מס שבח"
                type="pct"
                value={state.shevahRate}
                onChange={(val) => setField("shevahRate", val)}
              />
            </div>

            {isMechir && (
              <InfoCallout>
                בדירות מחיר למשתכן יש בדרך כלל הגבלה על מכירה בשנים הראשונות. כדאי לבדוק מה כתוב בתנאי ההגרלה שלכם לפני שמתכננים מכירה.
              </InfoCallout>
            )}
          </SectionCard>
        </div>

        {/* Sticky Results Sidebar */}
        <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-28">
          <div className="bg-babun-primary text-white rounded-2xl p-5 sm:p-6 shadow-xl">
            <h3 className="font-display font-black text-lg text-babun-accent mb-3.5">
              השורה התחתונה
            </h3>

            {/* 4 Key Metrics */}
            <div className="grid grid-cols-2 gap-2.5 mb-4">
              <div className="bg-white/[0.07] rounded-xl p-3">
                <span className="block text-[11px] text-zinc-400 mb-1">רווח נקי בסוף הדרך</span>
                <strong
                  dir="ltr"
                  className={`text-lg sm:text-xl font-black tabular-nums inline-block ${
                    res.profit < 0 ? "text-[#ff8a80]" : "text-babun-accent"
                  }`}
                >
                  {formatCurrency(res.profit)}
                </strong>
              </div>
              <div className="bg-white/[0.07] rounded-xl p-3">
                <span className="block text-[11px] text-zinc-400 mb-1">
                  תשואה שנתית על ההון (IRR)
                </span>
                <strong
                  dir="ltr"
                  className="text-lg sm:text-xl font-black tabular-nums text-babun-accent inline-block"
                >
                  {formatPercent(res.irr)}
                </strong>
              </div>
              <div className="bg-white/[0.07] rounded-xl p-3">
                <span className="block text-[11px] text-zinc-400 mb-1">כסף שיצא מהכיס</span>
                <strong
                  dir="ltr"
                  className="text-lg sm:text-xl font-black tabular-nums text-white inline-block"
                >
                  {formatCurrency(res.invested)}
                </strong>
              </div>
              <div className="bg-white/[0.07] rounded-xl p-3">
                <span className="block text-[11px] text-zinc-400 mb-1">
                  תזרים חודשי אחרי ההשכרה
                </span>
                <strong
                  dir="ltr"
                  className={`text-lg sm:text-xl font-black tabular-nums inline-block ${
                    res.monthlyAfter < 0 ? "text-[#ff8a80]" : "text-babun-accent"
                  }`}
                >
                  {formatCurrency(res.monthlyAfter)}
                </strong>
              </div>
            </div>

            {/* Breakdown */}
            <div>
              <ResultHeading>כמה עולה הדירה באמת</ResultHeading>
              <ResultRow
                label="תשלומים לקבלן כולל הצמדה"
                value={formatCurrency(res.schedIdx)}
              />
              <ResultRow label="מתוך זה הצמדה" value={formatCurrency(res.indexCost)} />
              <ResultRow label="מס רכישה" value={formatCurrency(res.tax)} />
              <ResultRow
                label='עו"ד, תיווך והוצאות נוספות'
                value={formatCurrency(res.buyOther)}
              />
              <ResultRow
                label="השקעה בזמן המסירה"
                value={formatCurrency(parseNum(state.fitout))}
              />
              <ResultRow label='סה"כ' value={formatCurrency(res.totalCost)} isTotal />

              <ResultHeading>המימון</ResultHeading>
              <ResultRow label="משכנתא שתידרש" value={formatCurrency(res.loan)} />
              <ResultRow label="שחרור ראשון מהבנק" value={`חודש ${res.first}`} />

              <ResultHeading>יום המכירה (חודש {res.S})</ResultHeading>
              <ResultRow label="מחיר מכירה" value={formatCurrency(res.salePrice)} />
              <ResultRow label="מס שבח" value={formatCurrency(res.shevah)} />
              <ResultRow label="סגירת יתרת המשכנתא" value={formatCurrency(res.payoff)} />
            </div>

            {/* 3-Track Comparison Table */}
            <ResultHeading>מה משלמים לבנק בכל מסלול</ResultHeading>
            <div className="overflow-x-auto mt-1.5">
              <table className="w-full text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-white/15 text-babun-accent">
                    <th className="py-2 pl-2 text-right font-bold" />
                    <th className="py-2 px-1.5 text-center font-bold">רק ריבית</th>
                    <th className="py-2 px-1.5 text-center font-bold">ריבית מצטברת</th>
                    <th className="py-2 px-1.5 text-center font-bold">שפיצר</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {(
                    [
                      ["שיא בזמן הבנייה", "maxBuild"],
                      ["בחודש שאחרי המסירה", "afterDelivery"],
                      ["חוב ביום המסירה", "atDelivery"],
                      ["ריבית עד המכירה", "interest"],
                    ] as const
                  ).map(([label, metricKey]) => (
                    <tr key={metricKey}>
                      <td className="py-2 pl-2 text-right text-zinc-300">{label}</td>
                      {([1, 2, 3] as ConstructionOption[]).map((opt) => (
                        <td
                          key={opt}
                          dir="ltr"
                          className={`py-2 px-1.5 text-center font-bold ${
                            opt === state.option
                              ? "bg-babun-accent/20 text-babun-accent"
                              : "text-zinc-200"
                          }`}
                        >
                          {formatCurrency(res.tracks[opt][metricKey])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {res.S > 420 && (
              <p className="mt-3 text-xs text-[#ffb4a9] font-medium">
                תקופה ארוכה מאוד, כדאי לבדוק את הנתונים
              </p>
            )}

            <DealChart debt={res.debt} equityLine={res.equityLine} />
          </div>

          <SidebarCtaAndDisclaimer />
        </aside>
      </div>
    );
  };

  const renderInvestCalculator = () => {
    const setField = <K extends keyof InvestState>(key: K, value: InvestState[K]) => {
      setStateB((prev) => ({ ...prev, [key]: value }));
    };

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
        {/* Input Sections Column */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          {/* Card 1: Property & Purchase */}
          <SectionCard
            step={1}
            title="הנכס והקנייה"
            subtitle="מחיר הנכס וכל מה שמשלמים מסביב"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <FieldInput
                id="B_price"
                label="מחיר הנכס"
                type="money"
                value={stateB.price}
                onChange={(val) => setField("price", val)}
              />
              <SegmentedField<BuyerType>
                label="זו הדירה היחידה שלכם?"
                value={stateB.type}
                options={[
                  ["single", "כן, דירה יחידה"],
                  ["invest", "לא, להשקעה"],
                ]}
                onChange={(val) => setField("type", val)}
              />
              <FieldInput
                id="B_lawyer"
                label="עורך דין"
                type="money"
                value={stateB.lawyer}
                onChange={(val) => setField("lawyer", val)}
              />
              <FieldInput
                id="B_advisor"
                label="יועץ משכנתאות"
                type="money"
                value={stateB.advisor}
                onChange={(val) => setField("advisor", val)}
              />
              <FieldInput
                id="B_buyBroker"
                label="תיווך בקנייה"
                type="pct"
                value={stateB.buyBroker}
                onChange={(val) => setField("buyBroker", val)}
                hint='יתווסף מע"מ'
              />
              <FieldInput
                id="B_vat"
                label='מע"מ'
                type="pct"
                value={stateB.vat}
                onChange={(val) => setField("vat", val)}
              />
            </div>

            <ExtraRowsTable
              titleCol="עוד הוצאה בקנייה"
              amountCol="סכום ₪"
              rows={stateB.extras}
              onChange={(rows) => setField("extras", rows)}
              onAdd={() =>
                setField("extras", [
                  ...stateB.extras,
                  { id: uid("bex"), label: "", amount: "" },
                ])
              }
              addLabel="עוד הוצאה"
            />
          </SectionCard>

          {/* Card 2: Mortgage */}
          <SectionCard step={2} title="המשכנתא" subtitle="כמה לוקחים מהבנק ואיך מחזירים">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <FieldInput
                id="B_loan"
                label="גובה המשכנתא"
                type="money"
                value={stateB.loan}
                onChange={(val) => setField("loan", val)}
                hint="לדירה להשקעה הבנק מממן עד 50%"
              />
              <FieldInput
                id="B_rate"
                label="ריבית שנתית"
                type="pct"
                value={stateB.rate}
                onChange={(val) => setField("rate", val)}
              />
              <FieldInput
                id="B_term"
                label="לכמה שנים"
                type="int"
                value={stateB.term}
                onChange={(val) => setField("term", val)}
              />
              <SelectField<InvestMethod>
                id="B_method"
                label="איך מחזירים?"
                value={stateB.method}
                options={[
                  ["spitzer", "החזר חודשי קבוע (שפיצר)"],
                  ["partial", "רק ריבית, הקרן בסוף (בלון חלקי)"],
                  ["full", "כלום עד הסוף (בלון מלא)"],
                ]}
                onChange={(val) => setField("method", val)}
              />
              <FieldInput
                id="B_earlyYears"
                label="סוגרים את המשכנתא מוקדם אחרי (שנים)"
                type="int"
                value={stateB.earlyYears}
                onChange={(val) => setField("earlyYears", val)}
                placeholder="ללא סגירה מוקדמת"
                hint="ריק = בלי סגירה מוקדמת"
              />
            </div>
          </SectionCard>

          {/* Card 3: Ongoing Income & Expenses */}
          <SectionCard
            step={3}
            title="הכנסות והוצאות שוטפות"
            subtitle="מה נכנס ומה יוצא כל חודש"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldInput
                id="B_rent"
                label="שכירות חודשית"
                type="money"
                value={stateB.rent}
                onChange={(val) => setField("rent", val)}
              />
              <FieldInput
                id="B_rentGrowth"
                label="עליית שכירות בשנה"
                type="pct"
                value={stateB.rentGrowth}
                onChange={(val) => setField("rentGrowth", val)}
              />
            </div>

            <ExtraRowsTable
              titleCol="הוצאה שנתית"
              amountCol="סכום לשנה ₪"
              rows={stateB.opex}
              onChange={(rows) => setField("opex", rows)}
              onAdd={() =>
                setField("opex", [
                  ...stateB.opex,
                  { id: uid("bop"), label: "", amount: "" },
                ])
              }
              addLabel="עוד הוצאה שנתית"
            />

            <ExtraRowsTable
              titleCol="הכנסה נוספת"
              amountCol="סכום לחודש ₪"
              rows={stateB.extraIncome}
              onChange={(rows) => setField("extraIncome", rows)}
              onAdd={() =>
                setField("extraIncome", [
                  ...stateB.extraIncome,
                  { id: uid("binc"), label: "", amount: "" },
                ])
              }
              addLabel="עוד הכנסה"
            />
          </SectionCard>

          {/* Card 4: Exit / Sale */}
          <SectionCard step={4} title="המכירה" subtitle="מתי יוצאים מההשקעה">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <FieldInput
                id="B_sellMonths"
                label="מוכרים בעוד כמה חודשים?"
                type="int"
                value={stateB.sellMonths}
                onChange={(val) => setField("sellMonths", val)}
                hint="עד 360"
              />
              <FieldInput
                id="B_salePrice"
                label="מחיר מכירה ידוע"
                type="money"
                value={stateB.salePrice}
                onChange={(val) => setField("salePrice", val)}
                placeholder="חישוב אוטומטי"
                hint="השאירו ריק לחישוב לפי עליית ערך"
              />
              <FieldInput
                id="B_appr"
                label="עליית ערך שנתית משוערת"
                type="pct"
                value={stateB.appr}
                onChange={(val) => setField("appr", val)}
              />
              <FieldInput
                id="B_renovation"
                label="השקעה בשיפוץ ושדרוג"
                type="money"
                value={stateB.renovation}
                onChange={(val) => setField("renovation", val)}
                hint="שמרו קבלות, זה מוריד מס שבח"
              />
              <FieldInput
                id="B_sellBroker"
                label="תיווך במכירה"
                type="pct"
                value={stateB.sellBroker}
                onChange={(val) => setField("sellBroker", val)}
                hint='יתווסף מע"מ'
              />
              <SegmentedField<"1" | "0">
                label="פטורים ממס שבח?"
                value={stateB.exempt ? "1" : "0"}
                options={[
                  ["1", "כן"],
                  ["0", "לא"],
                ]}
                onChange={(val) => setField("exempt", val === "1")}
                hint="רלוונטי רק לדירה יחידה"
              />
              <FieldInput
                id="B_shevahRate"
                label="שיעור מס שבח"
                type="pct"
                value={stateB.shevahRate}
                onChange={(val) => setField("shevahRate", val)}
              />
            </div>

            <ExtraRowsTable
              titleCol="עוד הוצאה במכירה"
              amountCol="סכום ₪"
              rows={stateB.sellExtras}
              onChange={(rows) => setField("sellExtras", rows)}
              onAdd={() =>
                setField("sellExtras", [
                  ...stateB.sellExtras,
                  { id: uid("bsx"), label: "", amount: "" },
                ])
              }
              addLabel="עוד הוצאה"
            />
          </SectionCard>
        </div>

        {/* Sticky Results Sidebar */}
        <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-28">
          <div className="bg-babun-primary text-white rounded-2xl p-5 sm:p-6 shadow-xl">
            <h3 className="font-display font-black text-lg text-babun-accent mb-3.5">
              השורה התחתונה
            </h3>

            {/* 4 Key Metrics */}
            <div className="grid grid-cols-2 gap-2.5 mb-4">
              <div className="bg-white/[0.07] rounded-xl p-3">
                <span className="block text-[11px] text-zinc-400 mb-1">רווח נקי בסוף הדרך</span>
                <strong
                  dir="ltr"
                  className={`text-lg sm:text-xl font-black tabular-nums inline-block ${
                    resultB.profit < 0 ? "text-[#ff8a80]" : "text-babun-accent"
                  }`}
                >
                  {formatCurrency(resultB.profit)}
                </strong>
              </div>
              <div className="bg-white/[0.07] rounded-xl p-3">
                <span className="block text-[11px] text-zinc-400 mb-1">
                  תשואה שנתית על ההון (IRR)
                </span>
                <strong
                  dir="ltr"
                  className="text-lg sm:text-xl font-black tabular-nums text-babun-accent inline-block"
                >
                  {formatPercent(resultB.irr)}
                </strong>
              </div>
              <div className="bg-white/[0.07] rounded-xl p-3">
                <span className="block text-[11px] text-zinc-400 mb-1">הון עצמי בקנייה</span>
                <strong
                  dir="ltr"
                  className="text-lg sm:text-xl font-black tabular-nums text-white inline-block"
                >
                  {formatCurrency(resultB.equity)}
                </strong>
              </div>
              <div className="bg-white/[0.07] rounded-xl p-3">
                <span className="block text-[11px] text-zinc-400 mb-1">
                  תזרים חודשי אחרי משכנתא
                </span>
                <strong
                  dir="ltr"
                  className={`text-lg sm:text-xl font-black tabular-nums inline-block ${
                    resultB.monthlyNet < 0 ? "text-[#ff8a80]" : "text-babun-accent"
                  }`}
                >
                  {formatCurrency(resultB.monthlyNet)}
                </strong>
              </div>
            </div>

            {/* Breakdown */}
            <div>
              <ResultHeading>הקנייה</ResultHeading>
              <ResultRow
                label="מחיר הנכס"
                value={formatCurrency(parseNum(stateB.price))}
              />
              <ResultRow label="מס רכישה" value={formatCurrency(resultB.tax)} />
              <ResultRow
                label='תיווך כולל מע"מ'
                value={formatCurrency(resultB.buyBroker)}
              />
              <ResultRow
                label='עו"ד, יועץ ועוד'
                value={formatCurrency(resultB.buyOther)}
              />
              <ResultRow
                label="עלות כוללת"
                value={formatCurrency(resultB.totalCost)}
                isTotal
              />
              <ResultRow label="אחוז מימון" value={formatPercent(resultB.ltv)} />

              <ResultHeading>כל חודש</ResultHeading>
              <ResultRow label="החזר משכנתא" value={formatCurrency(resultB.firstPay)} />
              <ResultRow
                label="רווח תפעולי חודשי (NOI)"
                value={formatCurrency(resultB.noi / 12)}
              />
              <ResultRow
                label="תשואה ברוטו / נטו"
                value={`${formatPercent(resultB.gross)} / ${formatPercent(resultB.net)}`}
              />
              <ResultRow
                label="ריבית לכל תקופת ההלוואה"
                value={formatCurrency(resultB.totInterest)}
              />

              <ResultHeading>המכירה (חודש {resultB.S})</ResultHeading>
              <ResultRow label="מחיר מכירה" value={formatCurrency(resultB.salePrice)} />
              <ResultRow
                label="תיווך ועלויות מכירה"
                value={formatCurrency(resultB.sellBroker + resultB.sellOther)}
              />
              <ResultRow label="מס שבח" value={formatCurrency(resultB.shevah)} />
              <ResultRow
                label="סגירת יתרת המשכנתא"
                value={formatCurrency(resultB.balAtSale)}
              />

              <ResultHeading>לאורך כל התקופה</ResultHeading>
              <ResultRow
                label="שכירות והכנסות שנכנסו"
                value={formatCurrency(resultB.rentTot)}
              />
              <ResultRow label="הוצאות שוטפות" value={formatCurrency(resultB.opexTot)} />
              <ResultRow label="תשלומים לבנק" value={formatCurrency(resultB.mortTot)} />
              <ResultRow
                label="תשואה כוללת על ההון"
                value={formatPercent(resultB.roi)}
              />
              <ResultRow
                label="תשואה ממוצעת לשנה"
                value={formatPercent(resultB.roiYear)}
              />
              <ResultRow
                label='סה"כ כסף שיצא מהכיס'
                value={formatCurrency(resultB.invested)}
                isTotal
              />
            </div>

            {parseNum(stateB.sellMonths) > 360 && (
              <p className="mt-3 text-xs text-[#ffb4a9] font-medium">
                החישוב מוגבל ל-360 חודשים
              </p>
            )}

            <DealChart debt={resultB.debt} equityLine={resultB.equityLine} />
          </div>

          <SidebarCtaAndDisclaimer />
        </aside>
      </div>
    );
  };

  return (
    <div
      className="bg-[#f4f4f2] min-h-screen font-sans antialiased text-babun-primary text-right"
      dir="rtl"
    >
      {/* Hero Section (Dark header compatible with fixed site Navbar) */}
      <section className="relative bg-babun-primary text-white pt-32 sm:pt-36 md:pt-44 pb-0 overflow-hidden">
        <div className="absolute inset-0 mesh-grid opacity-10 pointer-events-none" />
        <div className="absolute -top-24 left-1/4 w-96 h-96 bg-babun-accent/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8">
            <div className="flex items-center gap-4">
              {/* Signature Reinitz 3-bar mark */}
              <div className="flex flex-col gap-1.5 shrink-0" aria-hidden="true">
                <span className="block w-9 h-2 bg-babun-accent -skew-x-[35deg]" />
                <span className="block w-9 h-2 bg-babun-accent -skew-x-[35deg] mr-2" />
                <span className="block w-9 h-2 bg-babun-accent -skew-x-[35deg] mr-4" />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-display font-black tracking-tight text-white leading-none">
                  בודק העסקה
                </h1>
                <p className="text-babun-accent text-sm sm:text-base font-bold mt-2">
                  מרכז רייניץ לנדל״ן · לראות רחוק. להחליט נכון.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetActive}
              className="self-start md:self-auto inline-flex items-center gap-2 text-xs font-bold text-zinc-300 hover:text-white border border-white/15 hover:border-white/35 px-4 py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw size={14} />
              <span>נקה נתונים</span>
            </button>
          </div>

          {/* 3 Calculator Mode Tabs anchored cleanly to the light workspace */}
          <nav
            className="flex items-stretch gap-1.5 sm:gap-2 overflow-x-auto pt-2"
            aria-label="בחירת סוג מחשבון"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 sm:px-6 py-3.5 text-sm sm:text-base font-display font-extrabold rounded-t-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? "bg-[#f4f4f2] text-babun-primary"
                      : "bg-white/10 text-zinc-300 hover:bg-white/15 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Main Calculator Workspace */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 pt-7 pb-20">
        <p className="text-sm sm:text-base text-zinc-700 leading-relaxed max-w-4xl mb-6">
          {TAB_INTROS[activeTab]}
        </p>

        {activeTab === "A" && renderContractorCalculator("A", stateA, setStateA, resultA)}
        {activeTab === "C" && renderContractorCalculator("C", stateC, setStateC, resultC)}
        {activeTab === "B" && renderInvestCalculator()}
      </section>
    </div>
  );
}
