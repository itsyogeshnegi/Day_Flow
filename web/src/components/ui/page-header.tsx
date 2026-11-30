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
        "flex flex-col gap-1 pb-6 sm:flex-row sm:items-center sm:justify-between border-b border-border/40 mb-6",
        className
      )}
      {...props}
    >
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        {description && (
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {rightContent && (
        <div className="flex items-center gap-2.5 pt-2 sm:pt-0 shrink-0">
          {rightContent}
        </div>
      )}
    </div>
  );
}
