import { countOf } from "@/lib/count-words";

const THOUSAND = 1000;
const MILLION = 1_000_000;

const oneDecimal = (value: number): string =>
  String(Math.floor(value * 10) / 10);

/** 48, 1.2k, 3m. Rounded down, so a count never claims more than it has. */
export const formatCount = (count: number): string => {
  const size = Math.abs(count);
  const sign = count < 0 ? "-" : "";
  if (size < THOUSAND) {
    return String(count);
  }
  if (size < MILLION) {
    return `${sign}${oneDecimal(size / THOUSAND)}k`;
  }
  return `${sign}${oneDecimal(size / MILLION)}m`;
};

export const votesText = (count: number): string => countOf(count, "vote");
