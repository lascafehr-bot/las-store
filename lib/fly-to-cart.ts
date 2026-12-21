/** Sends a small copy of the product's photo from where it was added up to the bag in the header. */
export function flyToCart(from: Element, image: string): void {
  const bag = document.querySelector("[data-cart-link]");
  if (!bag || !image || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const a = from.getBoundingClientRect();
  const b = bag.getBoundingClientRect();
  const dot = document.createElement("img");
  dot.src = image;
  dot.alt = "";
  dot.style.cssText = `position:fixed;z-index:100;pointer-events:none;width:64px;height:64px;object-fit:contain;border-radius:50%;background:#fff;border:2px solid #c08a57;left:${a.left + a.width / 2 - 32}px;top:${a.top + a.height / 2 - 32}px`;
  document.body.appendChild(dot);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const flight = dot.animate(
    [
      { transform: "translate(0, 0) scale(1)" },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(0.9)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.2)` },
    ],
    { duration: 750, easing: "ease-in-out" },
  );
  // removed even when the browser pauses animations (a tab in the background)
  setTimeout(() => dot.remove(), 1200);
  flight.onfinish = () => {
    dot.remove();
    bag.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 300 });
  };
}
