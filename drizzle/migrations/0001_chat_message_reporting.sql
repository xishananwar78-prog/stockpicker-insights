CREATE TABLE public.chat_message_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
  reporter_client_id text NOT NULL,
  reason text NOT NULL CHECK (reason IN ('harassment', 'hate_speech', 'spam', 'sexual_content', 'other')),
  details text NOT NULL DEFAULT '' CHECK (char_length(details) <= 500),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT chat_message_reports_one_per_device UNIQUE (message_id, reporter_client_id)
);

GRANT INSERT ON public.chat_message_reports TO anon;
GRANT INSERT, SELECT, DELETE ON public.chat_message_reports TO authenticated;
GRANT ALL ON public.chat_message_reports TO service_role;

ALTER TABLE public.chat_message_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can report chat messages"
ON public.chat_message_reports
FOR INSERT
TO anon, authenticated
WITH CHECK (
  char_length(reporter_client_id) >= 4
  AND char_length(reporter_client_id) <= 80
  AND reason IN ('harassment', 'hate_speech', 'spam', 'sexual_content', 'other')
  AND char_length(details) <= 500
);

CREATE POLICY "Admins can review chat reports"
ON public.chat_message_reports
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can dismiss chat reports"
ON public.chat_message_reports
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));