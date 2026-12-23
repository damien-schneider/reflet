/** "1 mark drawn", "3 marks drawn": both come from the labels, so an app can translate them. */
export function counted(count: number, one: string, many: string): string {
  return (count === 1 ? one : many).replace("{count}", String(count));
}
