import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface EmptyStateProps {
  icon: LucideIcon;
  message: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, message, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-6 px-6 py-20 text-center", className)}>
      <Icon className="h-8 w-8 text-muted" strokeWidth={1} aria-hidden />
      <p className="max-w-xs text-sm text-muted">{message}</p>
      {action}
    </div>
  );
}
