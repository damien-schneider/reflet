import { useEffect, useState } from "react";
import { Reflet } from "../client";

type BrandingState = "hidden" | "shown" | "unknown";

/** The badge waits for the organization's plan so it never flashes on a Pro board. */
export function useShowBranding(
  open: boolean,
  options: { baseUrl?: string; publicKey?: string }
): boolean {
  const { baseUrl, publicKey } = options;
  const [branding, setBranding] = useState<BrandingState>("unknown");

  useEffect(() => {
    if (!(open && publicKey)) {
      return;
    }
    let active = true;
    new Reflet({ baseUrl, publicKey }).getConfig().then(
      (config) => {
        if (active) {
          setBranding(config.hideBranding === true ? "hidden" : "shown");
        }
      },
      () => {
        if (active) {
          setBranding("shown");
        }
      }
    );
    return () => {
      active = false;
    };
  }, [open, baseUrl, publicKey]);

  return branding === "shown";
}
