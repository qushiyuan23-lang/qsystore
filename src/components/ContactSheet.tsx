import React, { useState } from "react";
import { Check, Copy, MessageCircle, MessageSquare, ShieldAlert, X } from "lucide-react";
import type { Lang, SiteSettings } from "../shared/types";
import { MESSAGES } from "../lib/i18n";
import { resolveAssetUrl } from "../lib/assets";

interface ContactSheetProps {
  open: boolean;
  onClose: () => void;
  settings: SiteSettings;
  lang: Lang;
  highlightedProductName?: string;
}

export const ContactSheet: React.FC<ContactSheetProps> = ({
  open,
  onClose,
  settings,
  lang,
  highlightedProductName,
}) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const t = MESSAGES[lang];

  if (!open) return null;

  const copyText = async (key: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  const note = lang === "zh" ? settings.contact_note_zh : settings.contact_note_en;
  const hasQqQr = Boolean(settings.contact_qq_qr_url);
  const hasWechatQr = Boolean(settings.contact_qr_url);

  return (
    <div
      className="swift-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.contactSheetTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="swift-sheet swift-sheet-sm">
        <div className="swift-sheet-header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: "var(--tint-soft)",
                color: "var(--tint)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MessageCircle size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 16 }}>{t.contactSheetTitle}</div>
              <div style={{ fontSize: 12, color: "var(--label-secondary)" }}>
                {lang === "zh" ? settings.site_name_zh : settings.site_name_en}
              </div>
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

        <div className="swift-sheet-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="swift-notice-banner" style={{ padding: "12px 14px", fontSize: 13 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{t.contactSheetSubtitle}</span>
            </div>
          </div>

          {highlightedProductName && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                background: "var(--fill-tertiary)",
                fontSize: 13,
                color: "var(--label-secondary)",
              }}
            >
              {lang === "zh" ? "咨询商品：" : "Product of interest: "}
              <strong style={{ color: "var(--label-primary)" }}>{highlightedProductName}</strong>
            </div>
          )}

          {/* Dual QR Codes: 1. QQ QR, 2. WeChat QR */}
          {(hasQqQr || hasWechatQr) && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  hasQqQr && hasWechatQr ? "repeat(2, minmax(0, 1fr))" : "1fr",
                gap: 12,
              }}
            >
              {hasQqQr && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    padding: 14,
                    borderRadius: 18,
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--separator)",
                  }}
                >
                  <img
                    src={resolveAssetUrl(settings.contact_qq_qr_url)}
                    alt={t.scanQqQr}
                    style={{
                      width: 148,
                      height: 148,
                      objectFit: "contain",
                      borderRadius: 12,
                      background: "#ffffff",
                      padding: 6,
                    }}
                  />
                  <span style={{ fontSize: 12.5, color: "var(--label-secondary)", fontWeight: 500 }}>
                    {t.scanQqQr}
                  </span>
                </div>
              )}

              {hasWechatQr && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    padding: 14,
                    borderRadius: 18,
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--separator)",
                  }}
                >
                  <img
                    src={resolveAssetUrl(settings.contact_qr_url)}
                    alt={t.scanQr}
                    style={{
                      width: 148,
                      height: 148,
                      objectFit: "contain",
                      borderRadius: 12,
                      background: "#ffffff",
                      padding: 6,
                    }}
                  />
                  <span style={{ fontSize: 12.5, color: "var(--label-secondary)", fontWeight: 500 }}>
                    {t.scanQr}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Contact Rows: 1. QQ, 2. WeChat */}
          <div className="swift-list-group">
            {settings.contact_qq && (
              <div className="swift-list-row">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <MessageSquare size={17} color="var(--tint)" />
                  <div>
                    <div style={{ fontSize: 12, color: "var(--label-secondary)" }}>{t.qqLabel}</div>
                    <div style={{ fontWeight: 600 }}>{settings.contact_qq}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="swift-btn swift-btn-tinted"
                  style={{ height: 30, padding: "0 12px", fontSize: 12.5 }}
                  onClick={() => copyText("qq", settings.contact_qq)}
                >
                  {copiedField === "qq" ? <Check size={14} /> : <Copy size={14} />}
                  {copiedField === "qq" ? t.copied : t.copy}
                </button>
              </div>
            )}

            {settings.contact_wechat && (
              <div className="swift-list-row">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <MessageCircle size={17} color="var(--status-green)" />
                  <div>
                    <div style={{ fontSize: 12, color: "var(--label-secondary)" }}>{t.wechatLabel}</div>
                    <div style={{ fontWeight: 600 }}>{settings.contact_wechat}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="swift-btn swift-btn-tinted"
                  style={{ height: 30, padding: "0 12px", fontSize: 12.5 }}
                  onClick={() => copyText("wechat", settings.contact_wechat)}
                >
                  {copiedField === "wechat" ? <Check size={14} /> : <Copy size={14} />}
                  {copiedField === "wechat" ? t.copied : t.copy}
                </button>
              </div>
            )}
          </div>

          {note && (
            <div
              style={{
                fontSize: 13,
                color: "var(--label-secondary)",
                textAlign: "center",
                lineHeight: 1.5,
              }}
            >
              {note}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
