import { describe, expect, it } from 'vitest';
import { filterBlockedMessages, parseBlockedClientIds } from '@/lib/chatSafety';

describe('chat safety helpers', () => {
  it('keeps only valid unique blocked device identifiers', () => {
    expect(parseBlockedClientIds('["device-1234","device-1234",4,"x"]')).toEqual(['device-1234']);
  });

  it('hides messages from blocked senders and keeps other messages', () => {
    const messages = [
      { id: '1', client_id: 'blocked-device' },
      { id: '2', client_id: 'other-device' },
    ];

    expect(filterBlockedMessages(messages, ['blocked-device'])).toEqual([messages[1]]);
  });
});