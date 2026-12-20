import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  Check,
  Copy,
  CreditCard,
  History,
  Minus,
  Plus,
  Smartphone,
  Store,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  EGYPT_GOVERNORATES,
  FREE_SHIPPING_THRESHOLD,
  PAYMENT_METHODS,
  PROMO_CODES,
  PaymentMethodId,
  Product,
  formatEgp,
} from '../data/products';

export interface BagItem {
  product: Product;
  qty: number;
}

export interface SavedOrder {
  id: string;
  dateLabel: string;
  customerName: string;
  phone: string;
  governorate: string;
  address: string;
  paymentMethod: PaymentMethodId;
  paymentRef?: string;
  items: Array<{ id: string; name: string; qty: number; priceEgp: number }>;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  eta: string;
}

interface BagDialogProps {
  open: boolean;
  items: BagItem[];
  orders: SavedOrder[];
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onOrderPlaced: (order: SavedOrder) => void;
}

type BagView = 'cart' | 'checkout' | 'success' | 'orders';

const METHOD_ICON: Record<PaymentMethodId, typeof Banknote> = {
  cod: Banknote,
  instapay: Zap,
  wallet: Smartphone,
  card: CreditCard,
  fawry: Store,
};

export default function BagDialog({
  open,
  items,
  orders,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderPlaced,
}: BagDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [view, setView] = useState<BagView>('cart');

  // Promo code state
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);

  // Checkout state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState(EGYPT_GOVERNORATES[0].name);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('cod');
  const [walletSender, setWalletSender] = useState('');
  const [instaSender, setInstaSender] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [latestOrder, setLatestOrder] = useState<SavedOrder | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      if (view === 'success' && items.length > 0) setView('cart');
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, items.length, view]);

  const subtotal = useMemo(
    () => items.reduce((sum, it) => sum + it.product.priceEgp * it.qty, 0),
    [items]
  );

  const govInfo = useMemo(
    () =>
      EGYPT_GOVERNORATES.find((g) => g.name === governorate) ||
      EGYPT_GOVERNORATES[0],
    [governorate]
  );

  const promoObj = appliedPromo ? PROMO_CODES[appliedPromo] : null;
  const discount = useMemo(() => {
    if (!promoObj) return 0;
    if (promoObj.type === 'percent') return Math.round((subtotal * promoObj.value) / 100);
    if (promoObj.type === 'fixed') return Math.min(subtotal, promoObj.value);
    return 0;
  }, [promoObj, subtotal]);

  const freeShipping =
    subtotal >= FREE_SHIPPING_THRESHOLD || promoObj?.type === 'freeship';
  const shipping = items.length === 0 ? 0 : freeShipping ? 0 : govInfo.shippingEgp;
  const total = Math.max(0, subtotal - discount + shipping);
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (PROMO_CODES[code]) {
      setAppliedPromo(code);
      setPromoMsg(`تم تطبيق الكود: ${PROMO_CODES[code].label}`);
    } else {
      setPromoMsg('كود الخصم غير صالح. جرّب: NOCCIO10 أو WELCOME أو FREESHIP');
    }
  };

  const copyValue = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // silent fallback
    }
  };

  const handlePlaceOrder = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = name.trim();
    const cleanPhone = phone.replace(/\s+/g, '');
    const cleanAddr = address.trim();

    if (cleanName.length < 3) {
      setFormError('من فضلك أدخل الاسم الكامل.');
      return;
    }
    if (!/^01[0125]\d{8}$/.test(cleanPhone)) {
      setFormError('من فضلك أدخل رقم موبايل مصري صحيح (١١ رقم يبدأ بـ 010 / 011 / 012 / 015).');
      return;
    }
    if (cleanAddr.length < 8) {
      setFormError('من فضلك أدخل العنوان بالتفصيل (الشارع، رقم العمارة، الشقة).');
      return;
    }
    if (paymentMethod === 'wallet' && !/^01[0125]\d{8}$/.test(walletSender.replace(/\s+/g, ''))) {
      setFormError('من فضلك أدخل رقم المحفظة الإلكترونية المحوّل منه (١١ رقم).');
      return;
    }
    if (paymentMethod === 'instapay' && instaSender.trim().length < 3) {
      setFormError('من فضلك أدخل عنوان إنستا باي الخاص بك أو رقم العملية.');
      return;
    }
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 15 || digits.length > 16) {
        setFormError('من فضلك أدخل رقم بطاقة ميزة أو فيزا أو ماستركارد صحيح.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setFormError('تاريخ الانتهاء يجب أن يكون بصيغة MM/YY.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setFormError('رقم CVV غير صحيح.');
        return;
      }
    }

    const orderNum = `NC-${Math.floor(10000 + Math.random() * 89999)}`;
    const fawryCode =
      paymentMethod === 'fawry'
        ? `994${Math.floor(1000000 + Math.random() * 8999999)}`
        : undefined;

    const paymentRef =
      fawryCode ||
      (paymentMethod === 'instapay' ? instaSender.trim() : undefined) ||
      (paymentMethod === 'wallet' ? walletSender.trim() : undefined) ||
      (paymentMethod === 'card'
        ? `بطاقة تنتهي بـ ${cardNumber.replace(/\D/g, '').slice(-4)}`
        : undefined);

    const order: SavedOrder = {
      id: orderNum,
      dateLabel: new Date().toLocaleDateString('ar-EG', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      customerName: cleanName,
      phone: cleanPhone,
      governorate,
      address: `${cleanAddr}${notes.trim() ? ` — ملاحظات: ${notes.trim()}` : ''}`,
      paymentMethod,
      paymentRef,
      items: items.map((it) => ({
        id: it.product.id,
        name: it.product.name,
        qty: it.qty,
        priceEgp: it.product.priceEgp,
      })),
      subtotal,
      discount,
      shipping,
      total,
      eta: govInfo.eta,
    };

    setLatestOrder(order);
    setAppliedPromo(null);
    setPromoInput('');
    setPromoMsg(null);
    onOrderPlaced(order);
    setView('success');
  };

  const titleByView: Record<BagView, string> = {
    cart: 'سلتك',
    checkout: 'إتمام الطلب',
    success: 'تم استلام طلبك',
    orders: 'طلباتي السابقة',
  };

  return (
    <dialog
      ref={dialogRef}
      id="bag"
      className="noccio-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="bag-heading"
    >
      <div className="bag-panel" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-5 border-b-2 border-[#9b1013]">
          <div className="flex items-center gap-3">
            {(view === 'checkout' || view === 'orders') && (
              <button
                type="button"
                onClick={() => setView('cart')}
                className="qty-btn !w-10 !h-10"
                aria-label="العودة للسلة"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            )}
            <h2
              id="bag-heading"
              className="font-display font-bold text-[clamp(34px,4vw,46px)] leading-none text-[#9b1013] m-0"
            >
              {titleByView[view]}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="font-display font-bold text-[20px] text-[#9b1013] underline underline-offset-4 decoration-2 bg-transparent border-0 cursor-pointer shrink-0"
          >
            إغلاق
          </button>
        </div>

        {/* Orders History link (when in cart) */}
        {view === 'cart' && orders.length > 0 && (
          <button
            type="button"
            onClick={() => setView('orders')}
            className="mt-4 flex items-center justify-between w-full py-2.5 px-3 border-2 border-[#9b1013]/30 text-[#9b1013] bg-transparent cursor-pointer font-display font-bold text-[18px] hover:border-[#9b1013]"
          >
            <span className="flex items-center gap-2">
              <History className="w-4 h-4" />
              طلباتي السابقة ({orders.length})
            </span>
            <span>عرض</span>
          </button>
        )}

        {/* VIEW 1: CART */}
        {view === 'cart' && (
          <div className="flex-1 flex flex-col justify-between pt-5">
            {items.length === 0 ? (
              <div className="py-12">
                <p className="font-body italic text-[22px] text-[#9b1013] leading-[1.6]">
                  السلة فاضية لحد دلوقتي. سباغيتي نوتشو بداية ممتازة جداً.
                </p>
                <a
                  href="#shop"
                  className="btn red mt-6"
                  onClick={onClose}
                >
                  تصفح المنتجات
                </a>
              </div>
            ) : (
              <>
                <div>
                  {/* Free shipping indicator */}
                  <div className="mb-5 pb-4 border-b border-[#9b1013]/25">
                    <p className="font-body text-[17px] text-[#9b1013] m-0 mb-2">
                      {remainingForFree === 0
                        ? 'مبروك! حصلت على شحن مجاني لجميع المحافظات.'
                        : `متبقي ${formatEgp(remainingForFree)} فقط للحصول على شحن مجاني.`}
                    </p>
                    <div className="w-full h-2 bg-[#9b1013]/15 overflow-hidden">
                      <div
                        className="h-full bg-[#9b1013] transition-transform duration-300 origin-right"
                        style={{
                          transform: `scaleX(${Math.min(1, subtotal / FREE_SHIPPING_THRESHOLD)})`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Items */}
                  <ul className="list-none m-0 p-0">
                    {items.map(({ product, qty }) => (
                      <li
                        key={product.id}
                        className="flex items-center gap-4 py-4 border-b-2 border-[#9b1013]/25"
                      >
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-[56px] h-[76px] object-contain shrink-0"
                          style={
                            product.isSignatureBox
                              ? { mixBlendMode: 'darken' }
                              : { objectFit: 'cover', border: '1px solid rgba(155,16,19,0.2)' }
                          }
                          referrerPolicy="no-referrer"
                        />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display font-bold text-[20px] leading-[1.2] text-[#9b1013] m-0 truncate">
                              {product.name}
                            </h3>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(product.id)}
                              aria-label={`حذف ${product.name}`}
                              className="text-[#9b1013]/70 hover:text-[#9b1013] bg-transparent border-0 cursor-pointer p-1 shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <p className="font-body text-[17px] text-[#9b1013]/80 m-0 tabular-nums">
                            {formatEgp(product.priceEgp)} × {qty} ={' '}
                            <strong className="text-[#9b1013]">
                              {formatEgp(product.priceEgp * qty)}
                            </strong>
                          </p>

                          <div className="flex items-center gap-3 mt-2.5">
                            <button
                              type="button"
                              className="qty-btn !w-[38px] !h-[38px]"
                              onClick={() => onUpdateQty(product.id, -1)}
                              aria-label={`إنقاص كمية ${product.name}`}
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="font-display font-bold text-[22px] min-w-[2ch] text-center tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              className="qty-btn !w-[38px] !h-[38px]"
                              onClick={() => onUpdateQty(product.id, 1)}
                              aria-label={`زيادة كمية ${product.name}`}
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Promo Code */}
                  <div className="mt-5">
                    <label
                      htmlFor="promo-input"
                      className="block font-display font-bold text-[18px] text-[#9b1013] mb-2"
                    >
                      كود الخصم (اختياري)
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="promo-input"
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="NOCCIO10"
                        className="field-input flex-1 uppercase"
                        dir="ltr"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="btn outline-red !min-h-[48px] !px-5 !text-[17px]"
                      >
                        تطبيق
                      </button>
                    </div>
                    {promoMsg && (
                      <p className="font-body text-[16px] text-[#9b1013] mt-1.5 m-0">
                        {promoMsg}
                      </p>
                    )}
                  </div>
                </div>

                {/* Totals + Checkout Button */}
                <div className="pt-5 mt-6 border-t-2 border-[#9b1013]">
                  <div className="flex justify-between text-[19px] mb-1.5">
                    <span>المجموع الفرعي</span>
                    <span className="tabular-nums">{formatEgp(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[19px] mb-1.5">
                      <span>الخصم ({appliedPromo})</span>
                      <span className="tabular-nums">− {formatEgp(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[19px] mb-3">
                    <span>التوصيل التقديري ({govInfo.name})</span>
                    <span className="tabular-nums">
                      {freeShipping ? 'مجاني' : formatEgp(shipping)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline pt-3 border-t border-[#9b1013]/30 font-display font-bold text-[28px]">
                    <span>الإجمالي</span>
                    <span className="tabular-nums">{formatEgp(total)}</span>
                  </div>

                  <button
                    type="button"
                    className="btn red w-full mt-5"
                    onClick={() => setView('checkout')}
                  >
                    المتابعة للدفع وإتمام الطلب
                  </button>
                  <p className="font-body italic text-[16px] text-[#9b1013]/80 text-center mt-2.5 m-0">
                    كاش عند الاستلام · إنستا باي · فودافون كاش · فوري · ميزة وفيزا
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* VIEW 2: CHECKOUT */}
        {view === 'checkout' && (
          <form onSubmit={handlePlaceOrder} className="pt-5 flex flex-col gap-5" noValidate>
            <div>
              <h3 className="font-display font-bold text-[24px] text-[#9b1013] m-0 mb-3">
                ١. بيانات التوصيل
              </h3>

              <div className="flex flex-col gap-3">
                <div>
                  <label htmlFor="ck-name" className="block text-[17px] mb-1">
                    الاسم الكامل *
                  </label>
                  <input
                    id="ck-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="أحمد محمد علي"
                    className="field-input"
                  />
                </div>

                <div>
                  <label htmlFor="ck-phone" className="block text-[17px] mb-1">
                    رقم الموبايل المصري *
                  </label>
                  <input
                    id="ck-phone"
                    type="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01012345678"
                    className="field-input text-right"
                  />
                </div>

                <div>
                  <label htmlFor="ck-gov" className="block text-[17px] mb-1">
                    المحافظة *
                  </label>
                  <select
                    id="ck-gov"
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value)}
                    className="field-input cursor-pointer"
                  >
                    {EGYPT_GOVERNORATES.map((g) => (
                      <option key={g.name} value={g.name}>
                        {g.name} — {freeShipping ? 'شحن مجاني' : formatEgp(g.shippingEgp)} ({g.eta})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ck-addr" className="block text-[17px] mb-1">
                    العنوان بالتفصيل *
                  </label>
                  <textarea
                    id="ck-addr"
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="الحي، الشارع، رقم العمارة، الدور، الشقة، علامة مميزة"
                    className="field-input"
                  />
                </div>

                <div>
                  <label htmlFor="ck-notes" className="block text-[17px] mb-1">
                    ملاحظات للمندوب (اختياري)
                  </label>
                  <input
                    id="ck-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="مثال: الاتصال قبل الوصول بنصف ساعة"
                    className="field-input"
                  />
                </div>
              </div>
            </div>

            {/* Diverse Egyptian payment options */}
            <div className="pt-4 border-t-2 border-[#9b1013]">
              <h3 className="font-display font-bold text-[24px] text-[#9b1013] m-0 mb-3">
                ٢. اختر طريقة الدفع (بالجنيه المصري)
              </h3>

              <div className="flex flex-col gap-2.5">
                {PAYMENT_METHODS.map((pm) => {
                  const Icon = METHOD_ICON[pm.id];
                  const selected = paymentMethod === pm.id;
                  return (
                    <label
                      key={pm.id}
                      className={`flex items-start gap-3 p-3.5 border-2 cursor-pointer transition-colors ${
                        selected
                          ? 'border-[#9b1013] bg-[#9b1013] text-[#fde9ae]'
                          : 'border-[#9b1013]/40 bg-transparent text-[#9b1013] hover:border-[#9b1013]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={pm.id}
                        checked={selected}
                        onChange={() => setPaymentMethod(pm.id)}
                        className="sr-only"
                      />
                      <Icon className="w-5 h-5 mt-1 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-[19px] leading-snug">
                            {pm.title}
                          </span>
                          {pm.feeNote && (
                            <span className="text-[14px] font-body opacity-85 shrink-0">
                              {pm.feeNote}
                            </span>
                          )}
                        </div>
                        <p className="font-body text-[16px] leading-snug opacity-90 m-0 mt-0.5">
                          {pm.subtitle}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Payment method specific details */}
              {paymentMethod === 'instapay' && (
                <div className="mt-3 p-3.5 border-2 border-[#9b1013] bg-[#fff6d8]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[16px]">عنوان التحويل اللحظي:</span>
                    <button
                      type="button"
                      onClick={() => copyValue('ipa', 'noccio@instapay')}
                      className="inline-flex items-center gap-1.5 font-display font-bold text-[17px] text-[#9b1013] bg-transparent border-0 cursor-pointer underline"
                    >
                      <span dir="ltr">noccio@instapay</span>
                      {copiedKey === 'ipa' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <label htmlFor="ipa-ref" className="block text-[16px] mb-1">
                    عنوان إنستا باي الخاص بك أو رقم العملية *
                  </label>
                  <input
                    id="ipa-ref"
                    type="text"
                    value={instaSender}
                    onChange={(e) => setInstaSender(e.target.value)}
                    placeholder="name@instapay"
                    className="field-input"
                    dir="ltr"
                  />
                </div>
              )}

              {paymentMethod === 'wallet' && (
                <div className="mt-3 p-3.5 border-2 border-[#9b1013] bg-[#fff6d8]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[16px]">حوّل إلى محفظة نوتشو:</span>
                    <button
                      type="button"
                      onClick={() => copyValue('wallet', '01001234567')}
                      className="inline-flex items-center gap-1.5 font-display font-bold text-[17px] text-[#9b1013] bg-transparent border-0 cursor-pointer underline"
                    >
                      <span dir="ltr">0100 123 4567</span>
                      {copiedKey === 'wallet' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <label htmlFor="wallet-sender" className="block text-[16px] mb-1">
                    رقم المحفظة المحوّل منها *
                  </label>
                  <input
                    id="wallet-sender"
                    type="tel"
                    dir="ltr"
                    value={walletSender}
                    onChange={(e) => setWalletSender(e.target.value)}
                    placeholder="010xxxxxxxx"
                    className="field-input text-right"
                  />
                </div>
              )}

              {paymentMethod === 'card' && (
                <div className="mt-3 p-3.5 border-2 border-[#9b1013] bg-[#fff6d8] flex flex-col gap-2.5">
                  <div>
                    <label htmlFor="card-num" className="block text-[16px] mb-1">
                      رقم البطاقة (ميزة · فيزا · ماستركارد) *
                    </label>
                    <input
                      id="card-num"
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="5078 0300 0000 0000"
                      className="field-input text-right tabular-nums"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="card-exp" className="block text-[16px] mb-1">
                        الانتهاء *
                      </label>
                      <input
                        id="card-exp"
                        type="text"
                        dir="ltr"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="08/28"
                        className="field-input text-right tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="card-cvv" className="block text-[16px] mb-1">
                        CVV *
                      </label>
                      <input
                        id="card-cvv"
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="123"
                        className="field-input text-right tabular-nums"
                      />
                    </div>
                  </div>
                  <p className="font-body text-[15px] text-[#9b1013]/80 m-0">
                    وضع عرض تجريبي آمن — لا يتم خصم مبالغ حقيقية من البطاقة.
                  </p>
                </div>
              )}

              {paymentMethod === 'fawry' && (
                <div className="mt-3 p-3.5 border-2 border-[#9b1013] bg-[#fff6d8] text-[17px]">
                  سيظهر لك كود دفع فوري مرجعي فور تأكيد الطلب، صالح للسداد خلال ٢٤ ساعة في أي ماكينة أو فرع فوري.
                </div>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3 border-2 border-[#9b1013] bg-[#9b1013] text-[#fde9ae] font-body text-[17px]"
              >
                {formError}
              </div>
            )}

            {/* Order Summary */}
            <div className="pt-4 border-t-2 border-[#9b1013]">
              <div className="flex justify-between text-[18px] mb-1">
                <span>عدد المنتجات</span>
                <span className="tabular-nums">{items.reduce((a, b) => a + b.qty, 0)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[18px] mb-1">
                  <span>خصم ({appliedPromo})</span>
                  <span className="tabular-nums">− {formatEgp(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[18px] mb-2">
                <span>الشحن ({governorate})</span>
                <span className="tabular-nums">{freeShipping ? 'مجاني' : formatEgp(shipping)}</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-[#9b1013]/30 font-display font-bold text-[28px]">
                <span>المبلغ المطلوب</span>
                <span className="tabular-nums">{formatEgp(total)}</span>
              </div>

              <button type="submit" className="btn red w-full mt-4">
                تأكيد الطلب الآن · {formatEgp(total)}
              </button>
            </div>
          </form>
        )}

        {/* VIEW 3: SUCCESS RECEIPT */}
        {view === 'success' && latestOrder && (
          <div className="pt-6 flex flex-col gap-5">
            <div className="p-5 bg-[#9b1013] text-[#fde9ae]">
              <div className="flex items-center gap-2 font-display font-bold text-[28px]">
                <Check className="w-7 h-7" />
                <span>طلبك رقم {latestOrder.id}</span>
              </div>
              <p className="font-body text-[19px] mt-2 m-0">
                شكراً يا {latestOrder.customerName}! تم تسجيل طلبك بنجاح والتوصيل المتوقع {latestOrder.eta}.
              </p>
            </div>

            {latestOrder.paymentMethod === 'fawry' && latestOrder.paymentRef && (
              <div className="p-4 border-2 border-[#9b1013] bg-[#fff6d8]">
                <p className="font-display font-bold text-[20px] m-0 mb-1">كود دفع فوري:</p>
                <button
                  type="button"
                  onClick={() => copyValue('fawry', latestOrder.paymentRef!)}
                  className="inline-flex items-center gap-2 font-display font-bold text-[28px] text-[#9b1013] bg-transparent border-0 cursor-pointer tabular-nums"
                >
                  <span dir="ltr">{latestOrder.paymentRef}</span>
                  {copiedKey === 'fawry' ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                </button>
                <p className="font-body text-[16px] m-0 mt-1">
                  صالح للسداد خلال ٢٤ ساعة في أي منفذ فوري.
                </p>
              </div>
            )}

            <div className="border-t-2 border-b-2 border-[#9b1013] py-4 flex flex-col gap-2 text-[18px]">
              <div className="flex justify-between">
                <span>طريقة الدفع:</span>
                <strong className="font-display">
                  {PAYMENT_METHODS.find((m) => m.id === latestOrder.paymentMethod)?.title}
                </strong>
              </div>
              {latestOrder.paymentRef && latestOrder.paymentMethod !== 'fawry' && (
                <div className="flex justify-between">
                  <span>مرجع الدفع:</span>
                  <span dir="ltr" className="tabular-nums">{latestOrder.paymentRef}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>العنوان:</span>
                <span className="text-left max-w-[60%]">{latestOrder.governorate} — {latestOrder.address}</span>
              </div>
              <div className="flex justify-between">
                <span>الموبايل:</span>
                <span dir="ltr" className="tabular-nums">{latestOrder.phone}</span>
              </div>
            </div>

            <ul className="list-none m-0 p-0 text-[18px]">
              {latestOrder.items.map((it) => (
                <li key={it.id} className="flex justify-between py-1.5 border-b border-[#9b1013]/20">
                  <span>{it.name} × {it.qty}</span>
                  <span className="tabular-nums">{formatEgp(it.priceEgp * it.qty)}</span>
                </li>
              ))}
              <li className="flex justify-between pt-3 font-display font-bold text-[24px]">
                <span>الإجمالي المدفوع</span>
                <span className="tabular-nums">{formatEgp(latestOrder.total)}</span>
              </li>
            </ul>

            <button
              type="button"
              className="btn red w-full mt-2"
              onClick={() => {
                setView('cart');
                onClose();
              }}
            >
              العودة للمتجر
            </button>
          </div>
        )}

        {/* VIEW 4: ORDER HISTORY */}
        {view === 'orders' && (
          <div className="pt-5 flex flex-col gap-4">
            {orders.length === 0 ? (
              <p className="font-body italic text-[20px]">لا توجد طلبات سابقة بعد.</p>
            ) : (
              orders.map((ord) => (
                <article
                  key={ord.id}
                  className="p-4 border-2 border-[#9b1013] flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between border-b border-[#9b1013]/25 pb-2">
                    <span className="font-display font-bold text-[22px]">{ord.id}</span>
                    <span className="font-body text-[16px] opacity-80">{ord.dateLabel}</span>
                  </div>
                  <p className="font-body text-[17px] m-0">
                    {ord.items.map((i) => `${i.name} (${i.qty})`).join(' · ')}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[16px]">
                      {PAYMENT_METHODS.find((m) => m.id === ord.paymentMethod)?.title}
                    </span>
                    <strong className="font-display text-[22px] tabular-nums">
                      {formatEgp(ord.total)}
                    </strong>
                  </div>
                </article>
              ))
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
