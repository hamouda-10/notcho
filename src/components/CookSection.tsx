const STEPS = [
  {
    time: '٠:٠٠',
    title: 'المكرونة في الحلة',
    line: 'حلة كبيرة، ميّه مملّحة، وتكون بتغلي من قبلها.',
  },
  {
    time: '٨:٠٠',
    title: 'احجز مغرفة ميّه',
    line: 'خد شوية من ميّه السلق قبل ما تصفّي. هي دي اللي بتفك الصوص وتخليه ناعم.',
  },
  {
    time: '٨:٣٠',
    title: 'قلّب كله سوا',
    line: 'المكرونة والصوص ورشّة من ميّه السلق بعيد عن النار، لحد ما الطبق يلمع.',
  },
  {
    time: '٩:٠٠',
    title: 'جرش وبالهنا',
    line: 'فول سوداني مجروش على الوش. طلّع الشوك وابدأ.',
  },
] as const;

export default function CookSection() {
  return (
    <section className="cook" id="cook" aria-labelledby="cook-heading">
      <div className="max-w-[1400px] mx-auto cook-grid">
        <h2 id="cook-heading" className="cook-title">
          عشاك جاهز
          <br />
          في تسع دقايق.
        </h2>

        <ol className="cook-steps">
          {STEPS.map((step) => (
            <li key={step.time} className="cook-step">
              <div className="cook-time tabular-nums">{step.time}</div>
              <div>
                <h3 className="cook-step-title">{step.title}</h3>
                <p className="cook-step-line">{step.line}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
