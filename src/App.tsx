import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { Suspense, lazy, useEffect } from "react";
import { MessageCircle } from "lucide-react";
import Navbar from "./components/common/Navbar";
import Footer from "./components/common/Footer";

// Lazy load pages for performance
const Home = lazy(() => import("./pages/Home"));
const About = lazy(() => import("./pages/About"));
import Consulting from "./pages/Consulting";
const Contact = lazy(() => import("./pages/Contact"));
const Calculators = lazy(() => import("./pages/Calculators"));
const Courses = lazy(() => import("./pages/Courses"));
const Book = lazy(() => import("./pages/Book"));
const Articles = lazy(() => import("./pages/Articles"));
const PinuyBinuyLP = lazy(() => import("./pages/PinuyBinuyLP"));
const Scheduler = lazy(() => import("./pages/Scheduler"));
const DatabaseViewer = lazy(() => import("./pages/DatabaseViewer"));

function ScrollAndAnalyticsTracker() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    const isBooking =
      hash === "#booking-section" ||
      search.includes("book") ||
      pathname === "/booking" ||
      pathname === "/book-meeting";

    if (isBooking) {
      const doScroll = () => {
        const el = document.getElementById("booking-section");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          const firstInput = el.querySelector("input") as HTMLInputElement | null;
          if (firstInput && document.activeElement !== firstInput) {
            firstInput.focus();
          }
          return true;
        }
        return false;
      };

      doScroll();
      const t1 = setTimeout(doScroll, 100);
      const t2 = setTimeout(doScroll, 350);
      const t3 = setTimeout(doScroll, 800);
      const t4 = setTimeout(doScroll, 1500);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(t4);
      };
    } else if (hash) {
      setTimeout(() => {
        const id = hash.replace("#", "");
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
        }
      }, 150);
    } else {
      window.scrollTo(0, 0);
    }

    const siteName = 'יעקב רייניץ - נדל"ן וכלכלה נבונה';
    const titleMap: Record<string, string> = {
      "/": siteName,
      "/courses": `קורסים והכשרות נדל"ן | ${siteName}`,
      "/consulting": `פגישת ייעוץ אישית | ${siteName}`,
      "/book": `הספר "שליש בקרקע" | ${siteName}`,
      "/calculators": `מחשבוני נדל"ן וכלכלה | ${siteName}`,
      "/articles": `מאמרים וכתבות | ${siteName}`,
      "/weekly": `הטור השבועי | ${siteName}`,
      "/podcasts": `פודקאסטים נדל"ן | ${siteName}`,
      "/about": `אודות | ${siteName}`,
      "/contact": `צור קשר | ${siteName}`,
      "/pinuy-binuy": `פינוי בינוי | ${siteName}`,
      "/scheduler": `תיאום פגישה | ${siteName}`,
      "/database": `ניהול מסד נתונים | ${siteName}`,
      "/admin": `ניהול מאמרים ופודקאסטים | ${siteName}`,
      "/admin/articles": `ניהול מאמרים ופודקאסטים | ${siteName}`,
    };

    document.title = titleMap[pathname] || siteName;

    // Track pageview on route change in Google Analytics (SPA support)
    if (typeof (window as any).gtag === "function") {
      const pagePath = pathname + search;
      (window as any).gtag("event", "page_view", {
        page_path: pagePath,
        page_location: window.location.href,
        page_title: document.title,
      });
      (window as any).gtag("config", "G-94L6RJTJJE", {
        page_path: pagePath,
        page_title: document.title,
      });
    }
  }, [pathname, search]);

  return null;
}

function AppContent() {
  const location = useLocation();
  const isLandingPage = location.pathname === "/pinuy-binuy" || location.pathname === "/pinuy-binuy/";

  // Auto-sync articles between local cache and server in the background
  useEffect(() => {
    try {
      fetch("/api/articles")
        .then((res) => {
          if (!res.ok) return [];
          const ct = res.headers.get("content-type") || "";
          if (!ct.includes("application/json")) return [];
          return res.json();
        })
        .then((serverData) => {
          if (!Array.isArray(serverData) || serverData.length === 0) return;
          
          let localList: any[] = [];
          try {
            const cached = localStorage.getItem("babun_articles_cache");
            if (cached) localList = JSON.parse(cached);
          } catch (e) {}

          const serverIds = new Set(serverData.map((s: any) => s.id));
          const missingOnServer = (Array.isArray(localList) ? localList : []).filter((l: any) => !serverIds.has(l.id));

          if (missingOnServer.length > 0) {
            // Push any local articles to server
            const combined = [...serverData, ...missingOnServer].map((a: any) => {
              const { _source, ...rest } = a;
              return rest;
            });
            localStorage.setItem("babun_articles_cache", JSON.stringify(combined));
            window.dispatchEvent(new CustomEvent("articles_updated", { detail: combined }));
            fetch("/api/articles/sync", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(combined),
            }).catch(() => {});
          } else if (serverData.length > (localList?.length || 0)) {
            // Server has more/newer articles - update local cache immediately!
            localStorage.setItem("babun_articles_cache", JSON.stringify(serverData));
            window.dispatchEvent(new CustomEvent("articles_updated", { detail: serverData }));
          }
        })
        .catch(() => {});
    } catch (e) {}
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-babun-light selection:bg-babun-accent selection:text-babun-primary font-sans antialiased" dir="rtl">
      {!isLandingPage && <Navbar />}
      <main className="flex-grow">
        <Suspense fallback={
          <div className="h-screen w-full flex items-center justify-center bg-babun-light font-display">
             <div className="text-babun-primary animate-pulse tracking-[0.3em] uppercase font-black text-center">
               מרכז רייניץ <br />
               <span className="text-babun-accent">Loading...</span>
             </div>
          </div>
        }>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/consulting" element={<Consulting />} />
            <Route path="/booking" element={<Consulting />} />
            <Route path="/book-meeting" element={<Consulting />} />
            <Route path="/book" element={<Book />} />
            <Route path="/calculators" element={<Calculators />} />
            <Route path="/articles" element={<Articles />} />
            <Route path="/weekly" element={<Articles />} />
            <Route path="/podcasts" element={<Articles />} />
            <Route path="/articles/:id" element={<Articles />} />
            <Route path="/article/:id" element={<Articles />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/pinuy-binuy" element={<PinuyBinuyLP />} />
            <Route path="/scheduler" element={<Scheduler />} />
            <Route path="/database" element={<DatabaseViewer />} />
            <Route path="/admin" element={<Articles />} />
            <Route path="/admin/articles" element={<Articles />} />
          </Routes>
        </Suspense>
      </main>
      {!isLandingPage && <Footer />}

      {/* Floating WhatsApp Button */}
      <a 
        href="https://chat.whatsapp.com/C2tWdG3sQ6r0UcqN9tgetQ?m" 
        target="_blank" 
        rel="noopener noreferrer"
        className="fixed bottom-8 left-8 z-50 w-16 h-16 bg-[#25D366] text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform duration-300 group"
        title="הצטרפו לקבוצת הווצאפ שלנו"
      >
        <MessageCircle size={32} />
        <span className="absolute right-full mr-4 bg-babun-primary text-white px-4 py-2 text-[10px] font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-babun-sm uppercase tracking-widest">
          הצטרפו לקהילה
        </span>
      </a>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <ScrollAndAnalyticsTracker />
      <AppContent />
    </Router>
  );
}
