const MAILBOXES = [
  {
    domains: ["gmail.com", "googlemail.com"],
    href: "https://mail.google.com/mail/u/0/#inbox",
    name: "Gmail",
  },
  {
    domains: ["outlook.com", "hotmail.com", "live.com", "msn.com"],
    href: "https://outlook.live.com/mail/0/",
    name: "Outlook",
  },
  {
    domains: ["proton.me", "protonmail.com", "pm.me"],
    href: "https://mail.proton.me/u/0/inbox",
    name: "Proton Mail",
  },
  {
    domains: ["icloud.com", "me.com", "mac.com"],
    href: "https://www.icloud.com/mail",
    name: "iCloud Mail",
  },
  {
    domains: ["yahoo.com", "ymail.com"],
    href: "https://mail.yahoo.com/",
    name: "Yahoo Mail",
  },
] as const;

/** Where this address reads its mail, when the domain says so. */
export function mailboxOf(email: string) {
  const domain = email.split("@").at(-1)?.trim().toLowerCase();
  return MAILBOXES.find(({ domains }) =>
    domains.some((known) => known === domain)
  );
}
