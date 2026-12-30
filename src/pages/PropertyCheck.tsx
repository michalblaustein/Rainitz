import { useState } from "react";
import { motion } from "motion/react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { syncLeadToBackend } from "../lib/leadSync";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  Info,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  TrendingUp,
  User,
} from "lucide-react";

const checkItems = [
  {
    text: "בדיקת זכויות ומידע רישומי.",
    icon: FileText,
  },
  {
    text: "בדיקת תכנון ובנייה.",
    icon: Building2,
  },
  {
    text: "סקירת סביבת הנכס והשכונה.",
    icon: MapPin,
  },
  {
    text: "השוואת עסקאות ומחירי שוק.",
    icon: TrendingUp,
  },
  {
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
      setErrorMsg("אנא מלאו שם מלא, מספר טלפון וכתובת מייל.");
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);

    try {
      const messageText = details
        ? `הזמנת בדיקת נכס לפני רכישה (2,100 ₪)\nפרטי הנכס / הערות: ${details}`
        : "הזמנת בדיקת נכס לפני רכישה (2,100 ₪)";

      const firestorePromise = addDoc(collection(db, "consulting_leads"), {
        fullName,
        phone,
        email,
        message: messageText,
        service: "property_check",
        price: 2100,
        status: "new",
        targetEmail: "r0504141516@gmail.com",
        targetEmails: ["r0504141516@gmail.com", "info.rainitz@gmail.com"],
        createdAt: serverTimestamp(),
      }).catch((err) => {
        console.warn("Firestore lead save fallback:", err);
      });

      const backendResult = await syncLeadToBackend({
        name: fullName,
        phone,
        email,
        message: messageText,
        source: "בדיקת נכס",
        tag: "בדיקת נכס - 2,100 ₪",
        details: { service: "property_check", price: "2,100 ₪", notes: details },
      }).catch((err) => {
        console.warn("Backend sync fallback:", err);
        return { success: false, emailSent: false };
      });

      // Only send FormSubmit directly if backend did not already send the styled email (avoids duplicate/ugly blue table email)
      const directEmailPromises = backendResult?.emailSent
        ? []
        : ["r0504141516@gmail.com", "info.rainitz@gmail.com"].map((recipient) =>
            fetch(`https://formsubmit.co/ajax/${recipient}`, {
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
                "תאריך שליחה": new Date().toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" }),
                _template: "box",
              }),
            }).catch((err) => {
              console.warn(`Direct email dispatch fallback (${recipient}):`, err);
            })
          );

      await Promise.race([
        Promise.allSettled([firestorePromise, ...directEmailPromises]),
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
      {/* 1. HERO SECTION — Matches Consulting & Home dark hero */}
      <section className="relative bg-babun-primary text-white pt-44 pb-24 md:pt-56 md:pb-28 overflow-hidden">
        <div className="absolute inset-0 mesh-grid opacity-20 z-0 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-babun-primary via-black/40 to-babun-primary/70 z-[1] pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 md:px-8 relative z-10 text-right">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.05 }}
            className="text-4xl md:text-6xl lg:text-7xl font-display font-black leading-tight text-white mb-6 max-w-4xl tracking-tight"
          >
            לא קונים דירה <br />
            <span className="text-babun-accent font-black">לפני שבודקים אותה.</span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="space-y-4 text-lg md:text-xl text-white/85 max-w-3xl mb-10 leading-relaxed font-light"
          >
            <p>
              מצאתם דירה שאתם שוקלים לרכוש? אל תסתפקו במה שהמתווך מספר ובמה שרואים בביקור בנכס.
            </p>
            <p>
              במרכז רייניץ לנדל&quot;ן תוכלו להזמין בדיקת נכס מקצועית לפני רכישה, שתסייע לכם לקבל תמונה רחבה יותר על הנכס ועל העסקה.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="flex flex-wrap items-center gap-4"
          >
            <button
              type="button"
              onClick={scrollToOrder}
              className="bg-babun-accent hover:bg-white text-babun-primary px-10 py-5 rounded-[100px] font-bold text-lg md:text-xl shadow-xl hover:shadow-babun-accent/25 transition-all duration-300 transform hover:-translate-y-0.5 flex items-center gap-3 cursor-pointer"
            >
              <span>להזמנת בדיקת נכס</span>
              <ArrowLeft size={20} className="stroke-[2.5px]" />
            </button>

            <div className="px-6 py-4 rounded-[100px] border border-white/20 bg-white/5 text-white text-base md:text-lg font-bold">
              עלות השירות: <span className="text-babun-accent font-black">2,100 ₪</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. WHAT THE CHECK INCLUDES — Matches Consulting card grid */}
      <section className="py-24 bg-gray-100 border-y border-babun-primary/5">
        <div className="max-w-6xl mx-auto px-4 md:px-8">
          <div className="text-right mb-14">
            <h2 className="text-3xl md:text-5xl font-display font-black text-babun-primary tracking-tight">
              הבדיקה כוללת:
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {checkItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.text}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.06, duration: 0.4 }}
                  className="bg-white p-8 md:p-10 rounded-babun-lg border border-babun-primary/5 hover:border-babun-accent transition-all duration-300 shadow-sm hover:shadow-md flex flex-col justify-start"
                >
                  <div className="w-12 h-12 bg-babun-primary text-babun-accent rounded-full flex items-center justify-center mb-6 shrink-0">
                    <Icon size={22} strokeWidth={2.2} />
                  </div>
                  <p className="text-xl font-display font-bold text-babun-primary leading-snug">
                    {item.text}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. ORDER FORM SECTION — Matches Consulting yellow booking band */}
      <section id="order-section" className="py-24 bg-babun-accent relative scroll-mt-28 w-full overflow-hidden">
        <div className="absolute inset-0 mesh-grid opacity-10 z-0 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Right Side: Pricing & Headline */}
            <div className="lg:col-span-5 text-right flex flex-col justify-start space-y-6">
              <div className="text-3xl md:text-4xl lg:text-5xl font-display font-black text-babun-primary leading-tight">
                עלות השירות: 2,100 ₪.
              </div>

              <p className="text-xl md:text-2xl font-display font-bold text-babun-primary leading-snug">
                אל תכניסו את עצמכם לעסקה לפני שבדקתם אותה.
              </p>

              <p className="text-babun-primary/80 font-medium text-base md:text-lg leading-relaxed">
                להזמנת בדיקת נכס, השאירו פרטים ונחזור אליכם.
              </p>
            </div>

            {/* Left Side: White Form Card */}
            <div className="lg:col-span-7">
              <div className="bg-white text-babun-primary rounded-babun-xl shadow-2xl border border-babun-primary/10 p-6 md:p-10">
                {isSuccess ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center py-10 space-y-4"
                  >
                    <CheckCircle2 size={56} className="text-babun-primary mx-auto" />
                    <h3 className="text-2xl md:text-3xl font-display font-black text-babun-primary">
                      הפנייה התקבלה בהצלחה!
                    </h3>
                    <p className="text-babun-primary/75 text-base md:text-lg max-w-md mx-auto leading-relaxed font-light">
                      תודה שהשארתם פרטים להזמנת בדיקת נכס. נחזור אליכם בהקדם.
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
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {errorMsg && (
                      <div className="bg-red-500/15 border border-red-500/30 text-red-900 p-4 rounded-babun-md text-sm text-right font-medium flex items-center gap-2.5">
                        <AlertCircle size={18} className="shrink-0" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Full Name */}
                      <div className="space-y-2">
                        <label htmlFor="pc-fullName" className="block text-sm font-bold text-babun-primary text-right">
                          שם מלא <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="pc-fullName"
                            name="fullName"
                            type="text"
                            required
                            value={formData.fullName}
                            onChange={handleChange}
                            placeholder="ישראל ישראלי"
                            className="w-full bg-neutral-50 hover:bg-neutral-100 focus:bg-white text-babun-primary border border-babun-primary/15 focus:border-babun-primary rounded-babun-md px-12 py-4 text-right outline-none transition-all duration-300 font-medium placeholder-babun-primary/40"
                          />
                          <User size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-babun-primary/50 pointer-events-none" />
                        </div>
                      </div>

                      {/* Phone */}
                      <div className="space-y-2">
                        <label htmlFor="pc-phone" className="block text-sm font-bold text-babun-primary text-right">
                          מספר טלפון <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="pc-phone"
                            name="phone"
                            type="tel"
                            required
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="050-0000000"
                            className="w-full bg-neutral-50 hover:bg-neutral-100 focus:bg-white text-babun-primary border border-babun-primary/15 focus:border-babun-primary rounded-babun-md px-12 py-4 text-right outline-none transition-all duration-300 font-medium placeholder-babun-primary/40"
                          />
                          <Phone size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-babun-primary/50 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    {/* Email */}
                    <div className="space-y-2">
                      <label htmlFor="pc-email" className="block text-sm font-bold text-babun-primary text-right">
                        כתובת מייל <span className="text-red-600">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id="pc-email"
                          name="email"
                          type="email"
                          required
                          value={formData.email}
                          onChange={handleChange}
                          placeholder="yourname@gmail.com"
                          className="w-full bg-neutral-50 hover:bg-neutral-100 focus:bg-white text-babun-primary border border-babun-primary/15 focus:border-babun-primary rounded-babun-md px-12 py-4 text-left outline-none transition-all duration-300 font-medium placeholder-babun-primary/40"
                        />
                        <Mail size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-babun-primary/50 pointer-events-none" />
                      </div>
                    </div>

                    {/* Details */}
                    <div className="space-y-2">
                      <label htmlFor="pc-details" className="block text-sm font-bold text-babun-primary text-right">
                        פרטי הנכס / הערות <span className="text-babun-primary/70 font-light">(אופציונלי)</span>
                      </label>
                      <div className="relative">
                        <textarea
                          id="pc-details"
                          name="details"
                          rows={3}
                          value={formData.details}
                          onChange={handleChange}
                          placeholder="למשל: עיר, שכונה, כתובת או כל פרט שחשוב שנכיר..."
                          className="w-full bg-neutral-50 hover:bg-neutral-100 focus:bg-white text-babun-primary border border-babun-primary/15 focus:border-babun-primary rounded-babun-md px-12 py-4 text-right outline-none transition-all duration-300 resize-none font-medium placeholder-babun-primary/40"
                        />
                        <MessageSquare size={18} className="absolute right-4 top-4 text-babun-primary/50 pointer-events-none" />
                      </div>
                    </div>

                    {/* Submit Button */}
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-babun-primary hover:bg-babun-primary/95 disabled:opacity-60 text-white font-bold py-5 px-8 rounded-[100px] transition-all duration-300 flex items-center justify-center gap-3 shadow-lg cursor-pointer text-lg"
                      >
                        {isSubmitting ? (
                          <>
                            <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                            <span>שולח פרטים...</span>
                          </>
                        ) : (
                          <>
                            <span>שליחת פרטים להזמנת בדיקה</span>
                            <ArrowLeft size={20} />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. DISCLAIMER */}
      <section className="py-10 bg-white border-t border-babun-primary/5">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="bg-gray-50 border border-babun-primary/10 rounded-babun-md p-5 flex items-start gap-3 text-right">
            <Info size={18} className="text-babun-primary/50 shrink-0 mt-0.5" />
            <p className="text-sm text-babun-primary/70 leading-relaxed font-normal">
              הבדיקה כוללת הערכת שווי כלכלית על בסיס נתוני שוק ועסקאות השוואה, אך אינה מהווה שומת מקרקעין.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
