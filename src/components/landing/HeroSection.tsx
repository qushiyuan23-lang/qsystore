import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  ShieldAlert,
} from "lucide-react";
import type { CatalogPayload, Lang, Product } from "../../shared/types";
import { MESSAGES } from "../../lib/i18n";
import { resolveAssetUrl } from "../../lib/assets";
import { EntityIcon } from "../../lib/icons";
import { FadeIn } from "./FadeIn";
import { ContactButton } from "./ContactButton";
import RippleDistortion from "./RippleDistortion";
import EchoText from "./EchoText";
import CardSwap, { Card, type CardSwapHandle } from "./CardSwap";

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

  const cardSwapRef = useRef<CardSwapHandle | null>(null);
  const [activeSwapIndex, setActiveSwapIndex] = useState(0);

  useEffect(() => {
    setActiveSwapIndex((prev) => (products.length > 0 ? prev % products.length : 0));
  }, [products.length]);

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

  const activeProduct = products[activeSwapIndex] ?? products[0] ?? null;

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

      {/* Subtle Vignette Overlay */}
      <div
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            "linear-gradient(180deg, rgba(12,12,12,0.58) 0%, rgba(12,12,12,0.16) 36%, rgba(12,12,12,0.22) 72%, #0C0C0C 100%)",
        }}
      />

      {/* Ambient Orbital Halo Rings */}
      <div className="pointer-events-none absolute inset-0 z-[4] flex items-center justify-center overflow-hidden">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
          className="w-[480px] h-[480px] sm:w-[660px] sm:h-[660px] rounded-full border border-dashed border-cyan-300/15"
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 52, repeat: Infinity, ease: "linear" }}
          className="absolute w-[660px] h-[660px] sm:w-[880px] sm:h-[880px] rounded-full border border-purple-400/10"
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

      {/* EchoText Background Title + Centered CardSwap Deck */}
      <div className="relative flex-1 flex flex-col items-center justify-center px-4 md:px-8 py-2 z-10">
        {/* Background Dynamic EchoText */}
        <div className="w-full flex justify-center items-center mb-4 sm:mb-6 z-10 overflow-visible">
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
            fontSize="clamp(2.2rem, 8.2vw, 6.8rem)"
            fontWeight={800}
            color="#E8F1F8"
            className="uppercase tracking-tight text-center"
          />
        </div>

        {/* Center Carousel: React Bits <CardSwap /> displaying ALL products */}
        {products.length > 0 && (
          <div className="relative flex flex-col items-center shrink-0 z-20">
            <div className="pointer-events-none absolute -inset-6 rounded-[40px] bg-gradient-to-tr from-purple-600/20 via-transparent to-cyan-400/20 blur-2xl" />

            <div className="relative w-[330px] sm:w-[460px] h-[370px] sm:h-[420px]">
              <CardSwap
                ref={cardSwapRef}
                width={350}
                height={330}
                cardDistance={40}
                verticalDistance={28}
                depth={80}
                skewAmount={4}
                visibleCards={Math.min(4, Math.max(1, products.length))}
                delay={4000}
                autoplay
                pauseOnHover
                draggable
                speed={1}
                bounce={0.35}
                parallax={0.45}
                hoverSpread={0.12}
                dim={0.5}
                cardRadius={22}
                intro
                theme="dark"
                onChange={(idx) => setActiveSwapIndex(idx)}
                onCardClick={(idx, position) => {
                  if (position === 0 && products[idx]) {
                    onSelectProduct(products[idx]);
                  }
                }}
              >
                {products.map((item, idx) => {
                  const cat = categories.find((c) => c.id === item.category_id);
                  const title = lang === "zh" ? item.name_zh : item.name_en;
                  const catTitle = cat ? (lang === "zh" ? cat.name_zh : cat.name_en) : "";
                  const subtitle = lang === "zh" ? item.subtitle_zh : item.subtitle_en;

                  return (
                    <Card key={item.id}>
                      <div className="card-swap-item" style={{ padding: 13, gap: 8 }}>
                        <div className="card-swap-head" style={{ padding: "0 2px", height: 28 }}>
                          <span className="card-swap-icon" style={{ width: 26, height: 26 }}>
                            <EntityIcon value={item.icon} size={14} />
                          </span>
                          <span className="card-swap-title" style={{ flex: 1 }}>
                            {catTitle || title}
                          </span>
                          <span className={`status-badge status-${item.status}`}>
                            {t.statuses[item.status]}
                          </span>
                          <span className="tabular-nums text-[10px] font-semibold text-white/55">
                            {String(idx + 1).padStart(2, "0")}/{String(products.length).padStart(2, "0")}
                          </span>
                        </div>

                        <div
                          className="card-swap-media"
                          style={{
                            background: "#ffffff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 8,
                          }}
                        >
                          {item.cover_image ? (
                            <img
                              src={resolveAssetUrl(item.cover_image)}
                              alt={title}
                              draggable={false}
                              style={{ objectFit: "contain", padding: 6 }}
                            />
                          ) : (
                            <EntityIcon value={item.icon} size={64} />
                          )}
                        </div>

                        <div className="flex items-end justify-between gap-2 px-1 pt-0.5">
                          <div className="min-w-0 flex-1">
                            <div className="text-sm sm:text-[15px] font-semibold text-white truncate">
                              {title}
                            </div>
                            <div className="text-[11px] text-[#BBCCD7]/75 truncate">
                              {subtitle || (lang === "zh" ? "点击查看卖点与详细描述" : "Tap for highlights & details")}
                            </div>
                          </div>
                          <div className="flex flex-col items-end shrink-0">
                            <span className="tabular-nums text-lg sm:text-xl font-bold text-white leading-none">
                              {formatPrice(item.price)}
                            </span>
                            <span className="text-[9.5px] text-cyan-300/90 mt-1">
                              {lang === "zh" ? "点卡片看详情" : "View details"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </CardSwap>
            </div>

            {products.length > 1 && (
              <div className="relative z-30 mt-2 flex items-center gap-2 rounded-full border border-white/20 bg-[#0C0C0C]/65 backdrop-blur-xl px-3 py-1.5 shadow-lg">
                <button
                  type="button"
                  aria-label={lang === "zh" ? "上一个商品" : "Previous product"}
                  onClick={() => cardSwapRef.current?.prev()}
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft size={15} />
                </button>

                <button
                  type="button"
                  onClick={() => activeProduct && onSelectProduct(activeProduct)}
                  className="flex items-center gap-2 px-2 text-xs text-[#E2EDF5] hover:text-cyan-300 transition-colors cursor-pointer max-w-[210px] sm:max-w-[270px]"
                >
                  <span className="tabular-nums font-semibold text-cyan-300 shrink-0">
                    {String(activeSwapIndex + 1).padStart(2, "0")}/{String(products.length).padStart(2, "0")}
                  </span>
                  <span className="truncate font-medium">
                    {activeProduct ? (lang === "zh" ? activeProduct.name_zh : activeProduct.name_en) : ""}
                  </span>
                </button>

                <button
                  type="button"
                  aria-label={lang === "zh" ? "下一个商品" : "Next product"}
                  onClick={() => cardSwapRef.current?.next()}
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>
        )}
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
