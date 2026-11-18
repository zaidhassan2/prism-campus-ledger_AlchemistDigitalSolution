import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

interface BrandLogoIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

/**
 * Professional FeeDesk Campus Ledger Emblem.
 * Unifies academic honor (graduation mortarboard & crest) with
 * financial institutional governance (open ledger book & columns).
 */
export function BrandLogoIcon({
  size = 24,
  className = "",
  ...props
}: BrandLogoIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0 select-none", className)}
      aria-hidden="true"
      {...props}
    >
      {/* Upper Crest: Academic Mortarboard Cap */}
      <path
        d="M24 6.5L41.5 15L24 23.5L6.5 15L24 6.5Z"
        fill="currentColor"
      />

      {/* Cap Skull Silhouette & Depth Band */}
      <path
        d="M13.5 19V24.5C13.5 24.5 17 28 24 28C31 28 34.5 24.5 34.5 24.5V19L24 23.8L13.5 19Z"
        fill="currentColor"
        fillOpacity="0.88"
      />

      {/* Tassel & Terminal Knot */}
      <path
        d="M39.5 16V28M37.5 28H41.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Lower Foundation: Open Ledger Book */}
      <path
        d="M10.5 29.5C15.5 27.5 20 28.8 24 31.5C28 28.8 32.5 27.5 37.5 29.5V40C32.5 38 28 39.3 24 42C20 39.3 15.5 38 10.5 40V29.5Z"
        fill="currentColor"
        fillOpacity="0.95"
      />

      {/* Central Binding & Ledger Column Ruled Lines */}
      <path
        d="M24 32V41.5"
        stroke="var(--color-primary, #0d9488)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M15.5 33.5C18 32.7 20.5 33.2 22 34M26 34C27.5 33.2 30 32.7 32.5 33.5M15.5 36.5C18 35.7 20.5 36.2 22 37M26 37C27.5 36.2 30 35.7 32.5 36.5"
        stroke="var(--color-primary, #0d9488)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
    </svg>
  );
}

interface BrandLogoBadgeProps {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

/**
 * Premium Raised Badge with gradient and drop shadow.
 */
export function BrandLogoBadge({ size = "md", className = "" }: BrandLogoBadgeProps) {
  const sizeClasses = {
    sm: "size-9 rounded-lg p-1.5",
    md: "size-11 rounded-xl p-2",
    lg: "size-14 rounded-2xl p-2.5",
    xl: "size-16 rounded-2xl p-3",
  }[size];

  const iconSizes = {
    sm: 22,
    md: 26,
    lg: 34,
    xl: 40,
  }[size];

  return (
    <div
      className={cn(
        "grid place-items-center bg-gradient-primary text-primary-foreground shadow-raised transition-transform duration-200",
        sizeClasses,
        className,
      )}
    >
      <BrandLogoIcon size={iconSizes} />
    </div>
  );
}

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  subtitle?: string;
  className?: string;
}

/**
 * Complete Brand Lockup (Emblem + Typography).
 */
export function BrandLogo({ size = "md", subtitle, className = "" }: BrandLogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <BrandLogoBadge size={size === "lg" ? "lg" : size === "sm" ? "sm" : "md"} />
      <div className="min-w-0">
        <p
          className={cn(
            "truncate font-display font-bold tracking-tight text-foreground",
            size === "sm" ? "text-sm" : size === "lg" ? "text-2xl" : "text-base",
          )}
        >
          FeeDesk
        </p>
        {subtitle && (
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
