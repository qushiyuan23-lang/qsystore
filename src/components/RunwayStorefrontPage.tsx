import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  MessageCircle,
  Pause,
  Play,
  Plus,
  ShoppingBag,
  X,
} from "lucide-react";
import type { CatalogPayload, Category, Lang, Product } from "../shared/types";
import { MESSAGES } from "../lib/i18n";
import { resolveAssetUrl } from "../lib/assets";
import { EntityIcon } from "../lib/icons";
import { ContactSheet } from "./ContactSheet";
import { ProductDetailSheet } from "./ProductDetailSheet";

interface RunwayStorefrontPageProps {
  catalog: CatalogPayload;
  lang: Lang;
}

interface ShortlistEntry {
  id: string;
  quantity: number;
}

const BAG_STORAGE_KEY = "qsystore-inquiry-bag-v1";
const SPRING_K = 95;
const SPRING_C = 2 * Math.sqrt(SPRING_K);

function wrapIndex(value: number, mod: number): number {
  if (mod <= 0) return 0;
  return ((value % mod) + mod) % mod;
}

function loadShortlist(): ShortlistEntry[] {
  try {
    const raw = window.localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ShortlistEntry =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as ShortlistEntry).id === "string" &&
          Number.isInteger((item as ShortlistEntry).quantity) &&
          (item as ShortlistEntry).quantity >= 1 &&
          (item as ShortlistEntry).quantity <= 20,
      )
      .slice(0, 50);
  } catch {
    return [];
  }
}

function saveShortlist(items: ShortlistEntry[]): void {
  try {
    window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export const RunwayStorefrontPage: React.FC<RunwayStorefrontPageProps> = ({
  catalog,
  lang,
}) => {
  const { settings, categories, products } = catalog;
  const t = MESSAGES[lang];

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");

  const parentCategories = useMemo(
    () => categories.filter((c) => !c.parent_id),
    [categories],
  );

  const looks = useMemo(() => {
    if (selectedCategoryId === "all") return products;
    const childIds = categories
      .filter((c) => c.parent_id === selectedCategoryId)
      .map((c) => c.id);
    const allowed = new Set([selectedCategoryId, ...childIds]);
    const filtered = products.filter((p) => allowed.has(p.category_id));
    return filtered.length > 0 ? filtered : products;
  }, [products, categories, selectedCategoryId]);

  const lookCount = looks.length;
  const bodyCount = useMemo(
    () => (lookCount > 0 ? lookCount * Math.max(1, Math.ceil(8 / lookCount)) : 0),
    [lookCount],
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  // Runway State
  const [activeIndex, setActiveIndex] = useState(0);
  const [isStill, setIsStill] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [engaged, setEngaged] = useState(false);
  const [panelHover, setPanelHover] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [sweepKey, setSweepKey] = useState(0);
  const [hotSlot, setHotSlot] = useState<number | null>(null);
  const [tickRunKey, setTickRunKey] = useState(0);

  // Shortlist Bag & Sheets
  const [shortlist, setShortlist] = useState<ShortlistEntry[]>(loadShortlist);
  const [justAddedIds, setJustAddedIds] = useState<Record<string, boolean>>({});
  const [toastMsg, setToastMsg] = useState<string>("");
  const [toastOn, setToastOn] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactProductName, setContactProductName] = useState<string | undefined>(undefined);
  const bagDialogRef = useRef<HTMLDialogElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Stage & Physics Refs
  const stageRef = useRef<HTMLDivElement | null>(null);
  const bodyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const panelListRef = useRef<HTMLUListElement | null>(null);
  const cardRefs = useRef<(HTMLLIElement | null)[]>([]);
  const cursorRef = useRef<HTMLSpanElement | null>(null);

  const physicsRef = useRef({
    cur: lookCount > 0 ? -1.15 : 0,
    target: 0,
    vel: 0,
    lastTime: 0,
    rafId: 0,
    width: 1000,
    height: 580,
    unit: 300,
    dragging: false,
    startX: 0,
    startY: 0,
    startTarget: 0,
    samples: [] as Array<{ x: number; t: number }>,
    suppressClickUntil: 0,
    wheelAcc: 0,
    wheelLockUntil: 0,
  });

  const cursorStateRef = useRef({
    enabled: false,
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    raf: 0,
    on: false,
    view: false,
    link: false,
  });

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastOn(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastOn(false), 2500);
  }, []);

  const addToShortlist = useCallback(
    (product: Product) => {
      setEngaged(true);
      setIsPlaying(false);
      setShortlist((prev) => {
        const existing = prev.find((e) => e.id === product.id);
        const next = existing
          ? prev.map((e) =>
              e.id === product.id ? { ...e, quantity: Math.min(20, e.quantity + 1) } : e,
            )
          : [...prev, { id: product.id, quantity: 1 }];
        saveShortlist(next);
        return next;
      });
      setJustAddedIds((prev) => ({ ...prev, [product.id]: true }));
      window.setTimeout(() => {
        setJustAddedIds((prev) => ({ ...prev, [product.id]: false }));
      }, 1500);
      showToast(
        lang === "zh"
          ? "已加入意向清单（不在线付款，可随时私聊联系）"
          : "Saved to inquiry shortlist",
      );
    },
    [lang, showToast],
  );

  const removeFromShortlist = (id: string) => {
    setShortlist((prev) => {
      const next = prev.filter((e) => e.id !== id);
      saveShortlist(next);
      return next;
    });
  };

  const totalBagCount = useMemo(
    () => shortlist.reduce((sum, item) => sum + item.quantity, 0),
    [shortlist],
  );

  const shortlistDetailed = useMemo(() => {
    return shortlist
      .map((entry) => {
        const product = products.find((p) => p.id === entry.id);
        return product ? { entry, product } : null;
      })
      .filter((item): item is { entry: ShortlistEntry; product: Product } => Boolean(item));
  }, [shortlist, products]);

  const shortlistSubtotal = useMemo(
    () => shortlistDetailed.reduce((sum, row) => sum + row.product.price * row.entry.quantity, 0),
    [shortlistDetailed],
  );

  // Build up to 3-piece collection for the active look in the right panel
  const activeLookProduct = looks[activeIndex] ?? looks[0] ?? null;
  const activeCollectionPieces = useMemo(() => {
    if (!activeLookProduct) return [];
    const sameCategory = products.filter(
      (p) => p.id !== activeLookProduct.id && p.category_id === activeLookProduct.category_id,
    );
    const others = products.filter(
      (p) => p.id !== activeLookProduct.id && p.category_id !== activeLookProduct.category_id,
    );
    return [activeLookProduct, ...sameCategory, ...others].slice(0, 3);
  }, [activeLookProduct, products]);

  const collectionTotal = useMemo(
    () => activeCollectionPieces.reduce((sum, item) => sum + item.price, 0),
    [activeCollectionPieces],
  );

  const formatPrice = useCallback(
    (price: number) =>
      `${settings.currency_symbol}${price.toLocaleString("en-US", {
        minimumFractionDigits: price % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      })}`,
    [settings.currency_symbol],
  );

  // Render all 3D ring / classic bodies
  const renderBodies = useCallback(
    (stillState: boolean) => {
      const stage = stageRef.current;
      if (!stage || bodyCount === 0) return;

      const W = physicsRef.current.width;
      const H = physicsRef.current.height;
      const isPhone = window.innerWidth <= 749;
      const cur = physicsRef.current.cur;

      if (!isPhone) {
        const cx = 0.5 * W;
        const R = 0.62 * W;
        const P = 1.65 * W;
        const floor = H - 34;
        const horizon = 0.36 * H;
        const step = (2 * Math.PI) / bodyCount;
        const fs = 1.08;

        for (let a = 0; a < bodyCount; a++) {
          const el = bodyRefs.current[a];
          if (!el) continue;

          let phi = ((a - cur) * step) % (2 * Math.PI);
          if (phi > Math.PI) phi -= 2 * Math.PI;
          if (phi <= -Math.PI) phi += 2 * Math.PI;

          const z = R * (1 - Math.cos(phi));
          const persp = P / (P + z);
          const sl = Math.abs(phi) / step;
          const scale = persp * (1 + (fs - 1) * Math.max(0, Math.min(1, 1 - sl)));
          const x = cx + R * Math.sin(phi) * persp;
          const feet = horizon + (floor - horizon) * persp;
          const bottom = H - feet;
          const blur = sl <= 1 ? 1.8 * sl : Math.min(1.8 + (sl - 1) * 2, 6.5);
          let opacity = Math.max(0, Math.min(1, (Math.cos(phi) + 0.55) / 0.3));
          if (stillState && sl < 0.02) opacity = 0;

          const w = el.offsetWidth || 260;
          if (x + (w * scale) / 2 < -4 || x - (w * scale) / 2 > W + 4) {
            opacity = 0;
          }

          el.style.transform = `translate3d(${x.toFixed(1)}px, ${(-bottom).toFixed(1)}px, 0) translateX(-50%) scale(${scale.toFixed(4)})`;
          el.style.opacity = opacity.toFixed(3);
          el.style.zIndex = String(Math.round(scale * 1000));
          el.style.visibility = opacity < 0.01 ? "hidden" : "visible";
          el.style.pointerEvents = opacity < 0.5 ? "none" : "auto";
          el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(1)}px)` : "";
        }
      } else {
        const ax = 0.3;
        const ay = 22;
        const sx = 0.32;
        const sy = 22;
        const sr = 0.76;

        for (let a = 0; a < bodyCount; a++) {
          const el = bodyRefs.current[a];
          if (!el) continue;

          const k = wrapIndex(a - cur, bodyCount);
          const x = W * (ax + sx * k);
          const bottom = ay + sy * k;
          const scale = Math.pow(sr, k);
          let opacity = k <= 3 ? 1 - 0.13 * k : Math.max(0, 0.61 * (4 - k));
          if (stillState && k < 0.02) opacity = 0;
          const blur = Math.min(0.9 * k, 3.2);

          el.style.transform = `translate3d(${x.toFixed(1)}px, ${(-bottom).toFixed(1)}px, 0) translateX(-50%) scale(${scale.toFixed(4)})`;
          el.style.opacity = opacity.toFixed(3);
          el.style.zIndex = String(1000 - Math.round(10 * k));
          el.style.visibility = opacity < 0.01 ? "hidden" : "visible";
          el.style.pointerEvents = opacity < 0.5 ? "none" : "auto";
          el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(1)}px)` : "";
        }
      }
    },
    [bodyCount],
  );

  const kickLoop = useCallback(() => {
    const p = physicsRef.current;
    if (p.rafId) return;
    p.lastTime = 0;

    const tick = (now: number) => {
      const dt = p.lastTime ? Math.min(0.034, (now - p.lastTime) / 1000) : 1 / 60;
      p.lastTime = now;

      if (!p.dragging) {
        const h = dt / 3;
        for (let step = 0; step < 3; step++) {
          const acc = -SPRING_K * (p.cur - p.target) - SPRING_C * p.vel;
          p.vel += acc * h;
          p.cur += p.vel * h;
        }
      }

      const settled =
        !p.dragging && Math.abs(p.cur - p.target) <= 0.0005 && Math.abs(p.vel) <= 0.0005;

      if (settled) {
        p.cur = p.target;
        p.vel = 0;
        p.rafId = 0;
        setIsStill(true);
        renderBodies(true);
      } else {
        setIsStill(false);
        renderBodies(false);
        p.rafId = requestAnimationFrame(tick);
      }
    };

    p.rafId = requestAnimationFrame(tick);
  }, [renderBodies]);

  const moveTo = useCallback(
    (nextTarget: number) => {
      if (lookCount === 0) return;
      const p = physicsRef.current;
      p.target = nextTarget;
      const nextIdx = wrapIndex(Math.round(nextTarget), lookCount);
      setIsStill(false);
      setIsZoomed(false);
      setHotSlot(null);
      setActiveIndex(nextIdx);
      setSweepKey((k) => k + 1);
      setTickRunKey((k) => k + 1);
      kickLoop();
    },
    [kickLoop, lookCount],
  );

  const handleSelectCategory = (catId: string) => {
    setSelectedCategoryId(catId);
    physicsRef.current.cur = -0.6;
    physicsRef.current.target = 0;
    physicsRef.current.vel = 0;
    setActiveIndex(0);
    setIsStill(false);
    setIsZoomed(false);
    setHotSlot(null);
    setSweepKey((k) => k + 1);
    setTickRunKey((k) => k + 1);
    kickLoop();
  };

  const nextLook = useCallback(() => {
    moveTo(Math.round(physicsRef.current.target) + 1);
  }, [moveTo]);

  const prevLook = useCallback(() => {
    moveTo(Math.round(physicsRef.current.target) - 1);
  }, [moveTo]);

  const goToLook = useCallback(
    (targetIdx: number) => {
      if (lookCount === 0) return;
      let delta = wrapIndex(targetIdx - activeIndex, lookCount);
      if (delta > lookCount / 2) delta -= lookCount;
      moveTo(Math.round(physicsRef.current.target) + delta);
    },
    [activeIndex, lookCount, moveTo],
  );

  // Measure Stage Dimensions
  useEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const W = rect.width || 1000;
      const H = rect.height || 540;
      const isPhone = window.innerWidth <= 749;
      physicsRef.current.width = W;
      physicsRef.current.height = H;
      physicsRef.current.unit = isPhone ? Math.max(90, W * 0.32 * 1.6) : Math.max(120, 0.3 * W);

      const fs = isPhone ? 1 : 1.08;
      const modelH = isPhone
        ? Math.max(180, Math.round(H - 42))
        : Math.max(220, Math.round((H - 52) / 1.08));
      stage.style.setProperty("--rw-model-h", `${modelH}px`);
      stage.style.setProperty("--rw-fs", String(fs));
      stage.style.setProperty("--rw-hx", isPhone ? "30%" : "50%");
      stage.style.setProperty("--rw-hy", isPhone ? "22px" : "34px");

      renderBodies(isStill);
    };

    measure();
    kickLoop();
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [isStill, kickLoop, renderBodies]);

  // Autoplay 5s Timer
  useEffect(() => {
    if (!isPlaying || engaged || panelHover || isZoomed || Boolean(detailProduct) || isDragging || lookCount <= 1) {
      return;
    }
    const timer = window.setTimeout(() => {
      nextLook();
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [isPlaying, engaged, panelHover, isZoomed, detailProduct, isDragging, lookCount, tickRunKey, nextLook]);

  // Custom Cursor on fine-pointer desktops
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    cursorStateRef.current.enabled = fine;
    const stage = stageRef.current;
    if (!stage || !fine) return;

    stage.classList.add("rw--cursor");
    const updateCursorDOM = () => {
      const c = cursorStateRef.current;
      const el = cursorRef.current;
      if (!el) return;
      el.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0)`;
      el.classList.toggle("is-on", c.on);
      el.classList.toggle("is-view", c.view && !c.link);
      el.classList.toggle("is-link", c.link);
    };

    const stepCursor = () => {
      const c = cursorStateRef.current;
      c.x += (c.tx - c.x) * 0.18;
      c.y += (c.ty - c.y) * 0.18;
      updateCursorDOM();
      if (Math.abs(c.tx - c.x) > 0.2 || Math.abs(c.ty - c.y) > 0.2) {
        c.raf = requestAnimationFrame(stepCursor);
      } else {
        c.raf = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = stage.getBoundingClientRect();
      const c = cursorStateRef.current;
      c.tx = e.clientX - rect.left;
      c.ty = e.clientY - rect.top;
      if (!c.on) {
        c.x = c.tx;
        c.y = c.ty;
        c.on = true;
      }
      const target = e.target as HTMLElement | null;
      c.view = Boolean(target?.closest("[data-rw-zoom]"));
      c.link = Boolean(target?.closest("[data-rw-pin], [data-rw-go]"));
      updateCursorDOM();
      if (!c.raf) c.raf = requestAnimationFrame(stepCursor);
    };

    const onLeave = () => {
      const c = cursorStateRef.current;
      c.on = false;
      c.view = false;
      c.link = false;
      updateCursorDOM();
    };

    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    return () => {
      stage.classList.remove("rw--cursor");
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      if (cursorStateRef.current.raf) cancelAnimationFrame(cursorStateRef.current.raf);
    };
  }, []);

  // Keyboard Navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && detailProduct) {
        setDetailProduct(null);
        return;
      }
      if (e.key === "Escape" && isZoomed) {
        setIsZoomed(false);
        return;
      }
      if (document.activeElement === stageRef.current) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          nextLook();
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          prevLook();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detailProduct, isZoomed, nextLook, prevLook]);

  // Pointer Drag on Stage
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("[data-rw-lb]")) return;
    const p = physicsRef.current;
    p.startX = e.clientX;
    p.startY = e.clientY;
    p.startTarget = p.target;
    p.samples = [{ x: e.clientX, t: performance.now() }];
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.samples.length) return;
    if (e.pointerType === "mouse" && e.buttons === 0 && p.dragging) {
      p.dragging = false;
      setIsDragging(false);
      moveTo(Math.round(p.target));
      return;
    }

    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;

    if (!p.dragging) {
      if (Math.abs(dy) > 10) {
        p.samples = [];
        return;
      }
      if (Math.abs(dx) > 8 && Math.abs(dx) > 1.2 * Math.abs(dy)) {
        p.dragging = true;
        setIsDragging(true);
        stageRef.current?.setPointerCapture(e.pointerId);
      } else {
        return;
      }
    }

    p.target = p.startTarget - dx / p.unit;
    p.cur = p.target;
    p.vel = 0;
    p.samples.push({ x: e.clientX, t: performance.now() });
    if (p.samples.length > 6) p.samples.shift();
    setIsStill(false);
    renderBodies(false);
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.dragging) {
      p.samples = [];
      return;
    }
    p.dragging = false;
    setIsDragging(false);
    p.suppressClickUntil = performance.now() + 60;

    const first = p.samples[0];
    const last = p.samples[p.samples.length - 1];
    p.samples = [];
    const dt = Math.max(1, last.t - first.t);
    const vx = (last.x - first.x) / dt;
    const from = Math.round(p.startTarget);

    if (window.innerWidth <= 749) {
      const dx = e.clientX - p.startX;
      if (Math.abs(dx) > 30 || Math.abs(vx) > 0.3) {
        moveTo(from + (dx > 0 ? -1 : 1));
      } else {
        moveTo(from);
      }
    } else {
      let next = Math.round(p.target - (vx * 160) / p.unit);
      if (next === from && Math.abs(vx) > 0.3) {
        next = from + (vx > 0 ? -1 : 1);
      }
      next = Math.max(from - 2, Math.min(from + 2, next));
      moveTo(next);
    }
  };

  const handleStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const p = physicsRef.current;
    const now = performance.now();
    if (now < p.wheelLockUntil) return;
    p.wheelAcc += e.deltaX;
    if (Math.abs(p.wheelAcc) > 45) {
      if (p.wheelAcc > 0) nextLook();
      else prevLook();
      p.wheelAcc = 0;
      p.wheelLockUntil = now + 520;
    }
  };

  const hotSelect = (slotNumber: number, scrollRow = false) => {
    setEngaged(true);
    setIsPlaying(false);
    setHotSlot(slotNumber);
    if (scrollRow) {
      const card = cardRefs.current[slotNumber - 1];
      const list = panelListRef.current;
      if (card && list) {
        card.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    }
  };

  const siteName = lang === "zh" ? settings.site_name_zh : settings.site_name_en;

  const openBagDialog = () => {
    bagDialogRef.current?.showModal();
  };

  const copyShortlistToClipboard = async () => {
    const lines = [
      `${siteName} — 意向商品清单（仅展示，不在线付款）`,
      ...shortlistDetailed.map(
        ({ product, entry }) =>
          `- ${lang === "zh" ? product.name_zh : product.name_en} × ${entry.quantity} (${formatPrice(product.price)})`,
      ),
      `参考小计：${formatPrice(shortlistSubtotal)}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      showToast(lang === "zh" ? "清单已复制，可直接发送给私人 QQ / 微信" : "Shortlist copied");
    } catch {
      // ignore clipboard denial
    }
  };

  const openProductDetail = useCallback((product: Product) => {
    setEngaged(true);
    setIsPlaying(false);
    setIsZoomed(false);
    setDetailProduct(product);
  }, []);

  const renderShowcaseCard = (product: Product, interactivePins = false) => {
    const title = lang === "zh" ? product.name_zh : product.name_en;
    const cat = categoryMap.get(product.category_id);
    const catName = cat ? (lang === "zh" ? cat.name_zh : cat.name_en) : "";

    return (
      <div className="rw-showcase-card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
          <span className={`status-badge status-${product.status}`}>
            {t.statuses[product.status]}
          </span>
          <div className="rw-showcase-icon-badge liquid-glass-pill">
            <EntityIcon value={product.icon} size={26} />
          </div>
        </div>

        <div className="rw-showcase-img-wrap">
          {product.cover_image ? (
            <img src={resolveAssetUrl(product.cover_image)} alt={title} draggable={false} />
          ) : (
            <EntityIcon value={product.icon} size={84} />
          )}
        </div>

        <div className="rw-showcase-meta">
          <div style={{ minWidth: 0, textAlign: "left" }}>
            {catName && (
              <div style={{ fontSize: 10, color: "#66625c", textTransform: "uppercase", letterSpacing: "0.1em" }}>
                {catName}
              </div>
            )}
            <div
              className="liquid-glass-text"
              style={{
                fontWeight: 600,
                fontSize: 13.5,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                maxWidth: "100%",
              }}
            >
              {title}
            </div>
          </div>
          <span className="tabular-nums liquid-glass-text" style={{ fontWeight: 700, fontSize: 16 }}>
            {formatPrice(product.price)}
          </span>
        </div>

        {interactivePins &&
          activeCollectionPieces.map((piece, idx) => {
            const coords = [
              { left: "50%", top: "24%" },
              { left: "48%", top: "55%" },
              { left: "46%", top: "82%" },
            ][idx] || { left: "50%", top: "50%" };
            const pieceTitle = lang === "zh" ? piece.name_zh : piece.name_en;

            return (
              <button
                key={piece.id}
                type="button"
                className={`rw-pin ${hotSlot === idx + 1 ? "is-hot" : ""}`}
                data-rw-pin={idx + 1}
                data-tip={`${pieceTitle} · ${formatPrice(piece.price)}`}
                style={{ left: coords.left, top: coords.top }}
                aria-label={`${idx + 1}: ${pieceTitle}`}
                onClick={(e) => {
                  e.stopPropagation();
                  hotSelect(idx + 1, true);
                }}
              >
                <span className="rw-pin-dot">{idx + 1}</span>
              </button>
            );
          })}
      </div>
    );
  };

  return (
    <div id="runway" className={`rw-page ${isStill ? "rw--still" : ""} ${isZoomed ? "rw--zoom" : ""}`}>
      {/* Single-Screen Runway 3D Ring Showcase */}
      <div style={{ flex: "1 1 auto", display: "flex", flexDirection: "column" }}>
        <section className="rw-sticky">
          <div className="rw-grid">
            {/* Left Stage */}
            <div className="rw-left">
              <div className="rw-head">
                <div className="rw-intro">
                  <div className="rw-title-glass">
                    <h2 className="rw-title liquid-glass-text">
                      {lang === "zh" ? "xiaoqu的ai小铺" : "xiaoqu's AI Shop"}
                    </h2>
                  </div>
                  <p className="rw-sub">
                    {lang === "zh"
                      ? "拖拽或点击旋转 3D 商品陈列环，点击正面展示卡或商品图标可查看卖点、详细描述与私人联系方式。"
                      : "Drag or click to turn the 3D product ring. Tap the front showcase or any product icon to view highlights, details, and private contact."}
                  </p>
                </div>

                {/* Compact Liquid Glass Category Pills + Shortlist Bag Button */}
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="button"
                    className="liquid-glass-pill"
                    onClick={() => handleSelectCategory("all")}
                    style={{
                      height: 32,
                      padding: "0 12px",
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      background:
                        selectedCategoryId === "all" ? "#151413" : undefined,
                      color: selectedCategoryId === "all" ? "#ffffff" : "#151413",
                    }}
                  >
                    <EntityIcon value="sparkles" size={13} />
                    <span className={selectedCategoryId === "all" ? "" : "liquid-glass-text"}>
                      {t.allCategories}
                    </span>
                  </button>
                  {parentCategories.map((cat) => {
                    const active = selectedCategoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        className="liquid-glass-pill"
                        onClick={() => handleSelectCategory(cat.id)}
                        style={{
                          height: 32,
                          padding: "0 12px",
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          background: active ? "#151413" : undefined,
                          color: active ? "#ffffff" : "#151413",
                        }}
                      >
                        <EntityIcon value={cat.icon} size={13} />
                        <span className={active ? "" : "liquid-glass-text"}>
                          {lang === "zh" ? cat.name_zh : cat.name_en}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    className="liquid-glass-pill"
                    aria-label="Open inquiry shortlist"
                    onClick={openBagDialog}
                    style={{
                      height: 32,
                      padding: "0 12px",
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <ShoppingBag size={14} strokeWidth={1.6} />
                    <span className="tabular-nums" data-cart-count>
                      {lang === "zh" ? `意向清单 (${totalBagCount})` : `Shortlist (${totalBagCount})`}
                    </span>
                  </button>
                </div>
              </div>

              <div
                ref={stageRef}
                tabIndex={0}
                role="region"
                aria-roledescription="carousel"
                aria-label="Product showcase carousel"
                className={`rw-stage ${isDragging ? "is-dragging" : ""} ${sweepKey ? "is-sweep" : ""}`}
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onPointerCancel={handleStagePointerUp}
                onWheel={handleStageWheel}
              >
                {/* 3D Queue Bodies */}
                <div className="rw-actors">
                  {Array.from({ length: bodyCount }).map((_, bodyIdx) => {
                    const lookIdx = bodyIdx % lookCount;
                    const product = looks[lookIdx];
                    if (!product) return null;
                    const rank = wrapIndex(bodyIdx - Math.round(physicsRef.current.target), bodyCount);
                    const signedRank = rank > bodyCount / 2 ? rank - bodyCount : rank;

                    return (
                      <div
                        key={`body-${selectedCategoryId}-${bodyIdx}`}
                        ref={(el) => {
                          bodyRefs.current[bodyIdx] = el;
                        }}
                        className="rw-model"
                      >
                        <span className="rw-shadow" />
                        <div className="rw-figure">
                          {renderShowcaseCard(product)}
                          <button
                            type="button"
                            className="rw-hit"
                            data-rw-go={bodyIdx}
                            aria-label={lang === "zh" ? product.name_zh : product.name_en}
                            onClick={() => {
                              if (performance.now() < physicsRef.current.suppressClickUntil) return;
                              if (signedRank === 0) {
                                openProductDetail(product);
                              } else {
                                moveTo(Math.round(physicsRef.current.target) + signedRank);
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="rw-showcase-icon-hit"
                            data-rw-zoom
                            aria-label={
                              lang === "zh"
                                ? `查看 ${product.name_zh} 卖点与详情`
                                : `View ${product.name_en} details`
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              if (performance.now() < physicsRef.current.suppressClickUntil) return;
                              openProductDetail(product);
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Front Hero */}
                <div className="rw-heroes">
                  {looks.map((product, idx) => (
                    <div
                      key={`hero-${selectedCategoryId}-${product.id}`}
                      className={`rw-hero ${idx === activeIndex ? "is-on" : ""}`}
                    >
                      <span className="rw-shadow" />
                      <div className="rw-figure">
                        {renderShowcaseCard(product)}
                        <button
                          type="button"
                          className="rw-zoom"
                          data-rw-zoom
                          aria-label={`View ${lang === "zh" ? product.name_zh : product.name_en}`}
                          onClick={() => {
                            if (performance.now() < physicsRef.current.suppressClickUntil) return;
                            openProductDetail(product);
                          }}
                        />
                        <button
                          type="button"
                          className="rw-showcase-icon-hit"
                          data-rw-zoom
                          aria-label={
                            lang === "zh"
                              ? `查看 ${product.name_zh} 卖点与详情`
                              : `View ${product.name_en} details`
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            if (performance.now() < physicsRef.current.suppressClickUntil) return;
                            openProductDetail(product);
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Light Sweep */}
                <span key={sweepKey} className="rw-sweep" />

                {/* Custom Cursor */}
                <span ref={cursorRef} className="rw-cursor">
                  <span className="rw-cursor-in">
                    <span className="rw-cursor-label rw-cursor-drag">Drag</span>
                    <span className="rw-cursor-label rw-cursor-view">View</span>
                  </span>
                </span>
              </div>

              {/* Controls Row */}
              {looks.length > 0 && (
                <div className="rw-controls">
                  <button
                    type="button"
                    className="rw-icon-btn rw-icon-prev"
                    aria-label="Previous look"
                    onClick={prevLook}
                  >
                    <ArrowLeft size={18} strokeWidth={1.4} />
                  </button>

                  <div className="rw-ticks">
                    {looks.map((product, idx) => {
                      const isCurrent = idx === activeIndex;
                      const isPast = idx < activeIndex;
                      const num = String(idx + 1).padStart(2, "0");
                      const label = lang === "zh" ? product.name_zh : product.name_en;

                      return (
                        <button
                          key={`tick-${product.id}-${isCurrent ? tickRunKey : 0}`}
                          type="button"
                          className={`rw-tick ${isPast ? "is-past" : ""} ${
                            isCurrent && isPlaying && !engaged && !panelHover && !isZoomed ? "is-run" : ""
                          }`}
                          aria-current={isCurrent ? "true" : "false"}
                          aria-label={`${num}: ${label}`}
                          onClick={() => goToLook(idx)}
                        >
                          <span className="rw-tick-bar" />
                          <span className="rw-tick-label">
                            {num}
                            <span className="rw-tick-name">&nbsp;&nbsp;{label}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    className="rw-icon-btn"
                    aria-pressed={isPlaying}
                    aria-label="Autoplay"
                    onClick={() => {
                      if (!isPlaying) setEngaged(false);
                      setIsPlaying((p) => !p);
                    }}
                  >
                    {isPlaying && !engaged ? <Pause size={14} /> : <Play size={14} />}
                  </button>

                  <button
                    type="button"
                    className="rw-icon-btn rw-icon-next"
                    aria-label="Next look"
                    onClick={nextLook}
                  >
                    <ArrowRight size={18} strokeWidth={1.4} />
                  </button>
                </div>
              )}

              {/* View Popup (Lightbox with Numbered Product Pins) */}
              {activeLookProduct && (
                <div
                  className="rw-lb"
                  data-rw-lb
                  role="region"
                  aria-label="View product"
                  aria-hidden={!isZoomed}
                >
                  <div className="rw-lb-top">
                    <p style={{ margin: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                      <span
                        style={{
                          fontSize: 10,
                          letterSpacing: "0.2em",
                          textTransform: "uppercase",
                          color: "#66625c",
                        }}
                      >
                        {lang === "zh" ? "陈列编号" : "Showcase"} {String(activeIndex + 1).padStart(2, "0")}
                      </span>
                      <span className="liquid-glass-text" style={{ fontSize: 22, fontWeight: 600 }}>
                        {lang === "zh" ? activeLookProduct.name_zh : activeLookProduct.name_en}
                      </span>
                    </p>

                    <button
                      type="button"
                      className="rw-lb-close"
                      aria-label="Close"
                      onClick={() => setIsZoomed(false)}
                    >
                      <X size={18} strokeWidth={1.5} />
                    </button>
                  </div>

                  <div
                    className="rw-lb-stage"
                    onClick={(e) => {
                      if (e.target === e.currentTarget) setIsZoomed(false);
                    }}
                  >
                    <div className="rw-lb-model">{renderShowcaseCard(activeLookProduct, true)}</div>
                  </div>

                  <p className="rw-lb-hint">
                    {lang === "zh"
                      ? "点击圆点定位右侧关联商品或点击名称查看参数"
                      : "Tap a dot to highlight the piece in the panel"}
                  </p>
                </div>
              )}
            </div>

            {/* Right Panel ("当期精选清单") */}
            <aside
              className="rw-panel"
              onMouseEnter={() => setPanelHover(true)}
              onMouseLeave={() => setPanelHover(false)}
            >
              <div className="rw-panel-inner">
                <div className="rw-panel-head">
                  <h2 className="rw-panel-title liquid-glass-text">
                    {lang === "zh" ? "当期精选清单" : "In this showcase"}
                  </h2>
                  <span className="rw-label">
                    {activeCollectionPieces.length} {lang === "zh" ? "件商品" : "pieces"}
                  </span>
                </div>

                <ul ref={panelListRef} className="rw-items" role="list">
                  {activeCollectionPieces.map((piece, idx) => {
                    const cat = categoryMap.get(piece.category_id);
                    const catName = cat ? (lang === "zh" ? cat.name_zh : cat.name_en) : "";
                    const title = lang === "zh" ? piece.name_zh : piece.name_en;
                    const isAdded = Boolean(justAddedIds[piece.id]);
                    const showTag = piece.status === "new" || piece.status === "hot";

                    return (
                      <li
                        key={`panel-${piece.id}`}
                        ref={(el) => {
                          cardRefs.current[idx] = el;
                        }}
                        className={`rw-item ${hotSlot === idx + 1 ? "is-hot" : ""}`}
                        onMouseEnter={() => setHotSlot(idx + 1)}
                        onMouseLeave={() => setHotSlot(null)}
                      >
                        {showTag && (
                          <span className="rw-tag">
                            <span className="rw-tag-text">{t.statuses[piece.status]}</span>
                          </span>
                        )}

                        <div
                          className="rw-media"
                          onClick={() => setDetailProduct(piece)}
                        >
                          {piece.cover_image ? (
                            <img src={resolveAssetUrl(piece.cover_image)} alt="" loading="lazy" />
                          ) : (
                            <div
                              style={{
                                width: "100%",
                                height: "100%",
                                display: "grid",
                                placeItems: "center",
                              }}
                            >
                              <EntityIcon value={piece.icon} size={28} />
                            </div>
                          )}
                          <span className="rw-num">{idx + 1}</span>
                        </div>

                        <div className="rw-info">
                          <span className="rw-type">
                            <EntityIcon value={piece.icon} size={12} />
                            <span>{catName}</span>
                          </span>
                          <button
                            type="button"
                            className="rw-name"
                            onClick={() => setDetailProduct(piece)}
                          >
                            {title}
                          </button>
                          <span className="rw-price">{formatPrice(piece.price)}</span>
                        </div>

                        <button
                          type="button"
                          className={`rw-add ${isAdded ? "is-added" : ""}`}
                          aria-label={`Save ${title} to shortlist`}
                          onClick={() => addToShortlist(piece)}
                        >
                          {isAdded ? <Check size={18} /> : <Plus size={18} strokeWidth={1.3} />}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="rw-bundle">
                  <div className="rw-bundle-row">
                    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                      <span style={{ fontSize: 13, fontWeight: 500 }}>
                        {lang === "zh" ? "本组展示参考合计" : "Collection reference"}
                      </span>
                      <span style={{ fontSize: 11, color: "#66625c" }}>
                        {lang === "zh"
                          ? "不提供线上支付 · 购买请联系私人 QQ / 微信"
                          : "Showcase only · Contact privately to buy"}
                      </span>
                    </div>
                    <strong className="tabular-nums liquid-glass-text" style={{ fontSize: 18, fontWeight: 700 }}>
                      {formatPrice(collectionTotal)}
                    </strong>
                  </div>

                  <button
                    type="button"
                    className="rw-cta"
                    onClick={() => {
                      setContactProductName(
                        activeLookProduct
                          ? lang === "zh"
                            ? activeLookProduct.name_zh
                            : activeLookProduct.name_en
                          : undefined,
                      );
                      setContactOpen(true);
                    }}
                  >
                    <MessageCircle size={16} />
                    <span>{t.contactToBuy}</span>
                    <ArrowRight size={16} strokeWidth={1.4} />
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </div>

      {/* Pure Read-Only Customer Footer (Zero Admin Links) */}
      <footer
        style={{
          borderTop: "1px solid rgba(200, 204, 212, 0.55)",
          background: "rgba(255, 255, 255, 0.65)",
          backdropFilter: "blur(20px)",
          padding: "14px 40px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          fontSize: 12,
          color: "#66625c",
        }}
      >
        <span>
          © {new Date().getFullYear()} {siteName} · {t.readOnlyFooter}
        </span>
        <span style={{ fontSize: 12, color: "#66625c" }}>
          {t.noPurchaseBadge}
        </span>
      </footer>

      {/* Inquiry Shortlist Bag Dialog */}
      <dialog
        ref={bagDialogRef}
        id="bag-dialog"
        className="rw-bag-dialog"
        onClick={(e) => {
          if (e.target === bagDialogRef.current) bagDialogRef.current.close();
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
          <h2 className="liquid-glass-text" style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>
            {lang === "zh" ? "意向商品清单" : "Inquiry Shortlist"}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => bagDialogRef.current?.close()}
            style={{
              width: 40,
              height: 40,
              background: "transparent",
              border: 0,
              fontSize: 24,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>

        <p style={{ margin: "10px 0 18px", fontSize: 12, color: "#66625c", lineHeight: 1.55 }}>
          {lang === "zh"
            ? "提示：此清单仅用于记录意向商品，本网站不提供在线支付或下单功能；可复制清单后通过私人联系方式沟通购买。"
            : "Local shortlist only. No online payment or checkout is collected here."}
        </p>

        {shortlistDetailed.length === 0 ? (
          <p style={{ fontSize: 13, color: "#66625c", padding: "18px 0" }}>
            {lang === "zh"
              ? "清单为空，点击商品旁的「+」即可保存意向商品。"
              : "Your shortlist is empty."}
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {shortlistDetailed.map(({ entry, product }) => {
              const title = lang === "zh" ? product.name_zh : product.name_en;
              return (
                <div
                  key={product.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "60px 1fr auto",
                    gap: 16,
                    alignItems: "center",
                    padding: "14px 0",
                    borderBottom: "1px solid #e5e5e5",
                  }}
                >
                  <div
                    style={{
                      width: 60,
                      height: 68,
                      background: "#f6f6f6",
                      display: "grid",
                      placeItems: "center",
                      overflow: "hidden",
                    }}
                  >
                    {product.cover_image ? (
                      <img
                        src={resolveAssetUrl(product.cover_image)}
                        alt={title}
                        style={{ width: "100%", height: "100%", objectFit: "contain" }}
                      />
                    ) : (
                      <EntityIcon value={product.icon} size={24} />
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>
                      <EntityIcon value={product.icon} size={14} />
                      <span>{title}</span>
                    </div>
                    <div style={{ fontSize: 12, color: "#66625c", marginTop: 4 }}>
                      {lang === "zh" ? `数量 ${entry.quantity}` : `Qty ${entry.quantity}`} ·{" "}
                      {formatPrice(product.price)}
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label={`Remove ${title}`}
                    onClick={() => removeFromShortlist(product.id)}
                    style={{
                      background: "transparent",
                      border: 0,
                      fontSize: 18,
                      padding: 10,
                      cursor: "pointer",
                    }}
                  >
                    ×
                  </button>
                </div>
              );
            })}

            <p style={{ textAlign: "right", fontSize: 15, padding: "14px 0", margin: 0 }}>
              {lang === "zh" ? "参考小计：" : "Reference subtotal: "}
              <strong className="tabular-nums">{formatPrice(shortlistSubtotal)}</strong>
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button
                type="button"
                className="rw-cta"
                onClick={() => {
                  void copyShortlistToClipboard();
                  bagDialogRef.current?.close();
                  setContactProductName(
                    shortlistDetailed
                      .map((r) => (lang === "zh" ? r.product.name_zh : r.product.name_en))
                      .join("、"),
                  );
                  setContactOpen(true);
                }}
              >
                <Copy size={15} />
                <span>
                  {lang === "zh"
                    ? "复制清单并联系私人购买"
                    : "Copy Shortlist & Private Contact"}
                </span>
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* Toast */}
      <div className={`rw-toast ${toastOn ? "is-on" : ""}`} role="status" aria-live="polite">
        {toastMsg}
      </div>

      {/* Product Detail & Contact Sheets */}
      <ProductDetailSheet
        product={detailProduct}
        categories={categories}
        settings={settings}
        lang={lang}
        onClose={() => setDetailProduct(null)}
        onOpenContact={(name) => {
          setDetailProduct(null);
          setContactProductName(name);
          setContactOpen(true);
        }}
      />

      <ContactSheet
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        settings={settings}
        lang={lang}
        highlightedProductName={contactProductName}
      />
    </div>
  );
};
