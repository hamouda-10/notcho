import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  PRODUCTS,
  Product,
  ProductCategory,
  formatEgp,
} from '../data/products';

interface ShopSectionProps {
  onAdd: (product: Product) => void;
  onInspect: (product: Product) => void;
  addedId: string | null;
}

function SignatureBoxMedia({
  product,
  onInspect,
}: {
  product: Product;
  onInspect: (p: Product) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playingRef = useRef(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Preload switches from none to auto within 600px of viewport
  useEffect(() => {
    const el = wrapRef.current;
    const vid = videoRef.current;
    if (!el || !vid || reducedMotion) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          vid.preload = 'auto';
          io.disconnect();
        }
      },
      { rootMargin: '600px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  const playOnce = () => {
    const vid = videoRef.current;
    if (!vid || reducedMotion || playingRef.current) return;
    playingRef.current = true;
    vid.currentTime = 0;
    vid.playbackRate = 1.8;
    vid.play().catch(() => {
      playingRef.current = false;
    });
  };

  return (
    <div
      ref={wrapRef}
      className="box-media"
      onMouseEnter={playOnce}
      onClick={() => {
        playOnce();
        onInspect(product);
      }}
      role="button"
      tabIndex={0}
      aria-label={`عرض تفاصيل ${product.name}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onInspect(product);
        }
      }}
    >
      {product.video && !reducedMotion ? (
        <video
          ref={videoRef}
          src={product.video}
          poster={product.image}
          muted
          playsInline
          preload="none"
          onEnded={() => {
            playingRef.current = false;
          }}
          style={{ left: product.clipShiftLeft || '-13%' }}
          aria-label={`علبة ${product.name}`}
        />
      ) : (
        <img
          src={product.image}
          alt={`علبة ${product.name}`}
          style={{ left: product.clipShiftLeft || '-13%' }}
          referrerPolicy="no-referrer"
        />
      )}
    </div>
  );
}

export default function ShopSection({ onAdd, onInspect, addedId }: ShopSectionProps) {
  const [category, setCategory] = useState<ProductCategory>('all');
  const [query, setQuery] = useState('');

  const signatureBoxes = useMemo(
    () => PRODUCTS.filter((p) => p.isSignatureBox),
    []
  );

  const extendedCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      const catMatch = category === 'all' || p.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <section className="shop" id="shop" aria-labelledby="shop-heading">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex flex-col gap-4">
          <h2 id="shop-heading" className="shop-head">
            ثلاثة أشكال،
            <br />
            صوص واحد.
          </h2>
          <p className="font-body italic text-[21px] text-[#9b1013] max-w-[34em]">
            مرّر الماوس فوق أي عبوة لترى الغطاء يُفتح والمكرونة تقفز منها، أو اضغط لعرض المكونات والتفاصيل الكاملة.
          </p>
        </div>

        {/* The 3 iconic animated box clips */}
        <div className="box-grid">
          {signatureBoxes.map((product) => {
            const isAdded = addedId === product.id;
            return (
              <article key={product.id} className="box-card">
                <SignatureBoxMedia product={product} onInspect={onInspect} />

                <div className="box-rule">
                  <h3 className="box-name">{product.name}</h3>
                  <span className="box-price tabular-nums">{formatEgp(product.priceEgp)}</span>
                </div>

                <p className="box-desc">{product.description}</p>

                <div className="box-actions">
                  <button
                    type="button"
                    className="btn red"
                    onClick={() => onAdd(product)}
                  >
                    {isAdded ? 'تمت الإضافة' : 'أضف للسلة'}
                  </button>
                  <button
                    type="button"
                    className="font-display font-bold text-[19px] text-[#9b1013] underline underline-offset-4 decoration-2 cursor-pointer px-2 py-2 bg-transparent border-0"
                    onClick={() => onInspect(product)}
                  >
                    التفاصيل
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Extended Egyptian Catalog */}
        <div
          id="catalog"
          className="mt-[clamp(76px,10vw,136px)] pt-[clamp(48px,6vw,76px)] border-t-2 border-[#9b1013]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <h2 className="font-display font-bold text-[clamp(38px,5.6vw,88px)] leading-[1.12] text-[#9b1013] m-0">
                كل منتجات نوتشو
              </h2>
              <p className="font-body italic text-[20px] text-[#9b1013] mt-3 max-w-[36em]">
                اختيارات إضافية من المكرونة، برطمانات الصوص الجاهز، الفول السوداني المجروش وبوكسات التوفير — بأسعار شاملة الجنيه المصري.
              </p>
            </div>

            {/* Clean search box */}
            <div className="relative w-full lg:w-[320px] shrink-0">
              <label htmlFor="catalog-search" className="sr-only">
                ابحث في المنتجات
              </label>
              <input
                id="catalog-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث عن مكرونة أو صوص..."
                className="field-input pr-11 pl-10"
              />
              <Search
                className="w-5 h-5 text-[#9b1013] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9b1013] p-1 cursor-pointer bg-transparent border-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive category filter buttons */}
          <div
            className="flex flex-wrap items-center gap-3 pb-8 border-b-2 border-[#9b1013]/20"
            role="tablist"
            aria-label="تصنيفات المنتجات"
          >
            {CATEGORY_LABELS.map((cat) => {
              const active = category === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat.key)}
                  className={`font-display font-bold text-[19px] px-6 py-2.5 rounded-full cursor-pointer border-2 border-[#9b1013] whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#9b1013] text-[#fde9ae]'
                      : 'bg-transparent text-[#9b1013] hover:bg-[#9b1013]/10'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Product Grid */}
          {extendedCatalog.length === 0 ? (
            <div className="py-20 text-center">
              <p className="font-display font-bold text-[28px] text-[#9b1013]">
                لا توجد منتجات مطابقة لبحثك حالياً.
              </p>
              <button
                type="button"
                className="btn red mt-6"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                }}
              >
                عرض كل المنتجات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-[clamp(24px,4vw,60px)] gap-y-[clamp(40px,5vw,68px)] mt-10">
              {extendedCatalog.map((product) => {
                const isAdded = addedId === product.id;
                return (
                  <article key={`cat-${product.id}`} className="box-card">
                    <div
                      className="catalog-media"
                      onClick={() => onInspect(product)}
                      role="button"
                      tabIndex={0}
                      aria-label={`عرض تفاصيل ${product.name}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onInspect(product);
                        }
                      }}
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-4 text-[16px] font-body text-[#9b1013]/85">
                      <span>{product.weight} · {product.servings}</span>
                      {product.tag ? <span>{product.tag}</span> : null}
                    </div>

                    <div className="box-rule !mt-2">
                      <h3 className="box-name leading-[1.2]">{product.name}</h3>
                      <div className="flex items-baseline gap-2 shrink-0">
                        {product.originalPriceEgp && (
                          <span className="font-body text-[17px] line-through opacity-65 tabular-nums">
                            {formatEgp(product.originalPriceEgp)}
                          </span>
                        )}
                        <span className="box-price tabular-nums">{formatEgp(product.priceEgp)}</span>
                      </div>
                    </div>

                    <p className="box-desc">{product.subtitle}</p>

                    <div className="box-actions">
                      <button
                        type="button"
                        className="btn red"
                        onClick={() => onAdd(product)}
                      >
                        {isAdded ? 'تمت الإضافة' : 'أضف للسلة'}
                      </button>
                      <button
                        type="button"
                        className="font-display font-bold text-[19px] text-[#9b1013] underline underline-offset-4 decoration-2 cursor-pointer px-2 py-2 bg-transparent border-0"
                        onClick={() => onInspect(product)}
                      >
                        التفاصيل
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Quiet shipping & payment strip inside butter shop */}
          <div className="mt-16 pt-8 border-t-2 border-[#9b1013] flex flex-col md:flex-row md:items-center justify-between gap-4 text-[#9b1013]">
            <p className="font-display font-bold text-[22px] m-0">
              شحن مجاني لجميع المحافظات للطلبات فوق ٦٠٠ ج.م
            </p>
            <p className="font-body italic text-[19px] m-0">
              نقبل: الدفع عند الاستلام · إنستا باي · فودافون كاش · فوري · ميزة وفيزا
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
