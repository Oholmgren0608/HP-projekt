/**
 * Elevens ja till att chatten och studieunderlaget skickas till Anthropic.
 * Sparas per konto på telefonen: ett nytt konto får frågan på nytt.
 */
const key = (userId: string) => `hp-topp-sherpan-samtycke-v1:${userId}`;

export function hasConsent(userId: string): boolean {
  return localStorage.getItem(key(userId)) !== null;
}

export function giveConsent(userId: string): void {
  localStorage.setItem(key(userId), new Date().toISOString());
}

export function withdrawConsent(userId: string): void {
  localStorage.removeItem(key(userId));
}
