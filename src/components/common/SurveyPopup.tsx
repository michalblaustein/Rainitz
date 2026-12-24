import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";

const POPUP_DELAY_MS = 10000;
const SURVEY_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSemkS3s0NR5aiXnoKUPCJqKXor5Q9SZAiGVjk0bDfhCENCMaw/viewform";
const POPUP_IMAGE_SRC = "/assets/aistudio/image_2f0145fa.png";

export default function SurveyPopup() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsOpen(true);
    }, POPUP_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleClose = () => {
    setIsOpen(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={handleClose}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="השתתפות בסקר השנתי לשנת 2027"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-[min(92vw,540px)] max-h-[88vh] rounded-2xl overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="סגירת חלון"
              className="absolute top-3 left-3 z-10 w-9 h-9 rounded-full bg-black/85 hover:bg-black text-white flex items-center justify-center shadow-lg border border-white/25 transition-transform duration-200 hover:scale-105 cursor-pointer"
            >
              <X size={20} strokeWidth={2.5} />
            </button>

            <a
              href={SURVEY_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleClose}
              className="block leading-none cursor-pointer"
            >
              <img
                src={POPUP_IMAGE_SRC}
                alt="פגישת ייעוץ נדל״ן במתנה עם יעקב רייניץ - להשתתפות בסקר השנתי לשנת 2027"
                className="block w-full h-auto max-h-[88vh] object-contain"
              />
            </a>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
