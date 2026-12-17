import { useCallback, useEffect, useState } from "react";
import type { CatalogPayload, Lang } from "./shared/types";
import { fetchPublicCatalog } from "./lib/api";
import { LandingPage } from "./components/landing/LandingPage";

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = window.localStorage.getItem("qsystore_lang");
    return saved === "en" ? "en" : "zh";
  });

  const [catalog, setCatalog] = useState<CatalogPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    try {
      const payload = await fetchPublicCatalog();
      setCatalog(payload);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load catalog");
    }
  }, []);

  useEffect(() => {
    void loadCatalog();

    let lastFetchAt = Date.now();
    const refreshIfStale = () => {
      if (document.visibilityState === "hidden") return;
      const now = Date.now();
      if (now - lastFetchAt < 15000) return;
      lastFetchAt = now;
      void loadCatalog();
    };

    window.addEventListener("focus", refreshIfStale);
    document.addEventListener("visibilitychange", refreshIfStale);
    return () => {
      window.removeEventListener("focus", refreshIfStale);
      document.removeEventListener("visibilitychange", refreshIfStale);
    };
  }, [loadCatalog]);

  useEffect(() => {
    window.localStorage.setItem("qsystore_lang", lang);
    if (catalog) {
      const name = lang === "zh" ? catalog.settings.site_name_zh : catalog.settings.site_name_en;
      document.title = lang === "zh" ? `xiaoqu的ai小铺 · ${name}` : `xiaoqu's AI Shop · ${name}`;
    }
  }, [lang, catalog]);

  if (error && !catalog) {
    return (
      <div className="min-h-screen bg-[#0C0C0C] text-[#D7E2EA] grid place-items-center p-6">
        <div className="rounded-3xl border border-white/15 bg-white/5 p-7 max-w-md text-center">
          <h2 className="text-lg font-semibold mb-2">xiaoqu的ai小铺</h2>
          <p className="text-sm text-[#D7E2EA]/70 mb-4">{error}</p>
          <button
            type="button"
            className="rounded-full bg-white text-[#0C0C0C] px-5 py-2 text-sm font-semibold cursor-pointer"
            onClick={() => void loadCatalog()}
          >
            {lang === "zh" ? "重新加载" : "Retry"}
          </button>
        </div>
      </div>
    );
  }

  if (!catalog) {
    return (
      <div className="min-h-screen bg-[#0C0C0C] text-[#D7E2EA]/70 grid place-items-center text-sm">
        {lang === "zh" ? "正在加载 xiaoqu的ai小铺..." : "Loading xiaoqu's AI Shop..."}
      </div>
    );
  }

  return <LandingPage catalog={catalog} lang={lang} onChangeLang={setLang} />;
}

export default App;
