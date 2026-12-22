import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";
import { MarketingPage } from "@/components/marketing/marketing-page";
import "@/features/homepage/components/experience/marketing.css";

export function MarketingSubpage({ children }: { children: ReactNode }) {
  return (
    <MarketingPage>
      <div className="marketing-page">{children}</div>
    </MarketingPage>
  );
}

interface MarketingPageIntroProps {
  actions?: ReactNode;
  align?: "center" | "start";
  children: ReactNode;
  kicker: string;
  title: ReactNode;
}

export function MarketingPageIntro({
  actions,
  align = "center",
  children,
  kicker,
  title,
}: MarketingPageIntroProps) {
  return (
    <header
      className={cn(
        "marketing-section-intro",
        align === "start" && "marketing-intro-left"
      )}
    >
      <span className="marketing-kicker">{kicker}</span>
      <h1 className="text-balance">{title}</h1>
      <p className="text-pretty">{children}</p>
      {actions ? (
        <div
          className={cn(
            "mt-10 flex flex-wrap items-center gap-x-8 gap-y-4",
            align === "center" && "justify-center"
          )}
        >
          {actions}
        </div>
      ) : null}
    </header>
  );
}
