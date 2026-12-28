import Link from "next/link";

type BrandMarkProps = {
  href?: string;
  size?: "sm" | "md";
  /** Cream logo, for the dark header bar. */
  onDark?: boolean;
};

export function BrandMark({ href = "/", size = "md", onDark = false }: BrandMarkProps) {
  return (
    <Link
      href={href}
      aria-label="LAS CAFE"
      className="inline-flex shrink-0"
    >
      <img
        src={onDark ? "/brand/las-cafe-logo-cream.png" : "/brand/las-cafe-logo.png?v=9"}
        alt="LAS CAFE"
        width={201}
        height={150}
        className={size === "sm" ? "las-header-logo las-header-logo-sm" : "las-header-logo"}
      />
    </Link>
  );
}
