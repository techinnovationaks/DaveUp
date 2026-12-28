/** An organization's code, from the code itself or a pasted invitation link (daveup.app/join?code=...). */
export function joinCodeFrom(text: string): string {
  const inLink = /[?&]code=([^&#\s]+)/i.exec(text)?.[1];
  return (inLink ?? text).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16);
}
