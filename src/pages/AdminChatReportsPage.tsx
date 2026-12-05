import { useState } from 'react';
import { Check, Loader2, MessageSquareWarning, Trash2 } from 'lucide-react';
import { AdminLayout } from '@/components/AdminLayout';
import { useAuthContext } from '@/components/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

type ChatPost = {
  id: string;
  nickname: string;
  client_id: string;
  message: string;
  created_at: string;
};

type ChatReport = {
  id: string;
  message_id: string;
  reporter_client_id: string;
  reason: string;
  details: string;
  created_at: string;
  post: ChatPost | null;
};

const reasonLabels: Record<string, string> = {
  harassment: 'Harassment or threats',
  hate_speech: 'Hate speech',
  spam: 'Spam or scam',
  sexual_content: 'Sexual content',
  other: 'Other',
};

export default function AdminChatReportsPage() {
  const { isAdmin, isLoading: isAuthLoading } = useAuthContext();
  const queryClient = useQueryClient();
  const [messageToDelete, setMessageToDelete] = useState<ChatPost | null>(null);

  const { data: reports = [], isLoading, isError } = useQuery({
    queryKey: ['chat-message-reports'],
    enabled: isAdmin,
    queryFn: async (): Promise<ChatReport[]> => {
      const { data: reportRows, error: reportError } = await supabase
        .from('chat_message_reports')
        .select('id, message_id, reporter_client_id, reason, details, created_at')
        .order('created_at', { ascending: false });
      if (reportError) throw reportError;
      if (!reportRows?.length) return [];

      const messageIds = [...new Set(reportRows.map((report) => report.message_id))];
      const { data: posts, error: postsError } = await supabase
        .from('chat_messages')
        .select('id, nickname, client_id, message, created_at')
        .in('id', messageIds);
      if (postsError) throw postsError;

      const postById = new Map((posts ?? []).map((post) => [post.id, post]));
      return reportRows.map((report) => ({
        ...report,
        post: postById.get(report.message_id) ?? null,
      }));
    },
  });

  const refreshReports = () => queryClient.invalidateQueries({ queryKey: ['chat-message-reports'] });

  const dismissReport = useMutation({
    mutationFn: async (reportId: string) => {
      const { error } = await supabase.from('chat_message_reports').delete().eq('id', reportId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Report dismissed');
      refreshReports();
    },
    onError: () => toast.error('Could not dismiss this report'),
  });

  const deletePost = useMutation({
    mutationFn: async (postId: string) => {
      const { error } = await supabase.from('chat_messages').delete().eq('id', postId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Chat message removed');
      setMessageToDelete(null);
      refreshReports();
    },
    onError: () => toast.error('Could not remove this message'),
  });

  if (isAuthLoading) {
    return <AdminLayout><div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div></AdminLayout>;
  }

  if (!isAdmin) {
    return <AdminLayout><div className="p-6 text-center text-muted-foreground">Access denied</div></AdminLayout>;
  }

  return (
    <AdminLayout>
      <div className="mx-auto max-w-4xl space-y-5 p-4 pb-24 md:p-6 md:pb-8">
        <header className="flex items-center gap-3 border-b border-border pb-4">
          <MessageSquareWarning className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Chat reports</h1>
            <p className="mt-1 text-sm text-muted-foreground">Review reported posts and remove content that breaks the community rules.</p>
          </div>
        </header>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
        ) : isError ? (
          <div className="py-10 text-center text-sm text-destructive">Could not load chat reports.</div>
        ) : reports.length === 0 ? (
          <div className="border-y border-border py-12 text-center">
            <Check className="mx-auto h-8 w-8 text-profit" />
            <p className="mt-3 font-medium text-foreground">No reports to review</p>
            <p className="mt-1 text-sm text-muted-foreground">New reports will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {reports.map((report) => (
              <article key={report.id} className="space-y-3 py-5 first:pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-sm font-semibold text-warning">{reasonLabels[report.reason] ?? 'Other'}</span>
                    <span className="text-xs text-muted-foreground">Reported {new Date(report.created_at).toLocaleString()}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">Reporter {report.reporter_client_id.slice(0, 8)}</span>
                </div>

                {report.post ? (
                  <div className="border-l-2 border-destructive/70 pl-4">
                    <p className="text-xs font-medium text-primary">{report.post.nickname} · {new Date(report.post.created_at).toLocaleString()}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">{report.post.message}</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">The reported message is no longer available.</p>
                )}

                {report.details && <p className="text-sm text-muted-foreground">Reporter note: {report.details}</p>}

                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => dismissReport.mutate(report.id)} disabled={dismissReport.isPending}>
                    <Check className="mr-2 h-4 w-4" /> Dismiss report
                  </Button>
                  {report.post && (
                    <Button variant="destructive" size="sm" onClick={() => setMessageToDelete(report.post)}>
                      <Trash2 className="mr-2 h-4 w-4" /> Remove message
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <AlertDialog open={!!messageToDelete} onOpenChange={(open) => !open && setMessageToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this chat message?</AlertDialogTitle>
            <AlertDialogDescription>
              The message will disappear for everyone, and its reports will be deleted with it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deletePost.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (messageToDelete) deletePost.mutate(messageToDelete.id);
              }}
            >
              {deletePost.isPending ? 'Removing…' : 'Remove message'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}