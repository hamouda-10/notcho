interface FooterSectionProps {
  onOpenBag: () => void;
}

export default function FooterSection({ onOpenBag }: FooterSectionProps) {
  return (
    <footer className="end" aria-labelledby="end-heading">
      <div className="max-w-[1400px] mx-auto">
        <h2 id="end-heading" className="end-title">
          يحتوي على فول سوداني.
          <br />
          طبيعي طبعاً.
        </h2>

        <p className="end-copy">
          يحتوي أيضاً على القمح (الجلوتين). لو أي واحد من المكوّنين دول مشكلة ليك أو لحد قاعد معاك على السفرة، فالمكرونة دي مش مناسبة ليك.
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <a href="#shop" className="btn red">
            اختر عبوتك
          </a>
          <button type="button" className="btn outline-red" onClick={onOpenBag}>
            راجع السلة والدفع
          </button>
        </div>

        <div className="mt-12 text-[19px] font-body text-[#9b1013]">
          وسائل الدفع المتاحة داخل مصر: الدفع عند الاستلام · إنستا باي · فودافون كاش والمحافظ الإلكترونية · فوري · ميزة وفيزا وماستركارد
        </div>

        <div className="end-bar">
          <a href="#top" className="end-brand text-[#9b1013] no-underline">
            نوتشو
          </a>

          <div className="end-links">
            <a href="#shop">الباستا</a>
            <a href="#catalog">كل المنتجات</a>
            <a href="#cook">التحضير</a>
            <a href="#top">عودة إلى البرطمان</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
