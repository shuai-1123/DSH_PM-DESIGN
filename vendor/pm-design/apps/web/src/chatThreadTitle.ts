/** Continue the selected conversation's number; avoid reusing a title in the project. */
export function nextChatThreadTitle(currentTitle: string, scopeTitle: string, existingTitles: string[]): string {
  const numberOf = (title: string) => {
    const match = title.trim().match(/^对话\s*(\d+)(?:\s*[-－—]|$)/);
    const value = match ? Number(match[1]) : 0;
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  };
  const current = numberOf(currentTitle);
  let number = (current || Math.max(0, ...existingTitles.map(numberOf))) + 1;
  const suffix = scopeTitle.trim() ? `-${scopeTitle.trim()}` : '';
  const used = new Set(existingTitles.map(title => title.trim()));
  while (used.has(`对话${number}${suffix}`)) number++;
  return `对话${number}${suffix}`;
}
