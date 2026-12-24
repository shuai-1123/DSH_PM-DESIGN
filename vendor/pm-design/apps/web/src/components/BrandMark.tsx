type BrandMarkProps = {
  /** hero：首页；rail：侧栏展开；compact：侧栏收起 */
  variant?: "hero" | "rail" | "compact";
  className?: string;
};

/**
 * PM Design 品牌：干净字标，无装饰框。
 * 收起时只显示圆角「PM」。
 */
export function BrandMark({ variant = "rail", className = "" }: BrandMarkProps) {
  const root = ["pm-brand", `pm-brand--${variant}`, className]
    .filter(Boolean)
    .join(" ");

  if (variant === "compact") {
    return (
      <div className={root} aria-label="PM Design" title="PM Design">
        <span className="pm-brand-compact">PM</span>
      </div>
    );
  }

  return (
    <div className={root} aria-label="PM Design" title="PM Design">
      <span className="pm-brand-name">
        <span className="pm-brand-pm">PM</span>
        <span className="pm-brand-space"> </span>
        <span className="pm-brand-design">Design</span>
      </span>
    </div>
  );
}
