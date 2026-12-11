import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

interface SectionHeadingProps {
  id?: string;
  eyebrow: string;
  title: ReactNode;
  href?: string;
  linkLabel?: string;
}

export function SectionHeading({ id, eyebrow, title, href, linkLabel }: SectionHeadingProps) {
  return (
    <div className="mb-10 flex items-end justify-between gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-2xs uppercase tracking-label text-muted">{eyebrow}</p>
        <h2 id={id} className="text-3xl font-semibold uppercase tracking-tight text-fg sm:text-5xl">
          {title}
        </h2>
      </div>
      {href && linkLabel && (
        <Link href={href} className="group flex h-11 shrink-0 items-center gap-2 text-2xs uppercase tracking-label text-fg">
          <span className="link-underline">{linkLabel}</span>
          <ArrowRight
            className="rtl-flip h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            strokeWidth={1.5}
            aria-hidden
          />
        </Link>
      )}
    </div>
  );
}
