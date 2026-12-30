import { useState } from "react";
import { motion } from "motion/react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { syncLeadToBackend } from "../lib/leadSync";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  Info,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  ShieldAlert,
  TrendingUp,
  User,
  AlertCircle,
} from "lucide-react";

const checkItems = [
  {
    num: "01",
    text: "בדיקת זכויות ומידע רישומי.",
    icon: FileText,
  },
  {
    num: "02",
    text: "בדיקת תכנון ובנייה.",
    icon: Building2,
  },
  {
    num: "03",
    text: "סקירת סביבת הנכס והשכונה.",
    icon: MapPin,
  },
  {
    num: "04",
    text: "השוואת עסקאות ומחירי שוק.",
    icon: TrendingUp,
  },
  {
    num: "05",
    text: "איתור סימני אזהרה וסיכונים אפשריים.",
    icon: ShieldAlert,
  },
];

export default function PropertyCheck() {
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    details: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const scrollToOrder = () => {
    document.getElementById("order-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = formData.fullName.trim();
    const phone = formData.phone.trim();
    const email = formData.email.trim();
    const details = formData.details.trim();

    if (!fullName || !phone || !email) {
      setErrorMsg("אנא מלאו שם מלא, מספר טלפון וכתובת אימייל.");
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);

    try {
      const messageText = details
        ? `הזמנת בדיקת נכס לפני רכישה (2,100 ₪)\nפרטי הנכס / הערות: ${details}`
        : "הזמנת בדיקת נכס לפני רכישה (2,100 ₪)";

      const directEmailPromise = fetch("https://formsubmit.co/ajax/r0504141516@gmail.com", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          _subject: `הזמנת בדיקת נכס חדשה - ${fullName}`,
          "שם מלא": fullName,
          "טלפון": phone,
          "אימייל": email,
          "פרטי הנכס / הערות": details || "לא צוין",
          "שירות": "בדיקת נכס לפני רכישה (2,100 ₪)",
          "תאריך שליחה": new Date().toLocaleString("he-IL"),
          _template: "table",
        }),
      }).catch((err) => {
        console.warn("Direct email dispatch fallback:", err);
      });

      const firestorePromise = addDoc(collection(db, "consulting_leads"), {
        fullName,
        phone,
        email,
        message: messageText,
        service: "property_check",
        price: 2100,
        status: "new",
        targetEmail: "r0504141516@gmail.com",
        createdAt: serverTimestamp(),
      }).catch((err) => {
        console.warn("Firestore lead save fallback:", err);
      });

      const backendPromise = syncLeadToBackend({
        name: fullName,
        phone,
        email,
        message: messageText,
        source: "בדיקת הנכס",
        tag: "בדיקת נכס - 2,100 ₪",
        details: { service: "property_check", price: "2,100 ₪", notes: details },
      }).catch((err) => {
        console.warn("Backend sync fallback:", err);
      });

      await Promise.race([
        Promise.allSettled([directEmailPromise, firestorePromise, backendPromise]),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);

      setIsSuccess(true);
      setFormData({ fullName: "", phone: "", email: "", details: "" });
    } catch (err) {
      console.error("Failed to submit property check request:", err);
      setErrorMsg("אירעה שגיאה בשליחת הפרטים. אנא נסו שוב או צרו קשר בטלפון 050-4141516.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-babun-light min-h-screen text-right font-sans antialiased selection:bg-babun-accent selection:text-babun-primary" dir="rtl">
      {/* HERO SECTION */}
      <section className="relative bg-black text-white pt-36 sm:pt-44 pb-20 sm:pb-28 overflow-hidden">
        <div className="absolute inset-0 mesh-grid opacity-30 z-0 pointer-events-none" />
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-babun-accent/15 rounded-full blur-[120px] pointer-events-none z-0" />

        <div className="max-w-5xl mx-auto px-4 md:px-8 relative z-10 text-right">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="font-display font-black text-4xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.08] tracking-tighter text-white mb-8">
              לא קונים דירה{" "}
              <span className="text-babun-accent font-black">לפני שבודקים אותה.</span>
            </h1>

            <div className="space-y-4 text-lg sm:text-xl md:text-2xl text-white/85 font-light leading-relaxed max-w-3xl mb-10">
              <p>
                מצאתם דירה שאתם שוקלים לרכוש? אל תסתפקו במה שהמתווך מספר ובמה שרואים בביקור בנכס.
              </p>
              <p>
                במרכז רייניץ לנדל&quot;ן תוכלו להזמין בדיקת נכס מקצועית לפני רכישה, שתסייע לכם לקבל תמונה רחבה יותר על הנכס ועל העסקה.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <button
                type="button"
                onClick={scrollToOrder}
                className="bg-babun-accent hover:bg-babun-accent/90 text-babun-primary font-display font-black text-lg md:text-xl px-10 py-4 rounded-babun-full shadow-lg shadow-babun-accent/20 transition-all duration-300 hover:scale-105 active:scale-95 flex items-center gap-3 cursor-pointer"
              >
                <span>להזמנת בדיקת נכס</span>
                <ArrowLeft size={20} />
              </button>

              <div className="flex items-baseline gap-2.5 px-5 py-3 border border-white/15 bg-white/5 rounded-babun-full">
                <span className="text-sm text-white/70 font-medium">עלות השירות:</span>
                <span className="text-xl md:text-2xl font-display font-black text-babun-accent">2,100 ₪</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* WHAT THE CHECK INCLUDES */}
      <section className="py-20 sm:py-28 bg-white border-b border-babun-primary/5">
        <div className="max-w-5xl mx-auto px-4 md:px-8">
          <div className="mb-14 text-right">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-black text-babun-primary tracking-tighter leading-tight">
              הבדיקה כוללת:
            </h2>
            <div className="w-20 h-1.5 bg-babun-accent mt-5" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {checkItems.map((item, idx) => {
              const Icon = item.icon;
              const isLast = idx === checkItems.length - 1;
              return (
                <motion.div
                  key={item.num}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.06, duration: 0.4 }}
                  className={`group bg-babun-light border border-babun-primary/10 hover:border-babun-primary p-7 sm:p-8 rounded-2xl flex items-center gap-5 transition-all duration-300 ${
                    isLast ? "md:col-span-2" : ""
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-babun-accent text-babun-primary flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105">
                    <Icon size={24} strokeWidth={2.2} />
                  </div>
                  <div className="flex-1 text-right">
                    <p className="text-xl sm:text-2xl font-display font-bold text-babun-primary leading-snug">
                      {item.text}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRICE & KEY MESSAGE BAND */}
      <section className="py-16 sm:py-20 bg-babun-accent text-babun-primary">
        <div className="max-w-5xl mx-auto px-4 md:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-3 text-right">
            <div className="text-2xl sm:text-3xl md:text-4xl font-display font-black leading-tight">
              עלות השירות: 2,100 ₪.
            </div>
            <p className="text-lg sm:text-xl md:text-2xl font-bold text-babun-primary/85 leading-relaxed">
              אל תכניסו את עצמכם לעסקה לפני שבדקתם אותה.
            </p>
          </div>

          <button
            type="button"
            onClick={scrollToOrder}
            className="bg-babun-primary hover:bg-black text-white font-display font-black text-lg px-9 py-4 rounded-babun-full shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 flex items-center gap-3 shrink-0 cursor-pointer"
          >
            <span>להזמנת הבדיקה</span>
            <ArrowLeft size={20} />
          </button>
        </div>
      </section>

      {/* ORDER FORM SECTION */}
      <section id="order-section" className="py-20 sm:py-28 bg-babun-light scroll-mt-24">
        <div className="max-w-3xl mx-auto px-4 md:px-8">
          <div className="bg-white border border-babun-primary/10 rounded-3xl p-8 sm:p-12 shadow-xl">
            <div className="text-right mb-10">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-black text-babun-primary leading-tight">
                להזמנת בדיקת נכס, השאירו פרטים ונחזור אליכם.
              </h2>
            </div>

            {isSuccess ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-10 space-y-4 bg-emerald-50 border border-emerald-200 rounded-2xl px-6"
              >
                <CheckCircle2 size={56} className="text-emerald-600 mx-auto" />
                <h3 className="text-2xl sm:text-3xl font-display font-black text-babun-primary">
                  הפנייה התקבלה בהצלחה!
                </h3>
                <p className="text-babun-primary/75 text-base sm:text-lg max-w-md mx-auto leading-relaxed">
                  תודה שהשארתם פרטים להזמנת בדיקת נכס. נחזור אליכם בהקדם עם כל הפרטים להמשך.
                </p>
                <button
                  type="button"
                  onClick={() => setIsSuccess(false)}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-babun-primary underline underline-offset-4 hover:text-babun-primary/70 cursor-pointer"
                >
                  שליחת פנייה נוספת
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {errorMsg && (
                  <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm font-bold">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="pc-fullName" className="block text-sm font-bold text-babun-primary mb-2">
                      שם מלא *
                    </label>
                    <div className="relative">
                      <User size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-babun-primary/40" />
                      <input
                        id="pc-fullName"
                        name="fullName"
                        type="text"
                        required
                        value={formData.fullName}
                        onChange={handleChange}
                        placeholder="הזינו שם מלא"
                        className="w-full h-13 pr-11 pl-4 bg-babun-light border border-babun-primary/15 rounded-xl text-babun-primary placeholder:text-babun-primary/35 focus:outline-none focus:border-babun-primary focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="pc-phone" className="block text-sm font-bold text-babun-primary mb-2">
                      מספר טלפון *
                    </label>
                    <div className="relative">
                      <Phone size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-babun-primary/40" />
                      <input
                        id="pc-phone"
                        name="phone"
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="050-0000000"
                        className="w-full h-13 pr-11 pl-4 bg-babun-light border border-babun-primary/15 rounded-xl text-babun-primary placeholder:text-babun-primary/35 focus:outline-none focus:border-babun-primary focus:bg-white transition-colors"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="pc-email" className="block text-sm font-bold text-babun-primary mb-2">
                    כתובת אימייל *
                  </label>
                  <div className="relative">
                    <Mail size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-babun-primary/40" />
                    <input
                      id="pc-email"
                      name="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="name@example.com"
                      className="w-full h-13 pr-11 pl-4 bg-babun-light border border-babun-primary/15 rounded-xl text-babun-primary placeholder:text-babun-primary/35 focus:outline-none focus:border-babun-primary focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="pc-details" className="block text-sm font-bold text-babun-primary mb-2">
                    עיר / כתובת הנכס או הערות (אופציונלי)
                  </label>
                  <div className="relative">
                    <MessageSquare size={18} className="absolute right-4 top-4 text-babun-primary/40" />
                    <textarea
                      id="pc-details"
                      name="details"
                      rows={4}
                      value={formData.details}
                      onChange={handleChange}
                      placeholder="ספרו לנו בקצרה על הדירה שאתם בודקים..."
                      className="w-full py-3.5 pr-11 pl-4 bg-babun-light border border-babun-primary/15 rounded-xl text-babun-primary placeholder:text-babun-primary/35 focus:outline-none focus:border-babun-primary focus:bg-white transition-colors resize-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-14 bg-babun-primary hover:bg-black disabled:opacity-60 text-white font-display font-black text-lg rounded-xl shadow-lg transition-all duration-300 flex items-center justify-center gap-3 cursor-pointer"
                >
                  <span>{isSubmitting ? "שולח פרטים..." : "שליחת פרטים להזמנת בדיקה"}</span>
                  {!isSubmitting && <Send size={18} className="rotate-180" />}
                </button>
              </form>
            )}
          </div>

          {/* LEGAL DISCLAIMER */}
          <div className="mt-8 bg-white/70 border border-babun-primary/10 rounded-2xl p-5 flex items-start gap-3 text-right">
            <Info size={18} className="text-babun-primary/50 shrink-0 mt-0.5" />
            <p className="text-sm text-babun-primary/70 leading-relaxed">
              הבדיקה כוללת הערכת שווי כלכלית על בסיס נתוני שוק ועסקאות השוואה, אך אינה מהווה שומת מקרקעין.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
