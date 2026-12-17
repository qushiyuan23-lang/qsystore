import React, { useState } from "react";
import type { CatalogPayload, Lang, Product } from "../../shared/types";
import { ContactSheet } from "../ContactSheet";
import { ProductDetailSheet } from "../ProductDetailSheet";
import { RunwayStorefrontPage } from "../RunwayStorefrontPage";
import { HeroSection } from "./HeroSection";
import { MarqueeSection } from "./MarqueeSection";

interface LandingPageProps {
  catalog: CatalogPayload;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  catalog,
  lang,
  onChangeLang,
}) => {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactProductName, setContactProductName] = useState<string | undefined>(undefined);

  const openContact = (productName?: string) => {
    setContactProductName(productName);
    setContactOpen(true);
  };

  return (
    <main
      className="min-h-screen bg-[#0C0C0C] text-[#D7E2EA]"
      style={{ overflowX: "clip" }}
    >
      <HeroSection
        catalog={catalog}
        lang={lang}
        onChangeLang={onChangeLang}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onOpenContact={openContact}
      />

      <MarqueeSection
        products={catalog.products}
        settings={catalog.settings}
        lang={lang}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      <RunwayStorefrontPage catalog={catalog} lang={lang} />

      <ProductDetailSheet
        product={selectedProduct}
        categories={catalog.categories}
        settings={catalog.settings}
        lang={lang}
        onClose={() => setSelectedProduct(null)}
        onOpenContact={(name) => {
          setSelectedProduct(null);
          openContact(name);
        }}
      />

      <ContactSheet
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        settings={catalog.settings}
        lang={lang}
        highlightedProductName={contactProductName}
      />
    </main>
  );
};
