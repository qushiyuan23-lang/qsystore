import type { CatalogPayload } from "../shared/types";
import { resolveAssetUrl } from "./assets";

export async function fetchPublicCatalog(): Promise<CatalogPayload> {
  const url = `${resolveAssetUrl("data/catalog.json")}?t=${Date.now()}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to load catalog (${res.status})`);
  }
  const raw = (await res.json()) as CatalogPayload;

  return {
    settings: {
      ...raw.settings,
      contact_qq: raw.settings.contact_qq ?? "",
      contact_wechat: raw.settings.contact_wechat ?? "",
      contact_qq_qr_url: raw.settings.contact_qq_qr_url ?? "",
      contact_qr_url: raw.settings.contact_qr_url ?? "",
    },
    categories: (raw.categories ?? [])
      .filter((c) => c.is_visible === 1)
      .sort((a, b) => a.sort_order - b.sort_order),
    products: (raw.products ?? [])
      .filter((p) => p.is_published === 1)
      .sort((a, b) => a.sort_order - b.sort_order),
  };
}
