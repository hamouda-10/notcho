import { useCallback, useEffect, useState } from 'react';
import PourFilm from './components/PourFilm';
import ShopSection from './components/ShopSection';
import CookSection from './components/CookSection';
import FooterSection from './components/FooterSection';
import BagDialog, { BagItem, SavedOrder } from './components/BagDialog';
import ProductModal from './components/ProductModal';
import { PRODUCTS, Product } from './data/products';

const BAG_STORAGE_KEY = 'noccio_bag_v1';
const ORDERS_STORAGE_KEY = 'noccio_orders_v1';

function loadInitialBag(): BagItem[] {
  try {
    const raw = localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{ id: string; qty: number }>;
    if (!Array.isArray(parsed)) return [];
    const result: BagItem[] = [];
    for (const row of parsed) {
      const prod = PRODUCTS.find((p) => p.id === row.id);
      if (prod && row.qty > 0) result.push({ product: prod, qty: row.qty });
    }
    return result;
  } catch {
    return [];
  }
}

function loadInitialOrders(): SavedOrder[] {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [bag, setBag] = useState<BagItem[]>(() => loadInitialBag());
  const [orders, setOrders] = useState<SavedOrder[]>(() => loadInitialOrders());
  const [bagOpen, setBagOpen] = useState(false);
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    try {
      const compact = bag.map((item) => ({ id: item.product.id, qty: item.qty }));
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore storage errors
    }
  }, [bag]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage errors
    }
  }, [orders]);

  const bagCount = bag.reduce((sum, item) => sum + item.qty, 0);

  const announce = useCallback((msg: string) => {
    setAnnouncement('');
    requestAnimationFrame(() => setAnnouncement(msg));
  }, []);

  const handleAddMultiple = useCallback(
    (product: Product, qty: number) => {
      setBag((prev) => {
        const idx = prev.findIndex((item) => item.product.id === product.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + qty };
          return next;
        }
        return [...prev, { product, qty }];
      });
      setAddedId(product.id);
      announce(`تمت إضافة ${product.name} إلى السلة`);
      window.setTimeout(() => {
        setAddedId((cur) => (cur === product.id ? null : cur));
      }, 1400);
    },
    [announce]
  );

  const handleAdd = useCallback(
    (product: Product) => handleAddMultiple(product, 1),
    [handleAddMultiple]
  );

  const handleUpdateQty = useCallback((productId: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, qty: item.qty + delta }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((productId: string) => {
    setBag((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const handleOrderPlaced = useCallback(
    (order: SavedOrder) => {
      setOrders((prev) => [order, ...prev]);
      setBag([]);
      announce(`تم تسجيل الطلب رقم ${order.id} بنجاح`);
    },
    [announce]
  );

  return (
    <>
      <a href="#shop" className="skip">
        انتقل إلى المكرونة
      </a>

      <PourFilm bagCount={bagCount} onOpenBag={() => setBagOpen(true)} />

      <main>
        <ShopSection
          onAdd={handleAdd}
          onInspect={(product) => setInspectedProduct(product)}
          addedId={addedId}
        />
        <CookSection />
      </main>

      <FooterSection onOpenBag={() => setBagOpen(true)} />

      <ProductModal
        product={inspectedProduct}
        onClose={() => setInspectedProduct(null)}
        onAddMultiple={handleAddMultiple}
      />

      <BagDialog
        open={bagOpen}
        items={bag}
        orders={orders}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOrderPlaced={handleOrderPlaced}
      />

      {/* Screen reader live region for cart updates */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>
    </>
  );
}
