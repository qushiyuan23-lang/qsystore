import React, { useEffect, useRef, useState } from "react";
import type { Lang, Product, SiteSettings } from "../../shared/types";
import { resolveAssetUrl } from "../../lib/assets";
import { EntityIcon } from "../../lib/icons";

interface MarqueeSectionProps {
  products: Product[];
  settings: SiteSettings;
  lang: Lang;
  onSelectProduct: (product: Product) => void;
}

export const MarqueeSection: React.FC<MarqueeSectionProps> = ({
  products,
  settings,
  lang,
  onSelectProduct,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const updateOffset = () => {
      const el = sectionRef.current;
      if (!el) return;
      const sectionTop = el.offsetTop;
      const nextOffset = (window.scrollY - sectionTop + window.innerHeight) * 0.3;
      setOffset(nextOffset);
    };

    updateOffset();
    window.addEventListener("scroll", updateOffset, { passive: true });
    window.addEventListener("resize", updateOffset, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateOffset);
      window.removeEventListener("resize", updateOffset);
    };
  }, []);

  if (products.length === 0) return null;

  // Build enough items per row for seamless scrolling across wide screens
  const baseRow1 = products;
  const baseRow2 = [...products].reverse();
  const repeatCount = Math.max(3, Math.ceil(12 / products.length));
  const row1 = Array.from({ length: repeatCount }).flatMap(() => baseRow1);
  const row2 = Array.from({ length: repeatCount }).flatMap(() => baseRow2);

  const formatPrice = (price: number) =>
    `${settings.currency_symbol}${price.toLocaleString("en-US", {
      minimumFractionDigits: price % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;

  const renderTile = (product: Product, key: string) => {
    const title = lang === "zh" ? product.name_zh : product.name_en;
    return (
      <button
        key={key}
        type="button"
        onClick={() => onSelectProduct(product)}
        className="w-[320px] sm:w-[360px] h-[210px] shrink-0 rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md p-4 flex flex-col justify-between text-left hover:border-white/40 transition-colors cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center text-white shrink-0">
              <EntityIcon value={product.icon} size={16} />
            </div>
            <span className="text-sm font-medium text-white truncate">{title}</span>
          </div>
          <span className="tabular-nums text-sm font-bold text-[#BBCCD7] shrink-0">
            {formatPrice(product.price)}
          </span>
        </div>

        <div className="flex-1 mt-3 rounded-xl bg-white/95 overflow-hidden flex items-center justify-center p-2">
          {product.cover_image ? (
            <img
              src={resolveAssetUrl(product.cover_image)}
              alt={title}
              loading="lazy"
              className="w-full h-full object-contain"
            />
          ) : (
            <EntityIcon value={product.icon} size={46} />
          )}
        </div>
      </button>
    );
  };

  return (
    <section
      id="marquee"
      ref={sectionRef}
      className="bg-[#0C0C0C] pt-10 pb-20 overflow-hidden"
    >
      <div className="flex flex-col gap-3">
        {/* Row 1: Moves RIGHT on scroll */}
        <div
          className="flex gap-3 w-max -ml-[1200px]"
          style={{
            transform: `translateX(${offset - 200}px)`,
            willChange: "transform",
          }}
        >
          {row1.map((product, idx) => renderTile(product, `r1-${product.id}-${idx}`))}
        </div>

        {/* Row 2: Moves LEFT on scroll */}
        <div
          className="flex gap-3 w-max -ml-[300px]"
          style={{
            transform: `translateX(${-(offset - 200)}px)`,
            willChange: "transform",
          }}
        >
          {row2.map((product, idx) => renderTile(product, `r2-${product.id}-${idx}`))}
        </div>
      </div>
    </section>
  );
};
