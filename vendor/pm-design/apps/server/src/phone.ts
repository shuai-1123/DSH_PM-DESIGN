/** 中国大陆手机号：1 开头第二位 3–9，共 11 位 */

export function normalizeChinaMobile(raw: string): string {
  let s = String(raw || "")
    .trim()
    .replace(/[\s\-()]/g, "");
  if (s.startsWith("+86")) s = s.slice(3);
  else if (/^86\d{11}$/.test(s)) s = s.slice(2);
  return s;
}

export function isChinaMobile(raw: string): boolean {
  return /^1[3-9]\d{9}$/.test(normalizeChinaMobile(raw));
}

export function assertChinaMobile(raw: string): string {
  const phone = normalizeChinaMobile(raw);
  if (!isChinaMobile(phone)) {
    throw new Error("请输入正确的中国大陆手机号");
  }
  return phone;
}
