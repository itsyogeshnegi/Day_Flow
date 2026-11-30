import * as React from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  actions,
  children,
  className,
  ...props
}: PageHeaderProps) {
  const rightContent = actions || children;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 pb-5 sm:flex-row sm:items-center sm:justify-between border-b border-border/40 mb-5 sm:mb-6 min-w-0",
        className
      )}
      {...props}
    >
      <div className="space-y-1 min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
          {title}
        </h1>
        {description && (
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2 sm:line-clamp-none">
            {description}
          </p>
        )}
      </div>
      {rightContent && (
        <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-0 shrink-0">
          {rightContent}
        </div>
      )}
    </div>
  );
}
