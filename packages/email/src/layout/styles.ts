/** The light palette of apps/web/src/styles/reflet-theme.css. Email clients read neither variables nor stylesheets, so the values are inlined. */
const colors = {
  action: "#3C3C30",
  actionText: "#F9F9E1",
  body: "#4A4B44",
  card: "#FFFFFF",
  ground: "#F5F5F2",
  line: "#E9E9E3",
  muted: "#61625A",
  title: "#2C2D27",
} as const;

const FONT_STACK =
  "'Instrument Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const styles = {
  body: {
    backgroundColor: colors.ground,
    fontFamily: FONT_STACK,
    margin: 0,
    padding: "32px 16px",
  },
  button: {
    backgroundColor: colors.action,
    borderRadius: "10px",
    color: colors.actionText,
    display: "inline-block",
    fontFamily: FONT_STACK,
    fontSize: "15px",
    fontWeight: 500,
    lineHeight: "20px",
    padding: "11px 18px",
    textDecoration: "none",
  },
  buttonRow: { margin: "24px 0 0" },
  card: {
    backgroundColor: colors.card,
    borderRadius: "20px",
    padding: "32px",
  },
  container: { margin: "0 auto", maxWidth: "560px" },
  fallbackLink: {
    color: colors.muted,
    fontFamily: FONT_STACK,
    fontSize: "13px",
    lineHeight: "1.6",
    textDecoration: "underline",
    wordBreak: "break-all",
  },
  footer: { padding: "20px 4px 0" },
  footerLink: { color: colors.muted, textDecoration: "underline" },
  footerText: {
    color: colors.muted,
    fontFamily: FONT_STACK,
    fontSize: "12px",
    lineHeight: "1.6",
    margin: "0 0 4px",
  },
  header: { padding: "0 4px 16px" },
  heading: {
    color: colors.title,
    fontFamily: FONT_STACK,
    fontSize: "24px",
    fontWeight: 500,
    letterSpacing: "-0.02em",
    lineHeight: "1.3",
    margin: "0 0 12px",
  },
  inlineLink: { color: colors.title, textDecoration: "underline" },
  list: {
    color: colors.body,
    fontFamily: FONT_STACK,
    fontSize: "15px",
    lineHeight: "1.6",
    margin: "0 0 16px",
    paddingLeft: "20px",
  },
  listItem: { margin: "4px 0" },
  logo: {
    backgroundColor: colors.card,
    borderRadius: "8px",
    display: "block",
    objectFit: "contain",
  },
  logoColumn: { verticalAlign: "middle", width: "38px" },
  note: {
    color: colors.muted,
    fontFamily: FONT_STACK,
    fontSize: "13px",
    lineHeight: "1.6",
    margin: "24px 0 0",
  },
  paragraph: {
    color: colors.body,
    fontFamily: FONT_STACK,
    fontSize: "15px",
    lineHeight: "1.6",
    margin: "0 0 12px",
  },
  quote: {
    borderLeft: `2px solid ${colors.line}`,
    margin: "0 0 12px",
    padding: "2px 0 2px 14px",
  },
  replyMarker: {
    color: colors.muted,
    fontFamily: FONT_STACK,
    fontSize: "12px",
    margin: "0 0 16px",
    textAlign: "center",
  },
  senderName: {
    color: colors.title,
    fontFamily: FONT_STACK,
    fontSize: "15px",
    fontWeight: 600,
    lineHeight: "28px",
    margin: 0,
  },
  strong: { color: colors.title, fontWeight: 600 },
  subheading: {
    color: colors.title,
    fontFamily: FONT_STACK,
    fontSize: "15px",
    fontWeight: 600,
    margin: "24px 0 4px",
  },
} as const;

/**
 * Clients that honor it (Apple Mail, iOS, Outlook for Mac) get the dark
 * palette; the others keep the light one. React Email repeats the background
 * of the body on a cell inside it, which must let the dark ground through.
 */
export const DARK_STYLES = `
@media (prefers-color-scheme: dark) {
  .rf-ground { background-color: #1F201B !important; }
  .rf-ground td { background-color: transparent !important; }
  .rf-card { background-color: #292A24 !important; }
  .rf-title { color: #F6F5E6 !important; }
  .rf-text { color: #CDCCC0 !important; }
  .rf-muted { color: #B4B5A8 !important; }
  .rf-line { border-color: #45463E !important; }
  .rf-button { background-color: #F9F9E1 !important; color: #2C2D27 !important; }
}
`;
