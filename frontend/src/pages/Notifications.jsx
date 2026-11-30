import { useState } from "react";
import { Mail, Send } from "lucide-react";

import api, { errorMessage } from "../lib/api";
import { EP, call } from "../lib/endpoints";
import { ErrorAlert, Field, PageHeader, SuccessAlert } from "../components/ui";

const NOTIFICATION_EMPTY = {
  eventType: "WORK_ORDER_ASSIGNED",
  subject: "",
  recipientEmails: "",
  message: "",
};

const EMAIL_EMPTY = { recipientMail: "", subject: "", body: "" };

const splitEmails = (value) =>
  value
    .split(/[,;\s]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);

export default function Notifications() {
  const [notification, setNotification] = useState(NOTIFICATION_EMPTY);
  const [email, setEmail] = useState(EMAIL_EMPTY);

  const [notifError, setNotifError] = useState("");
  const [notifNotice, setNotifNotice] = useState("");
  const [notifBusy, setNotifBusy] = useState(false);

  const [emailError, setEmailError] = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);

  const sendNotification = async (event) => {
    event.preventDefault();
    const recipients = splitEmails(notification.recipientEmails);
    if (recipients.length === 0) {
      setNotifError("Add at least one recipient email address.");
      return;
    }

    setNotifBusy(true);
    setNotifError("");
    setNotifNotice("");
    try {
      await call(api, EP.notifications.send, {
        body: {
          eventType: notification.eventType,
          subject: notification.subject,
          recipientEmails: recipients,
          message: notification.message,
        },
      });
      setNotifNotice(`Notification sent to ${recipients.length} recipient(s).`);
      setNotification({ ...NOTIFICATION_EMPTY, eventType: notification.eventType });
    } catch (err) {
      setNotifError(
        errorMessage(
          err,
          "Unable to send the notification. Check that mail is configured on the backend."
        )
      );
    } finally {
      setNotifBusy(false);
    }
  };

  const sendEmail = async (event) => {
    event.preventDefault();
    setEmailBusy(true);
    setEmailError("");
    setEmailNotice("");
    try {
      await call(api, EP.email.notify, { body: email });
      setEmailNotice(`Email dispatched to ${email.recipientMail}.`);
      setEmail(EMAIL_EMPTY);
    } catch (err) {
      setEmailError(
        errorMessage(
          err,
          "Unable to send the email. SMTP credentials may not be configured."
        )
      );
    } finally {
      setEmailBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Notifications & email"
        subtitle="Send multi-recipient notifications and direct emails."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">
            <Send className="h-4 w-4" aria-hidden="true" />
            Send notification
          </h2>

          <ErrorAlert message={notifError} onDismiss={() => setNotifError("")} />
          <SuccessAlert
            message={notifNotice}
            onDismiss={() => setNotifNotice("")}
          />

          <form onSubmit={sendNotification} className="mt-3 space-y-3">
            <Field label="Event type">
              <input
                required
                className="input"
                value={notification.eventType}
                onChange={(event) =>
                  setNotification((prev) => ({
                    ...prev,
                    eventType: event.target.value,
                  }))
                }
                placeholder="WORK_ORDER_ASSIGNED"
              />
            </Field>
            <Field label="Subject">
              <input
                required
                className="input"
                value={notification.subject}
                onChange={(event) =>
                  setNotification((prev) => ({
                    ...prev,
                    subject: event.target.value,
                  }))
                }
              />
            </Field>
            <Field
              label="Recipients"
              hint="Comma, semicolon or space separated email addresses."
            >
              <input
                required
                className="input"
                value={notification.recipientEmails}
                onChange={(event) =>
                  setNotification((prev) => ({
                    ...prev,
                    recipientEmails: event.target.value,
                  }))
                }
                placeholder="ops@company.com, tech@company.com"
              />
            </Field>
            <Field label="Message">
              <textarea
                required
                className="input min-h-28"
                value={notification.message}
                onChange={(event) =>
                  setNotification((prev) => ({
                    ...prev,
                    message: event.target.value,
                  }))
                }
              />
            </Field>
            <button type="submit" className="btn-primary" disabled={notifBusy}>
              {notifBusy ? "Sending…" : "Send notification"}
            </button>
          </form>
        </section>

        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">
            <Mail className="h-4 w-4" aria-hidden="true" />
            Send direct email
          </h2>

          <ErrorAlert message={emailError} onDismiss={() => setEmailError("")} />
          <SuccessAlert
            message={emailNotice}
            onDismiss={() => setEmailNotice("")}
          />

          <form onSubmit={sendEmail} className="mt-3 space-y-3">
            <Field label="Recipient">
              <input
                type="email"
                required
                className="input"
                value={email.recipientMail}
                onChange={(event) =>
                  setEmail((prev) => ({
                    ...prev,
                    recipientMail: event.target.value,
                  }))
                }
                placeholder="someone@company.com"
              />
            </Field>
            <Field label="Subject">
              <input
                required
                className="input"
                value={email.subject}
                onChange={(event) =>
                  setEmail((prev) => ({ ...prev, subject: event.target.value }))
                }
              />
            </Field>
            <Field label="Body">
              <textarea
                required
                className="input min-h-40"
                value={email.body}
                onChange={(event) =>
                  setEmail((prev) => ({ ...prev, body: event.target.value }))
                }
              />
            </Field>
            <button type="submit" className="btn-primary" disabled={emailBusy}>
              {emailBusy ? "Sending…" : "Send email"}
            </button>
          </form>

          <p className="mt-4 text-xs text-slate-500">
            Emails require MAIL_USERNAME and MAIL_PASSWORD to be configured on the
            backend. Every attempt is recorded in the email log.
          </p>
        </section>
      </div>
    </div>
  );
}
