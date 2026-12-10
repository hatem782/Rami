const CODE_PATTERN = /^[A-Z0-9]{4,12}$/;

export function readInviteCode(): string | null {
  if (typeof window === 'undefined') return null;
  const url = new URL(window.location.href);

  const fromQuery = (
    url.searchParams.get('join') ??
    url.searchParams.get('room') ??
    url.searchParams.get('code')
  )
    ?.trim()
    .toUpperCase();
  if (fromQuery && CODE_PATTERN.test(fromQuery)) return fromQuery;

  const fromPath = url.pathname.match(/\/join\/([^/]+)\/?$/i)?.[1]?.toUpperCase();
  return fromPath && CODE_PATTERN.test(fromPath) ? fromPath : null;
}

export function clearInviteCode(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  let changed = false;

  for (const key of ['join', 'room', 'code']) {
    if (url.searchParams.has(key)) {
      url.searchParams.delete(key);
      changed = true;
    }
  }

  const cleanedPath = url.pathname.replace(/\/join\/[^/]+\/?$/i, '/');
  if (cleanedPath !== url.pathname) {
    url.pathname = cleanedPath;
    changed = true;
  }

  if (changed) {
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }
}
