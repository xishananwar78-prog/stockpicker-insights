import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Flag, MessageCircle, MoreHorizontal, RotateCcw, Send, ShieldBan, Trash2, UserRoundX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '@/components/AdminLayout';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { filterBlockedMessages, parseBlockedClientIds } from '@/lib/chatSafety';

interface ChatMessage {
  id: string;
  nickname: string;
  client_id: string;
  message: string;
  created_at: string;
}

const NICK_KEY = 'sp_chat_nickname';
const CID_KEY = 'sp_chat_client_id';
const NICK_EXP_KEY = 'sp_chat_nickname_exp';
const TERMS_KEY = 'sp_chat_guidelines_accepted';
const BLOCKED_KEY = 'sp_chat_blocked_ids';
const BLOCKED_NAMES_KEY = 'sp_chat_blocked_names';

const reportReasons = [
  { value: 'harassment', label: 'Harassment or threats' },
  { value: 'hate_speech', label: 'Hate speech' },
  { value: 'spam', label: 'Spam or scam' },
  { value: 'sexual_content', label: 'Sexual content' },
  { value: 'other', label: 'Other' },
];

function safeGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function getStoredNickname(): string | null {
  try {
    const exp = Number(safeGetItem(NICK_EXP_KEY) || '0');
    if (exp && Date.now() > exp) {
      localStorage.removeItem(NICK_KEY);
      localStorage.removeItem(NICK_EXP_KEY);
      return null;
    }
    return safeGetItem(NICK_KEY);
  } catch {
    return null;
  }
}

function getClientId(): string {
  try {
    let id = localStorage.getItem(CID_KEY);
    if (!id) {
      id = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)) + Date.now().toString(36);
      localStorage.setItem(CID_KEY, id);
    }
    return id;
  } catch {
    return (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 40);
  }
}

function getBlockedNames(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(safeGetItem(BLOCKED_NAMES_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
  } catch {
    return {};
  }
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function nickColor(nickname: string) {
  let h = 0;
  for (let i = 0; i < nickname.length; i++) h = (h * 31 + nickname.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  return `hsl(${hue} 70% 65%)`;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [nickname, setNickname] = useState<string | null>(() => getStoredNickname());
  const [guidelinesAccepted, setGuidelinesAccepted] = useState(() => safeGetItem(TERMS_KEY) === 'true');
  const [askNick, setAskNick] = useState(false);
  const [draftNick, setDraftNick] = useState(() => getStoredNickname() ?? '');
  const [guidelinesChecked, setGuidelinesChecked] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [reportTarget, setReportTarget] = useState<ChatMessage | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [blockedDialogOpen, setBlockedDialogOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [blockedClientIds, setBlockedClientIds] = useState<string[]>(() =>
    parseBlockedClientIds(safeGetItem(BLOCKED_KEY))
  );
  const [blockedNames, setBlockedNames] = useState<Record<string, string>>(() => getBlockedNames());
  const clientId = useRef<string>(getClientId());
  const scrollRef = useRef<HTMLDivElement>(null);
  const visibleMessages = useMemo(
    () => filterBlockedMessages(messages, blockedClientIds),
    [messages, blockedClientIds],
  );

  useEffect(() => {
    if (!nickname || !guidelinesAccepted) {
      setDraftNick(nickname ?? '');
      setGuidelinesChecked(guidelinesAccepted);
      setAskNick(true);
    }
  }, [nickname, guidelinesAccepted]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(500);
      if (!cancelled && !error && data) setMessages(data as ChatMessage[]);
    })();

    const channel = supabase
      .channel('chat_messages_rt')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        setMessages((prev) => {
          const next = payload.new as ChatMessage;
          if (prev.some((m) => m.id === next.id)) return prev;
          return [...prev, next];
        });
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [visibleMessages.length]);

  const saveNickname = (e: FormEvent) => {
    e.preventDefault();
    const v = draftNick.trim();
    if (v.length < 2 || v.length > 30) {
      toast.error('Nickname must be 2-30 characters');
      return;
    }
    if (!guidelinesChecked) {
      toast.error('Please agree to the chat rules before joining');
      return;
    }
    const oneYear = 365 * 24 * 60 * 60 * 1000;
    try {
      localStorage.setItem(NICK_KEY, v);
      localStorage.setItem(NICK_EXP_KEY, String(Date.now() + oneYear));
      localStorage.setItem(TERMS_KEY, 'true');
    } catch {
      toast.error('Could not save your chat profile on this device');
      return;
    }
    setNickname(v);
    setGuidelinesAccepted(true);
    setAskNick(false);
    toast.success(`Welcome, ${v}!`);
  };

  const sendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!nickname || !guidelinesAccepted) { setAskNick(true); return; }
    const msg = text.trim();
    if (!msg) return;
    if (msg.length > 1000) { toast.error('Message too long'); return; }
    setSending(true);
    const { error } = await supabase.from('chat_messages').insert({
      nickname,
      client_id: clientId.current,
      message: msg,
    });
    setSending(false);
    if (error) {
      toast.error('Failed to send');
      return;
    }
    setText('');
  };

  const blockUser = (message: ChatMessage) => {
    if (message.client_id === clientId.current || blockedClientIds.includes(message.client_id)) return;
    const nextIds = [...blockedClientIds, message.client_id];
    const nextNames = { ...blockedNames, [message.client_id]: message.nickname };
    try {
      localStorage.setItem(BLOCKED_KEY, JSON.stringify(nextIds));
      localStorage.setItem(BLOCKED_NAMES_KEY, JSON.stringify(nextNames));
    } catch {
      toast.error('Could not save your blocked list on this device');
      return;
    }
    setBlockedClientIds(nextIds);
    setBlockedNames(nextNames);
    toast.success(`${message.nickname} is now hidden on this device`);
  };

  const unblockUser = (blockedId: string) => {
    const nextIds = blockedClientIds.filter((id) => id !== blockedId);
    const nextNames = { ...blockedNames };
    delete nextNames[blockedId];
    try {
      localStorage.setItem(BLOCKED_KEY, JSON.stringify(nextIds));
      localStorage.setItem(BLOCKED_NAMES_KEY, JSON.stringify(nextNames));
    } catch {
      toast.error('Could not update your blocked list');
      return;
    }
    setBlockedClientIds(nextIds);
    setBlockedNames(nextNames);
  };

  const submitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !reportReason) {
      toast.error('Choose a reason for the report');
      return;
    }
    setIsReporting(true);
    const { error } = await supabase.from('chat_message_reports').insert({
      message_id: reportTarget.id,
      reporter_client_id: clientId.current,
      reason: reportReason,
      details: reportDetails.trim(),
    });
    setIsReporting(false);
    if (error) {
      toast.error(error.code === '23505' ? 'You have already reported this message' : 'Could not send this report');
      return;
    }
    toast.success('Report sent to the moderation team');
    setReportTarget(null);
    setReportReason('');
    setReportDetails('');
  };

  const resetChatProfile = () => {
    try {
      [NICK_KEY, CID_KEY, NICK_EXP_KEY, TERMS_KEY, BLOCKED_KEY, BLOCKED_NAMES_KEY].forEach((key) => localStorage.removeItem(key));
    } catch {
      toast.error('Could not clear this device’s chat profile');
      return;
    }
    clientId.current = getClientId();
    setNickname(null);
    setGuidelinesAccepted(false);
    setDraftNick('');
    setGuidelinesChecked(false);
    setBlockedClientIds([]);
    setBlockedNames({});
    setResetDialogOpen(false);
    setAskNick(true);
    toast.success('Local chat profile cleared');
  };

  return (
    <AdminLayout>
      <div className="flex flex-col h-[calc(100vh-9rem)] md:h-screen max-w-3xl mx-auto">
        <div className="px-4 py-3 border-b border-border bg-card/50 backdrop-blur sticky top-0 z-10 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/15 flex items-center justify-center">
            <MessageCircle className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-base font-semibold text-foreground">Community Chat</h1>
            <p className="text-[11px] text-muted-foreground">
              {nickname && guidelinesAccepted ? <>You're chatting as <span className="text-primary font-medium">{nickname}</span> · Messages delete after 48 hours</> : 'Choose a nickname and agree to the chat rules · Messages delete after 48 hours'}
            </p>
          </div>
          {nickname && (
            <Button variant="ghost" size="sm" onClick={() => { setDraftNick(nickname); setGuidelinesChecked(guidelinesAccepted); setAskNick(true); }}>
              Change
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label="Chat settings">
                <MoreHorizontal className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setBlockedDialogOpen(true)}>
                <ShieldBan className="mr-2 h-4 w-4" /> Blocked senders ({blockedClientIds.length})
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setResetDialogOpen(true)}>
                <RotateCcw className="mr-2 h-4 w-4" /> Reset chat profile
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-2 bg-background">
          {visibleMessages.length === 0 && (
            <div className="text-center text-sm text-muted-foreground py-12">
              {messages.length > 0 ? 'Messages from blocked senders are hidden on this device.' : 'No messages yet. Be the first to say hi 👋'}
            </div>
          )}
          {visibleMessages.map((m, i) => {
            const isMine = m.client_id === clientId.current;
            const prev = visibleMessages[i - 1];
            const showName = !isMine && (!prev || prev.client_id !== m.client_id);
            return (
              <div key={m.id} className={cn('flex', isMine ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'max-w-[78%] rounded-2xl px-3.5 py-2 shadow-sm',
                    isMine
                      ? 'bg-primary text-primary-foreground rounded-br-sm'
                      : 'bg-card border border-border text-foreground rounded-bl-sm'
                  )}
                >
                  <div className="mb-0.5 flex min-h-7 items-center justify-between gap-3">
                    {showName ? (
                      <div className="text-[11px] font-semibold" style={{ color: nickColor(m.nickname) }}>{m.nickname}</div>
                    ) : <span aria-hidden="true" />}
                    {!isMine && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-muted-foreground" aria-label={`Actions for ${m.nickname}'s message`}>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => { setReportTarget(m); setReportReason(''); }}>
                            <Flag className="mr-2 h-4 w-4" /> Report message
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => blockUser(m)}>
                            <UserRoundX className="mr-2 h-4 w-4" /> Block sender
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                  <div className="text-sm whitespace-pre-wrap break-words leading-snug">{m.message}</div>
                  <div className={cn('text-[10px] mt-1 text-right', isMine ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
                    {formatTime(m.created_at)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={sendMessage} className="border-t border-border bg-card p-2.5 flex items-center gap-2 sticky bottom-0">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={nickname && guidelinesAccepted ? 'Type a message...' : 'Agree to the chat rules to join'}
            maxLength={1000}
            className="flex-1 rounded-full bg-background"
            onFocus={() => { if (!nickname || !guidelinesAccepted) setAskNick(true); }}
          />
          <Button type="submit" size="icon" className="rounded-full h-10 w-10 shrink-0" aria-label="Send message" disabled={sending || !text.trim() || !nickname || !guidelinesAccepted}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>

      <Dialog open={askNick} onOpenChange={(o) => { if (!o && (!nickname || !guidelinesAccepted)) return; setAskNick(o); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{nickname ? 'Confirm your chat profile' : 'Join Community Chat'}</DialogTitle>
            <DialogDescription>
              Choose a nickname. It stays on this device for up to one year; chat posts are public and deleted after 48 hours.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveNickname} className="space-y-3">
            <Input
              autoFocus
              value={draftNick}
              onChange={(e) => setDraftNick(e.target.value)}
              placeholder="e.g. TraderRaj"
              maxLength={30}
            />
            <div className="flex items-start gap-3 rounded-md border border-border p-3">
              <Checkbox
                id="accept-chat-guidelines"
                checked={guidelinesChecked}
                onCheckedChange={(checked) => setGuidelinesChecked(checked === true)}
                className="mt-1"
              />
              <label htmlFor="accept-chat-guidelines" className="text-xs leading-5 text-muted-foreground">
                I agree to the <Link className="text-primary underline underline-offset-2" to="/terms">Terms & Community Guidelines</Link> and have read the{' '}
                <Link className="text-primary underline underline-offset-2" to="/privacy">Privacy Policy</Link>.
              </label>
            </div>
            <DialogFooter>
              <Button type="submit" className="w-full" disabled={!guidelinesChecked}>Continue</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!reportTarget} onOpenChange={(open) => { if (!open) setReportTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report this message</DialogTitle>
            <DialogDescription>Choose the reason that best describes the issue. Reports are reviewed by an admin.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitReport} className="space-y-4">
            <Select value={reportReason} onValueChange={setReportReason}>
              <SelectTrigger aria-label="Report reason"><SelectValue placeholder="Choose a reason" /></SelectTrigger>
              <SelectContent>
                {reportReasons.map((reason) => <SelectItem key={reason.value} value={reason.value}>{reason.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input
              value={reportDetails}
              onChange={(event) => setReportDetails(event.target.value)}
              placeholder="Add a short note (optional)"
              maxLength={500}
            />
            <DialogFooter>
              <Button type="submit" disabled={isReporting || !reportReason}>
                {isReporting ? 'Sending…' : 'Send report'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={blockedDialogOpen} onOpenChange={setBlockedDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Blocked senders</DialogTitle>
            <DialogDescription>Blocked senders are hidden only on this device. They can still post and remain visible to others.</DialogDescription>
          </DialogHeader>
          {blockedClientIds.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">No senders are blocked.</p>
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {blockedClientIds.map((id) => (
                <div key={id} className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{blockedNames[id] || 'Blocked sender'}</p>
                    <p className="text-xs text-muted-foreground">Hidden on this device</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => unblockUser(id)} aria-label={`Unblock ${blockedNames[id] || 'sender'}`}>
                    Unblock
                  </Button>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset your chat profile on this device?</AlertDialogTitle>
            <AlertDialogDescription>
              This clears your nickname, device identifier, and blocked list here. Messages you already sent stay visible until their 48-hour deletion.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={(event) => { event.preventDefault(); resetChatProfile(); }}>
              <Trash2 className="mr-2 h-4 w-4" /> Reset profile
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}