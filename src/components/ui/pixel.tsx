import type { ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function PixelPanel({
  children,
  className,
  title,
  eyebrow,
  actions,
  flat,
  tone = "default",
}: {
  children?: React.ReactNode;
  className?: string;
  title?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  flat?: boolean;
  tone?: "default" | "torch";
}) {
  return (
    <section
      className={cn(
        "pixel-panel",
        flat && "pixel-panel--flat",
        tone === "torch" && "pixel-panel--torch",
        className,
      )}
    >
      {(title || eyebrow || actions) && (
        <header className="flex items-start justify-between gap-3 border-b-2 border-line/70 px-4 py-3">
          <div>
            {eyebrow && (
              <p className="display text-[9px] uppercase tracking-[0.2em] text-accent-dim">{eyebrow}</p>
            )}
            {title && <h2 className="display mt-1 text-[13px] text-ink">{title}</h2>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger";
  size?: "md" | "sm";
};

export function PixelButton({ variant = "primary", size = "md", className, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "pixel-btn",
        variant === "ghost" && "pixel-btn--ghost",
        variant === "danger" && "pixel-btn--danger",
        size === "sm" && "pixel-btn--sm",
        className,
      )}
      {...props}
    />
  );
}

export function PixelLinkButton({
  href,
  children,
  variant = "primary",
  size = "md",
  className,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "ghost" | "danger";
  size?: "md" | "sm";
  className?: string;
}) {
  return (
    <a
      href={href}
      className={cn(
        "pixel-btn",
        variant === "ghost" && "pixel-btn--ghost",
        variant === "danger" && "pixel-btn--danger",
        size === "sm" && "pixel-btn--sm",
        className,
      )}
    >
      {children}
    </a>
  );
}

export function PixelInput({
  label,
  className,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const inputId = id ?? props.name;
  return (
    <div className="block">
      {label && (
        <label className="pixel-label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <input id={inputId} className={cn("pixel-input", className)} {...props} />
    </div>
  );
}

export function PixelTextarea({
  label,
  className,
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  const inputId = id ?? props.name;
  return (
    <div className="block">
      {label && (
        <label className="pixel-label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <textarea id={inputId} className={cn("pixel-input resize-y", className)} {...props} />
    </div>
  );
}

export function PixelSelect({
  label,
  className,
  children,
  id,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  const inputId = id ?? props.name;
  return (
    <div className="block">
      {label && (
        <label className="pixel-label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <select id={inputId} className={cn("pixel-input appearance-none", className)} {...props}>
        {children}
      </select>
    </div>
  );
}

const badgeTones: Record<string, string> = {
  torch: "text-accent",
  moss: "text-grass-deep",
  ember: "text-ember",
  ghost: "text-ink-soft",
  blood: "text-blood",
  dim: "text-[#7a6547]",
};

export function PixelBadge({
  children,
  tone = "ghost",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof badgeTones;
  className?: string;
}) {
  return <span className={cn("pixel-badge", badgeTones[tone], className)}>{children}</span>;
}

export function Avatar({
  name,
  color,
  size = 36,
  className,
}: {
  name: string;
  color: string;
  size?: number;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <span
      className={cn("inline-grid place-items-center border-2 border-ink-950 font-[family-name:var(--font-display)]", className)}
      style={{
        width: size,
        height: size,
        background: color,
        color: "#120d24",
        fontSize: Math.max(7, Math.round(size / 3.6)),
        boxShadow: "2px 2px 0 #08060f",
      }}
      aria-hidden
    >
      {initials}
    </span>
  );
}

export function HpBar({ hp, maxHp }: { hp: number; maxHp: number }) {
  const pct = maxHp <= 0 ? 0 : Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return (
    <div className="hp-bar" data-low={pct <= 33}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}
