import React from "react";
import { ArrowDown, Globe, ShieldAlert } from "lucide-react";
import type { CatalogPayload, Lang, Product } from "../../shared/types";
import { MESSAGES } from "../../lib/i18n";
import { resolveAssetUrl } from "../../lib/assets";
import { EntityIcon } from "../../lib/icons";
import { FadeIn } from "./FadeIn";
import { Magnet } from "./Magnet";
import { ContactButton } from "./ContactButton";

interface HeroSectionProps {
  catalog: CatalogPayload;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onSelectProduct: (product: Product) => void;
  onOpenContact: (productName?: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  catalog,
  lang,
  onChangeLang,
  onSelectProduct,
  onOpenContact,
}) => {
  const { settings, products, categories } = catalog;
  const t = MESSAGES[lang];
  const featured = products[0] ?? null;
  const featuredCat = featured
    ? categories.find((c) => c.id === featured.category_id)
    : undefined;

  const siteName = lang === "zh" ? settings.site_name_zh : settings.site_name_en;
  const notice = lang === "zh" ? settings.notice_zh : settings.notice_en;

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const formatPrice = (price: number) =>
    `${settings.currency_symbol}${price.toLocaleString("en-US", {
      minimumFractionDigits: price % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <section
      className="relative min-h-screen flex flex-col justify-between bg-[#0C0C0C]"
      style={{ overflowX: "clip" }}
    >
      {/* Ambient Liquid Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(86, 130, 255, 0.14), transparent 52%), radial-gradient(circle at 20% 80%, rgba(182, 0, 168, 0.12), transparent 44%)",
        }}
      />

      {/* Top Navigation */}
      <FadeIn delay={0} y={-20} as="header" className="relative z-30">
        <nav className="flex justify-between items-center gap-4 px-6 md:px-10 pt-6 md:pt-8">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center overflow-hidden shrink-0">
              <EntityIcon value={settings.site_icon_url || settings.site_icon} size={20} />
            </div>
            <span className="text-[#D7E2EA] font-semibold tracking-wide text-sm md:text-base truncate">
              {siteName}
            </span>
          </div>

          <div className="flex items-center gap-5 md:gap-8">
            <a
              href="#marquee"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("marquee");
              }}
              className="hidden sm:inline text-[#D7E2EA] font-medium uppercase tracking-wider text-xs md:text-sm hover:opacity-70 transition-opacity no-underline"
            >
              {lang === "zh" ? "商品画廊" : "Gallery"}
            </a>
            <a
              href="#runway"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("runway");
              }}
              className="text-[#D7E2EA] font-medium uppercase tracking-wider text-xs md:text-sm hover:opacity-70 transition-opacity no-underline"
            >
              {lang === "zh" ? "3D 橱窗" : "Runway"}
            </a>
            <button
              type="button"
              onClick={() => onOpenContact(undefined)}
              className="text-[#D7E2EA] font-medium uppercase tracking-wider text-xs md:text-sm hover:opacity-70 transition-opacity bg-transparent border-0 cursor-pointer"
            >
              {lang === "zh" ? "私人联系" : "Contact"}
            </button>
            <button
              type="button"
              onClick={() => onChangeLang(lang === "zh" ? "en" : "zh")}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/5 px-3 py-1.5 text-xs text-[#D7E2EA] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Globe size={13} />
              <span>{lang === "zh" ? "EN" : "中文"}</span>
            </button>
          </div>
        </nav>
      </FadeIn>

      {/* Massive Gradient Title + Centered Magnetic Product Showcase */}
      <div className="relative flex-1 flex flex-col items-center justify-center px-5 md:px-10 py-6 z-10">
        <div className="overflow-hidden w-full">
          <FadeIn delay={0.12} y={36}>
            <h1
              className="hero-heading font-black uppercase tracking-tight leading-none text-center select-none"
              style={{ fontSize: "clamp(2.8rem, 11vw, 136px)" }}
            >
              {lang === "zh" ? "xiaoqu的ai小铺" : "xiaoqu's AI Shop"}
            </h1>
          </FadeIn>
        </div>

        {featured && (
          <div className="mt-4 sm:mt-2 z-20">
            <FadeIn delay={0.3} y={24}>
              <Magnet
                padding={150}
                strength={3}
                activeTransition="transform 0.3s ease-out"
                inactiveTransition="transform 0.6s ease-in-out"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(featured)}
                  className="group w-[290px] sm:w-[350px] md:w-[400px] rounded-[30px] border border-white/25 bg-white/[0.08] backdrop-blur-2xl p-5 text-left cursor-pointer shadow-[0_28px_70px_-20px_rgba(0,0,0,0.85)] hover:border-white/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className={`status-badge status-${featured.status}`}>
                      {t.statuses[featured.status]}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white">
                      <EntityIcon value={featured.icon} size={20} />
                    </div>
                  </div>

                  <div className="w-full aspect-[4/3] rounded-2xl bg-white/95 overflow-hidden flex items-center justify-center p-3">
                    {featured.cover_image ? (
                      <img
                        src={resolveAssetUrl(featured.cover_image)}
                        alt={lang === "zh" ? featured.name_zh : featured.name_en}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <EntityIcon value={featured.icon} size={72} />
                    )}
                  </div>

                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      {featuredCat && (
                        <div className="text-[11px] uppercase tracking-widest text-[#BBCCD7]/75">
                          {lang === "zh" ? featuredCat.name_zh : featuredCat.name_en}
                        </div>
                      )}
                      <div className="text-base sm:text-lg font-semibold text-white truncate">
                        {lang === "zh" ? featured.name_zh : featured.name_en}
                      </div>
                    </div>
                    <span className="tabular-nums text-xl sm:text-2xl font-bold text-white shrink-0">
                      {formatPrice(featured.price)}
                    </span>
                  </div>
                </button>
              </Magnet>
            </FadeIn>
          </div>
        )}
      </div>

      {/* Bottom Bar */}
      <div className="relative z-20 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-5 px-6 md:px-10 pb-7 sm:pb-9">
        <FadeIn delay={0.42} y={20}>
          <div className="max-w-md flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200 leading-relaxed">
            <ShieldAlert size={17} className="shrink-0 mt-0.5 text-amber-300" />
            <span>{notice}</span>
          </div>
        </FadeIn>

        <FadeIn delay={0.5} y={20}>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => scrollTo("runway")}
              className="inline-flex items-center gap-2 rounded-full border border-[#D7E2EA]/40 bg-white/5 px-5 py-3 text-xs sm:text-sm font-medium uppercase tracking-wider text-[#D7E2EA] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <span>{lang === "zh" ? "浏览 3D 商品环" : "Explore 3D Runway"}</span>
              <ArrowDown size={15} />
            </button>
            <ContactButton
              onClick={() => onOpenContact(undefined)}
              label={lang === "zh" ? "联系私人购买" : "Contact Me"}
            />
          </div>
        </FadeIn>
      </div>
    </section>
  );
};
