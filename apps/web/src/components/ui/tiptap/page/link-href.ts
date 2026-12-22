const PROTOCOL = /^[a-z][a-z\d+.-]*:/i;
/** An anchor or a page of the same site. */
const LOCAL = /^[/#]/;

/** People type "acme.com"; a link needs to know it is on the web. */
export const toLinkHref = (value: string): string => {
  const href = value.trim();
  return href === "" || PROTOCOL.test(href) || LOCAL.test(href)
    ? href
    : `https://${href}`;
};
