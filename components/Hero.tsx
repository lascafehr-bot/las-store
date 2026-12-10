export function Hero() {
  return (
    <section className="w-full bg-las-bg">
      <picture>
        {/* Phones get the whole portrait photo; wider screens get it centred over a soft extension of itself. */}
        <source media="(max-width: 767px)" srcSet="/media/hero-story-mobile.jpg?v=9" width={1100} height={1375} />
        <img
          src="/media/hero-story.jpg?v=9"
          alt="لاس كافيه"
          width={3200}
          height={1162}
          decoding="async"
          fetchPriority="high"
          className="mx-auto block h-auto w-full max-w-none object-contain"
        />
      </picture>
    </section>
  );
}
