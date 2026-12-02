export function Hero() {
  return (
    <section className="w-full bg-las-bg">
      <picture>
        {/* Phones get a portrait crop around the cup so it is large and sharp; wider screens get the full banner. */}
        <source media="(max-width: 767px)" srcSet="/media/hero-story-mobile.jpg?v=8" width={1100} height={1375} />
        <img
          src="/media/hero-story.jpg?v=8"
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
