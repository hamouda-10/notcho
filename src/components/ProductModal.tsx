import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { Product, formatEgp } from '../data/products';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddMultiple: (product: Product, qty: number) => void;
}

export default function ProductModal({
  product,
  onClose,
  onAddMultiple,
}: ProductModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (product) {
      setQty(1);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [product]);

  return (
    <dialog
      ref={dialogRef}
      className="noccio-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current || (e.target as HTMLElement).dataset.backdrop === 'true') {
          onClose();
        }
      }}
      aria-labelledby="pdp-title"
    >
      {product && (
        <div className="modal-center-wrap" data-backdrop="true">
          <div className="product-modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="bg-[#fde9ae] flex items-center justify-center p-6 border-b-2 lg:border-b-0 lg:border-l-2 border-[#9b1013]">
              <img
                src={product.image}
                alt={product.name}
                className="w-full max-w-[320px] max-h-[440px] object-contain"
                style={product.isSignatureBox ? { mixBlendMode: 'darken' } : undefined}
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="p-7 lg:p-9 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-body text-[17px] text-[#9b1013]/80 m-0">
                      {product.subtitle}
                    </p>
                    <h2
                      id="pdp-title"
                      className="font-display font-bold text-[clamp(30px,3.2vw,44px)] leading-[1.15] text-[#9b1013] mt-1 m-0"
                    >
                      {product.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="إغلاق النافذة"
                    className="qty-btn shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-baseline gap-3 mt-4 pb-4 border-b-2 border-[#9b1013]">
                  <span className="font-display font-bold text-[34px] text-[#9b1013] tabular-nums">
                    {formatEgp(product.priceEgp)}
                  </span>
                  {product.originalPriceEgp && (
                    <span className="font-body text-[20px] line-through text-[#9b1013]/60 tabular-nums">
                      {formatEgp(product.originalPriceEgp)}
                    </span>
                  )}
                </div>

                <p className="font-body italic text-[20px] leading-[1.6] text-[#9b1013] mt-5 m-0">
                  {product.description}
                </p>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-[#9b1013]/25 text-[#9b1013]">
                  <div>
                    <dt className="text-[15px] opacity-75">الوزن</dt>
                    <dd className="font-display font-bold text-[20px] m-0">{product.weight}</dd>
                  </div>
                  <div>
                    <dt className="text-[15px] opacity-75">الحصص</dt>
                    <dd className="font-display font-bold text-[20px] m-0">{product.servings}</dd>
                  </div>
                  <div>
                    <dt className="text-[15px] opacity-75">التحضير</dt>
                    <dd className="font-display font-bold text-[20px] m-0">{product.prepTime}</dd>
                  </div>
                  <div>
                    <dt className="text-[15px] opacity-75">الحرارة</dt>
                    <dd className="font-display font-bold text-[20px] m-0">{product.spiceLevel}</dd>
                  </div>
                </dl>

                <div className="mt-5 text-[17px] leading-[1.55] text-[#9b1013]">
                  <strong className="font-display">المكونات:</strong> {product.ingredients}
                </div>
              </div>

              <div className="pt-4 border-t-2 border-[#9b1013] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="تقليل الكمية"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-display font-bold text-[26px] min-w-[2ch] text-center tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => setQty((q) => Math.min(20, q + 1))}
                    aria-label="زيادة الكمية"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  className="btn red flex-1 min-w-[200px]"
                  onClick={() => {
                    onAddMultiple(product, qty);
                    onClose();
                  }}
                >
                  أضف للسلة · {formatEgp(product.priceEgp * qty)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
