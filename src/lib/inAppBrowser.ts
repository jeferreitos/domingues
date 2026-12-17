/** Navegadores embutidos (Instagram, Facebook, TikTok...) não instalam PWA, não ligam push e o Google bloqueia login. */
export function isInAppBrowser(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Line\/|MicroMessenger|Snapchat/i.test(userAgent);
}
