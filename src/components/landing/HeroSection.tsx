import React from "react";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUpRight, Globe, ShieldAlert, Sparkles } from "lucide-react";
import type { CatalogPayload, Lang, Product } from "../../shared/types";
import { MESSAGES } from "../../lib/i18n";
import { resolveAssetUrl } from "../../lib/assets";
import { EntityIcon } from "../../lib/icons";
import { FadeIn } from "./FadeIn";
import { Magnet } from "./Magnet";
import { ContactButton } from "./ContactButton";
import RippleDistortion from "./RippleDistortion";
import EchoText from "./EchoText";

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

  const parentCategories = categories.filter((c) => !c.parent_id);

  // Pick side-wing showcase products (excluding featured when possible)
  const otherProducts = products.length > 1 ? products.slice(1) : products;
  const pickAt = (idx: number): Product | null =>
    otherProducts.length > 0 ? otherProducts[idx % otherProducts.length] : null;
  const leftCards = [pickAt(0), pickAt(1)].filter((p): p is Product => Boolean(p));
  const rightCards = [pickAt(2), pickAt(3)].filter((p): p is Product => Boolean(p));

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

  const renderWingCard = (
    item: Product,
    side: "left" | "right",
    slotIndex: number,
  ) => {
    const cat = categories.find((c) => c.id === item.category_id);
    const title = lang === "zh" ? item.name_zh : item.name_en;
    const catTitle = cat ? (lang === "zh" ? cat.name_zh : cat.name_en) : "";
    const isLeft = side === "left";
    const floatY = isLeft ? [-7, 7, -7] : [7, -7, 7];
    const duration = 4.4 + slotIndex * 0.9;

    return (
      <motion.div
        key={`${side}-${item.id}-${slotIndex}`}
        initial={{ opacity: 0, x: isLeft ? -40 : 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.75, delay: 0.25 + slotIndex * 0.14, ease: [0.22, 1, 0.36, 1] }}
        style={{
          perspective: 900,
          transformStyle: "preserve-3d",
        }}
      >
        <motion.div
          animate={{ y: floatY }}
          transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
        >
          <Magnet
            padding={24}
            strength={12}
            activeTransition="transform 0.25s ease-out"
            inactiveTransition="transform 0.5s ease-in-out"
          >
            <button
              type="button"
              onClick={() => onSelectProduct(item)}
              style={{
                transform: isLeft ? "rotateY(10deg)" : "rotateY(-10deg)",
              }}
              className="group relative w-[258px] xl:w-[292px] rounded-2xl border border-white/25 bg-[#0C0C0C]/55 backdrop-blur-2xl p-3 text-left cursor-pointer shadow-[0_22px_50px_-18px_rgba(0,0,0,0.92)] hover:border-purple-400/70 hover:bg-[#0C0C0C]/70 transition-all duration-300 overflow-hidden"
            >
              {/* Animated hover sheen */}
              <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-r from-cyan-400/10 via-purple-500/10 to-pink-500/10" />

              <div className="relative z-10 flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl bg-white/95 shrink-0 overflow-hidden flex items-center justify-center p-1.5 shadow-inner">
                  {item.cover_image ? (
                    <img
                      src={resolveAssetUrl(item.cover_image)}
                      alt={title}
                      className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-500"
                    />
                  ) : (
                    <EntityIcon value={item.icon} size={30} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <span className="text-[10px] uppercase tracking-wider text-sky-300/85 truncate">
                      {catTitle || t.statuses[item.status]}
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center text-white shrink-0">
                      <EntityIcon value={item.icon} size={13} />
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-white truncate">{title}</div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="tabular-nums text-sm font-bold text-[#E2EDF5]">
                      {formatPrice(item.price)}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-[#BBCCD7]/70 group-hover:text-cyan-300 transition-colors">
                      {lang === "zh" ? "卖点详情" : "Details"}
                      <ArrowUpRight size={11} />
                    </span>
                  </div>
                </div>
              </div>
            </button>
          </Magnet>
        </motion.div>
      </motion.div>
    );
  };

  return (
    <section
      className="relative min-h-screen flex flex-col justify-between bg-[#0C0C0C]"
      style={{ overflowX: "clip" }}
    >
      {/* Interactive WebGL RippleDistortion Main Backdrop */}
      <div className="absolute inset-0 z-0">
        <RippleDistortion
          src={resolveAssetUrl("demo/ripple-backdrop.png")}
          brushSize={165}
          strength={0.22}
          swirl={1.15}
          rings={4}
          spread={5}
          fade={3}
          spacing={14}
          dispersion={0.38}
          glint={0.45}
          tint="#a855f7"
          tintAmount={0.22}
          highlightColor="#ffffff"
          grayscale={false}
          trigger="both"
          clickStrength={2.2}
          quality="medium"
          autoPulse
          className="w-full h-full"
        />
      </div>

      {/* Subtle Vignette Overlay for Foreground Contrast & Seamless Bottom Fade */}
      <div
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            "linear-gradient(180deg, rgba(12,12,12,0.58) 0%, rgba(12,12,12,0.16) 36%, rgba(12,12,12,0.22) 72%, #0C0C0C 100%)",
        }}
      />

      {/* Ambient Orbital Halo Rings Behind Center Showcase */}
      <div className="pointer-events-none absolute inset-0 z-[4] flex items-center justify-center overflow-hidden">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
          className="w-[460px] h-[460px] sm:w-[620px] sm:h-[620px] rounded-full border border-dashed border-cyan-300/15"
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 52, repeat: Infinity, ease: "linear" }}
          className="absolute w-[620px] h-[620px] sm:w-[820px] sm:h-[820px] rounded-full border border-purple-400/10"
        />
      </div>

      {/* Top Navigation */}
      <FadeIn delay={0} y={-20} as="header" className="relative z-30">
        <nav className="flex justify-between items-center gap-4 px-6 md:px-10 pt-5 md:pt-7">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/25 backdrop-blur-md flex items-center justify-center overflow-hidden shrink-0 shadow-[0_0_20px_rgba(168,85,247,0.28)]">
              <EntityIcon value={settings.site_icon_url || settings.site_icon} size={20} />
            </div>
            <span className="text-[#E2EDF5] font-semibold tracking-wide text-sm md:text-base truncate">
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
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 backdrop-blur-md px-3 py-1.5 text-xs text-[#D7E2EA] hover:bg-white/15 transition-colors cursor-pointer"
            >
              <Globe size={13} />
              <span>{lang === "zh" ? "EN" : "中文"}</span>
            </button>
          </div>
        </nav>
      </FadeIn>

      {/* EchoText Background Title + 3-Column Holographic Stage */}
      <div className="relative flex-1 flex flex-col items-center justify-center px-5 md:px-10 py-3 z-10">
        {/* Background Dynamic EchoText */}
        <div className="w-full flex justify-center items-center mb-6 sm:mb-8 z-10 overflow-visible">
          <EchoText
            key={lang}
            text={lang === "zh" ? "XIAOQU的AI小铺" : "XIAOQU'S AI SHOP"}
            echoes={12}
            lag={0.24}
            offset={36}
            direction="right"
            fade={0.72}
            blur={3}
            echoColors={["#7dd3fc", "#a855f7"]}
            echoStyle="solid"
            echoScale={1}
            mode="both"
            trail="auto"
            clickBurst
            cursorRadius={340}
            duration={900}
            ease="ease-out"
            fontSize="clamp(2.25rem, 8.2vw, 6.8rem)"
            fontWeight={800}
            color="#E8F1F8"
            className="uppercase tracking-tight text-center"
          />
        </div>

        {/* Center Featured Showcase + Left/Right Floating Holographic Wings */}
        <div className="relative w-full max-w-[1380px] mx-auto flex items-center justify-center gap-6 xl:gap-10 z-20">
          {/* LEFT WING: Live Status HUD + Floating Side Product Cards */}
          <div className="hidden lg:flex flex-col items-end gap-3.5 shrink-0">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, delay: 0.15 }}
              className="inline-flex items-center gap-2 rounded-full border border-cyan-300/40 bg-[#0C0C0C]/60 backdrop-blur-xl px-3.5 py-1.5 text-[11px] font-medium text-cyan-100 shadow-[0_0_24px_rgba(56,189,248,0.22)]"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-300" />
              </span>
              <span>
                {lang === "zh"
                  ? `全品类在线陈列 · ${products.length} 款好物`
                  : `Live Showcase · ${products.length} Items`}
              </span>
            </motion.div>

            {leftCards.map((item, idx) => renderWingCard(item, "left", idx))}

            {/* Animated Neon Beam Divider */}
            <motion.div
              animate={{ opacity: [0.35, 0.85, 0.35], scaleX: [0.92, 1, 0.92] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
              className="w-44 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/70 to-purple-500/80 origin-right"
            />
          </div>

          {/* CENTER FEATURED CARD */}
          {featured && (
            <div className="relative shrink-0 z-20">
              <div className="pointer-events-none absolute -inset-4 rounded-[38px] bg-gradient-to-tr from-purple-600/25 via-transparent to-cyan-400/25 blur-xl" />
              <FadeIn delay={0.3} y={24}>
                <Magnet
                  padding={36}
                  strength={10}
                  activeTransition="transform 0.3s ease-out"
                  inactiveTransition="transform 0.6s ease-in-out"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(featured)}
                    className="group relative w-[280px] sm:w-[330px] md:w-[360px] rounded-[28px] border border-white/25 bg-white/[0.09] backdrop-blur-2xl p-4 sm:p-5 text-left cursor-pointer shadow-[0_28px_70px_-20px_rgba(0,0,0,0.88)] hover:border-white/55 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={`status-badge status-${featured.status}`}>
                        {t.statuses[featured.status]}
                      </span>
                      <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white">
                        <EntityIcon value={featured.icon} size={18} />
                      </div>
                    </div>

                    <div className="w-full aspect-[4/3] rounded-2xl bg-white/95 overflow-hidden flex items-center justify-center p-2.5">
                      {featured.cover_image ? (
                        <img
                          src={resolveAssetUrl(featured.cover_image)}
                          alt={lang === "zh" ? featured.name_zh : featured.name_en}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <EntityIcon value={featured.icon} size={68} />
                      )}
                    </div>

                    <div className="mt-3.5 flex items-end justify-between gap-3">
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

          {/* RIGHT WING: Floating Side Product Cards + Interactive Category Pills */}
          <div className="hidden lg:flex flex-col items-start gap-3.5 shrink-0">
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, delay: 0.15 }}
              className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/40 bg-[#0C0C0C]/60 backdrop-blur-xl px-3.5 py-1.5 text-[11px] font-medium text-purple-100 shadow-[0_0_24px_rgba(168,85,247,0.24)]"
            >
              <Sparkles size={12} className="text-purple-300" />
              <span>
                {lang === "zh"
                  ? "点击任意悬浮卡查看卖点与详情"
                  : "Tap any card for details"}
              </span>
            </motion.div>

            {rightCards.map((item, idx) => renderWingCard(item, "right", idx))}

            {/* Quick Category Pills */}
            {parentCategories.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.5 }}
                className="flex flex-wrap gap-2 max-w-[292px]"
              >
                {parentCategories.slice(0, 4).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => scrollTo("runway")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0C0C0C]/55 hover:bg-[#0C0C0C]/75 hover:border-cyan-300/60 backdrop-blur-xl px-3 py-1 text-[11px] text-[#E2EDF5] transition-all cursor-pointer"
                  >
                    <EntityIcon value={cat.icon} size={12} />
                    <span>{lang === "zh" ? cat.name_zh : cat.name_en}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="relative z-30 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 px-6 md:px-10 pb-6 sm:pb-8">
        <FadeIn delay={0.42} y={20}>
          <div className="max-w-md flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 backdrop-blur-md px-4 py-2.5 text-xs sm:text-sm text-amber-200 leading-relaxed">
            <ShieldAlert size={17} className="shrink-0 mt-0.5 text-amber-300" />
            <span>{notice}</span>
          </div>
        </FadeIn>

        <FadeIn delay={0.5} y={20}>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => scrollTo("runway")}
              className="inline-flex items-center gap-2 rounded-full border border-[#D7E2EA]/40 bg-white/10 backdrop-blur-md px-5 py-3 text-xs sm:text-sm font-medium uppercase tracking-wider text-[#D7E2EA] hover:bg-white/15 transition-colors cursor-pointer"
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
