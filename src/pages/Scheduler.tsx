import { useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { CheckCircle2, Phone, Mail, ArrowRight } from "lucide-react";

export default function Scheduler() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div
      className="min-h-screen bg-neutral-950 text-white font-sans selection:bg-babun-accent selection:text-babun-primary pt-36 md:pt-48 pb-20 px-4 md:px-8 w-full flex flex-col items-center justify-center relative overflow-hidden"
      dir="rtl"
    >
      {/* Background Accent Glow */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-babun-accent/10 rounded-full blur-[180px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-2xl relative z-10 text-center bg-neutral-900/90 border border-white/10 rounded-2xl p-8 sm:p-12 shadow-2xl space-y-6"
      >
        <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
          <CheckCircle2 size={32} />
        </div>

        <div className="space-y-3">
          <p className="text-sm font-bold text-emerald-400">
            התשלום נקלט בהצלחה
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-black text-white tracking-tight leading-tight">
            יצרו אתכם קשר לקביעת מועד לפגישה
          </h1>
          <p className="text-base sm:text-lg text-neutral-300 font-light leading-relaxed max-w-xl mx-auto">
            תודה רבה! פרטיכם והתשלום התקבלו בהצלחה במרכז רייניץ. ניצור אתכם קשר בהקדם לתיאום מועד נוח לפגישת הייעוץ האישית עם יעקב רייניץ.
          </p>
        </div>

        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-neutral-300">
          <a
            href="tel:050-4141516"
            className="inline-flex items-center gap-2 hover:text-babun-accent transition-colors"
          >
            <Phone size={15} className="text-babun-accent" />
            <span dir="ltr">050-4141516</span>
          </a>
          <span className="hidden sm:inline text-white/20">•</span>
          <a
            href="mailto:r0504141516@gmail.com"
            className="inline-flex items-center gap-2 hover:text-babun-accent transition-colors"
          >
            <Mail size={15} className="text-babun-accent" />
            <span>r0504141516@gmail.com</span>
          </a>
        </div>

        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 bg-babun-accent hover:bg-white text-babun-primary font-display font-bold text-sm px-8 py-3.5 rounded-full transition-colors shadow-lg"
          >
            <ArrowRight size={16} />
            <span>חזרה לעמוד הבית</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
