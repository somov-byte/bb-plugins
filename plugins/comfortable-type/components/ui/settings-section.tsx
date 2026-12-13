// Vendored from BB 0.52 @bb/settings-section; only the list primitives used here.
import type { ReactNode } from "react";
const cn = (...items: (string | false | undefined)[]) => items.filter(Boolean).join(" ");

export const SETTINGS_CARD_CLASS =
  "rounded-lg border border-border bg-card px-4 py-3.5";

export function SettingsListRows({
  children,
  label,
  dividers = true,
}: {
  children: ReactNode;
  label?: string;
  dividers?: boolean;
}) {
  return (
    <div
      role="list"
      aria-label={label}
      className={cn(
        "@container/settings-list",
        dividers && "divide-y divide-border",
      )}
    >
      {children}
    </div>
  );
}

export function SettingsList({
  children,
  title,
  description,
  label,
  dividers,
}: {
  children: ReactNode;
  title?: string;
  description?: ReactNode;
  label?: string;
  dividers?: boolean;
}) {
  const list = (
    <div className={SETTINGS_CARD_CLASS}>
      <SettingsListRows label={label ?? title} dividers={dividers}>
        {children}
      </SettingsListRows>
    </div>
  );
  if (title === undefined && description === undefined) return list;
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        {title === undefined ? null : (
          <h3 className="text-xs font-medium text-foreground">{title}</h3>
        )}
        {description === undefined ? null : (
          <p className="text-xs leading-snug text-subtle-foreground/75">
            {description}
          </p>
        )}
      </div>
      {list}
    </div>
  );
}

