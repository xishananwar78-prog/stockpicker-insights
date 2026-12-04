export interface ChatSender {
  client_id: string;
}

export function parseBlockedClientIds(raw: string | null): string[] {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((value): value is string =>
      typeof value === 'string' && value.length >= 4 && value.length <= 80
    ))];
  } catch {
    return [];
  }
}

export function filterBlockedMessages<T extends ChatSender>(
  messages: T[],
  blockedClientIds: string[],
): T[] {
  const blocked = new Set(blockedClientIds);
  return messages.filter((message) => !blocked.has(message.client_id));
}