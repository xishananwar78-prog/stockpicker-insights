import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '@/components/AdminLayout';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3 border-b border-border py-6 last:border-b-0">
    <h2 className="text-lg font-semibold text-foreground">{title}</h2>
    <div className="space-y-3 text-sm leading-7 text-muted-foreground">{children}</div>
  </section>
);

export default function TermsPage() {
  return (
    <AdminLayout>
      <article className="mx-auto max-w-3xl px-4 py-8 pb-24 md:px-8 md:pb-10">
        <header className="border-b border-border pb-6">
          <p className="text-sm font-medium text-primary">stockPICKER · Time2Trade</p>
          <h1 className="mt-2 text-3xl font-bold text-foreground">Terms & Community Guidelines</h1>
          <p className="mt-2 text-sm text-muted-foreground">Last updated: December 4, 2026</p>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            These terms cover use of stockPICKER and its public Community Chat. By using the site, and before sending a chat message,
            you agree to follow these rules.
          </p>
        </header>

        <Section title="Community Chat rules">
          <p>Keep the chat useful and respectful. Do not post:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Harassment, threats, hate speech, sexual exploitation, or content that targets or harms another person.</li>
            <li>Spam, scams, impersonation, unlawful material, or misleading claims about a person, company, or security.</li>
            <li>Private or sensitive information, including passwords, account details, phone numbers, or payment information.</li>
            <li>Content intended to manipulate markets or encourage unlawful trading activity.</li>
          </ul>
          <p>
            Chat messages are public to other visitors, not private messages. Use a nickname and do not include information you want to keep private.
            Messages are automatically deleted after 48 hours.
          </p>
        </Section>

        <Section title="Reporting and blocking">
          <p>
            Use the menu beside a message to report it or block its sender. Reports are sent to admins for review; admins may remove content that
            violates these rules. Blocking hides that sender only on the browser or device where you blocked them. It does not prevent them from
            posting or hide their messages from other people.
          </p>
        </Section>

        <Section title="Accounts and information">
          <p>
            Community Chat can be used without signing in or providing an email address. Subscriber features require an account and the email
            address used to create it. Keep your sign-in details secure and contact us if you believe your account is being misused.
          </p>
          <p>
            We may remove reported content that violates these guidelines and may change or suspend site features when needed to protect the community.
            For privacy details and data requests, read the <Link className="text-primary underline underline-offset-4" to="/privacy">Privacy Policy</Link>.
          </p>
        </Section>

        <Section title="Financial information">
          <p>
            Stock recommendations and learning materials are for general information and education. They are not personalized investment advice or
            a promise of returns. Market decisions involve risk; you are responsible for your own research and decisions.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Questions about these terms or a community report can be sent to{' '}
            <a className="text-primary underline underline-offset-4" href="mailto:time2trade.pro@gmail.com">time2trade.pro@gmail.com</a>.
          </p>
        </Section>
      </article>
    </AdminLayout>
  );
}