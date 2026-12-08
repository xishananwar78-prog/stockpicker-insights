import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '@/components/AdminLayout';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3 border-b border-border py-6 last:border-b-0">
    <h2 className="text-lg font-semibold text-foreground">{title}</h2>
    <div className="space-y-3 text-sm leading-7 text-muted-foreground">{children}</div>
  </section>
);

export default function PrivacyPage() {
  return (
    <AdminLayout>
      <article className="mx-auto max-w-3xl px-4 py-8 pb-24 md:px-8 md:pb-10">
        <header className="border-b border-border pb-6">
          <p className="text-sm font-medium text-primary">stockPICKER · Time2Trade</p>
          <h1 className="mt-2 text-3xl font-bold text-foreground">Privacy Policy</h1>
          <p className="mt-2 text-sm text-muted-foreground">Last updated: December 4, 2026</p>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            This page explains the information used when you visit stockPICKER, use Community Chat, or sign in as a subscriber.
            For questions or data requests, email{' '}
            <a className="text-primary underline underline-offset-4" href="mailto:time2trade.pro@gmail.com">time2trade.pro@gmail.com</a>.
          </p>
        </header>

        <Section title="Information we use">
          <p>
            Community Chat does not require an account or email address. It uses the nickname you choose, your text messages,
            message times, and a random device identifier so your own messages can be shown on the right. Chat messages are
            visible to other visitors and are automatically deleted after 48 hours. Reports include the message, selected reason,
            optional details you enter, and the reporting device identifier; a report is removed when its chat message is deleted.
          </p>
          <p>
            Your nickname is saved in this browser for up to one year. The chat device identifier and the list of people you block
            remain in this browser until you reset your chat profile or clear its storage. Your chat-rules acceptance is also saved locally.
            Blocking only hides that sender on this device.
          </p>
          <p>
            Subscriber accounts use an email address and password to sign in and manage access. The email address is also kept in
            the account profile for subscriber administration. If you email us a payment or account-opening proof, we receive the
            message and attachments you choose to send. Please send only what is needed to handle your request.
          </p>
        </Section>

        <Section title="How information is used and shared">
          <p>
            We use account information to sign you in and manage subscriber access, and chat information to operate the public chat,
            process reports, and remove posts that violate the community rules. The app's managed cloud service stores account and
            chat records. Admins can review reports and remove chat messages.
          </p>
          <p>
            Google AdSense provides ads on selected Learning pages. Google may process browser, device, advertising, and ad-interaction
            information, including through cookies or similar technologies, under its own policies. You can learn about Google's ad
            practices in its <a className="text-primary underline underline-offset-4" href="https://policies.google.com/technologies/ads" target="_blank" rel="noreferrer">ad privacy information</a> and
            <a className="ml-1 text-primary underline underline-offset-4" href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">privacy policy</a>.
          </p>
          <p>
            Google Fonts is requested by your browser to display the site's text. Google may receive technical request information
            such as your IP address and browser details when serving those fonts. We also link to services such as Upstox, Google Play,
            and Telegram; if you follow those links, their own privacy policies apply.
          </p>
        </Section>

        <Section title="Visitor analytics">
          <p>
            Lovable's visitor analytics records pages visited, referral source, country, browser, operating system, device type,
            time spent, page load speed, errors, and clicks on buttons and links. It uses no cookies, stores nothing on your device,
            does not keep IP addresses, and does not identify visitors. Detailed data is kept for 90 days and daily summaries for one year.
          </p>
          <p>
            We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal.
            We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies
            and doesn't identify you. Lovable collects this data for us.{' '}
            <a className="text-primary underline underline-offset-4" href="https://lovable.dev/privacy" target="_blank" rel="noreferrer">Lovable's privacy policy</a>{' '}
            explains how it handles this data.
          </p>
          <p>
            Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version
            of the site. It holds no information about you and expires within 7 days.
          </p>
        </Section>

        <Section title="Storage, security, and your choices">
          <p>
            Chat messages and reports are kept for up to 48 hours. Account information is kept while an account is active and as needed
            to administer access. Chat settings include “Reset chat profile,” which removes the nickname, device identifier, and local
            block list from this browser; it does not immediately remove messages already posted. Email{' '}
            <a className="text-primary underline underline-offset-4" href="mailto:time2trade.pro@gmail.com?subject=Data%20deletion%20request">time2trade.pro@gmail.com</a>{' '}
            to request deletion of account information or to ask about a chat post before its automatic deletion.
          </p>
          <p>
            The site uses HTTPS to protect information in transit. No online service can guarantee absolute security. Privacy rules
            differ by country; please check these practices with someone familiar with the rules where your visitors are.
          </p>
        </Section>

        <p className="pt-4 text-sm text-muted-foreground">
          Read our <Link className="text-primary underline underline-offset-4" to="/terms">Terms & Community Guidelines</Link>.
        </p>
      </article>
    </AdminLayout>
  );
}