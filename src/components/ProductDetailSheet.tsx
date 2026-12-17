import React, { useEffect, useState } from "react";
import { MessageCircle, ShieldAlert, X } from "lucide-react";
import type { Category, Lang, Product, SiteSettings } from "../shared/types";
import { MESSAGES } from "../lib/i18n";
import { resolveAssetUrl } from "../lib/assets";
import { EntityIcon } from "../lib/icons";

interface ProductDetailSheetProps {
  product: Product | null;
  categories: Category[];
  settings: SiteSettings;
  lang: Lang;
  onClose: () => void;
  onOpenContact: (productName: string) => void;
}

export const ProductDetailSheet: React.FC<ProductDetailSheetProps> = ({
  product,
  categories,
  settings,
  lang,
  onClose,
  onOpenContact,
}) => {
  const [activeImage, setActiveImage] = useState<string>("");
  const t = MESSAGES[lang];

  useEffect(() => {
    if (product) {
      setActiveImage(product.cover_image || product.images[0] || "");
    }
  }, [product]);

  if (!product) return null;

  const allImages = Array.from(
    new Set([product.cover_image, ...product.images].filter((img) => Boolean(img))),
  );
  const displayName = lang === "zh" ? product.name_zh : product.name_en;
  const displaySubtitle = lang === "zh" ? product.subtitle_zh : product.subtitle_en;
  const displayDesc = lang === "zh" ? product.description_zh : product.description_en;

  const category = categories.find((c) => c.id === product.category_id);
  const parentCategory = category?.parent_id
    ? categories.find((c) => c.id === category.parent_id)
    : null;
  const breadcrumb = [parentCategory, category]
    .filter((item): item is Category => Boolean(item))
    .map((item) => (lang === "zh" ? item.name_zh : item.name_en))
    .join(" / ");

  const formattedPrice = `${settings.currency_symbol}${product.price.toLocaleString("en-US", {
    minimumFractionDigits: product.price % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

  return (
    <div
      className="swift-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={displayName}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="swift-sheet">
        <div className="swift-sheet-header">
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: "var(--fill-secondary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <EntityIcon value={product.icon} size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: 15.5,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {displayName}
              </div>
              {breadcrumb && (
                <div style={{ fontSize: 12, color: "var(--label-secondary)" }}>{breadcrumb}</div>
              )}
            </div>
          </div>

          <button
            type="button"
            className="swift-btn swift-btn-secondary swift-btn-icon"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="swift-sheet-body" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 22,
              alignItems: "start",
            }}
          >
            {/* Gallery */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div
                style={{
                  width: "100%",
                  aspectRatio: "4 / 3",
                  borderRadius: 18,
                  overflow: "hidden",
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--separator)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {activeImage ? (
                  <img
                    src={resolveAssetUrl(activeImage)}
                    alt={displayName}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <EntityIcon value={product.icon} size={56} />
                )}
              </div>

              {allImages.length > 1 && (
                <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
                  {allImages.map((imgUrl) => {
                    const isSelected = imgUrl === activeImage;
                    return (
                      <button
                        key={imgUrl}
                        type="button"
                        onClick={() => setActiveImage(imgUrl)}
                        style={{
                          width: 64,
                          height: 50,
                          padding: 0,
                          borderRadius: 10,
                          overflow: "hidden",
                          border: isSelected
                            ? "2px solid var(--tint)"
                            : "1px solid var(--separator)",
                          background: "var(--bg-secondary)",
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                      >
                        <img
                          src={resolveAssetUrl(imgUrl)}
                          alt=""
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Summary & No-Purchase Notice */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span className={`status-badge status-${product.status}`}>
                  {t.statuses[product.status]}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    color: "var(--label-secondary)",
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: "var(--fill-tertiary)",
                  }}
                >
                  {t.noPurchaseBadge}
                </span>
              </div>

              <div>
                <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em" }}>
                  {displayName}
                </h2>
                {displaySubtitle && (
                  <p style={{ margin: "6px 0 0", fontSize: 14.5, color: "var(--label-secondary)" }}>
                    {displaySubtitle}
                  </p>
                )}
              </div>

              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: 16,
                  background: "var(--fill-tertiary)",
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <span style={{ fontSize: 13, color: "var(--label-secondary)", fontWeight: 500 }}>
                  {t.referencePrice}
                </span>
                <span
                  className="tabular-nums"
                  style={{ fontSize: 28, fontWeight: 700, color: "var(--label-primary)" }}
                >
                  {formattedPrice}
                </span>
              </div>

              <div className="swift-notice-banner" style={{ padding: "11px 14px", fontSize: 13 }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 9 }}>
                  <ShieldAlert size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{lang === "zh" ? settings.notice_zh : settings.notice_en}</span>
                </div>
              </div>

              <button
                type="button"
                className="swift-btn swift-btn-primary"
                style={{ height: 44, fontSize: 15, fontWeight: 600 }}
                onClick={() => onOpenContact(displayName)}
              >
                <MessageCircle size={18} />
                {t.contactToBuy}
              </button>
            </div>
          </div>

          {/* Description */}
          {displayDesc && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: "var(--label-secondary)" }}>
                {t.productDescription}
              </h3>
              <div
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: "var(--fill-tertiary)",
                  fontSize: 14.5,
                  lineHeight: 1.65,
                  whiteSpace: "pre-line",
                }}
              >
                {displayDesc}
              </div>
            </div>
          )}

          {/* Specs Table */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: "var(--label-secondary)" }}>
              {t.productSpecs}
            </h3>
            {product.specs.length > 0 ? (
              <div className="swift-list-group">
                {product.specs.map((spec, idx) => (
                  <div className="swift-list-row" key={`${spec.key_zh}-${idx}`}>
                    <span style={{ color: "var(--label-secondary)", fontWeight: 500 }}>
                      {lang === "zh" ? spec.key_zh : spec.key_en || spec.key_zh}
                    </span>
                    <span style={{ fontWeight: 600, textAlign: "right" }}>
                      {lang === "zh" ? spec.value_zh : spec.value_en || spec.value_zh}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 13.5, color: "var(--label-tertiary)" }}>{t.noSpecs}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
