# Founder feedback email

New password and Google signups create a durable email job as part of account creation. Existing accounts and subsequent logins do not create jobs. No migration is required because jobs use the existing workspace record table.

The job becomes eligible 24 hours after account creation. The configured cron checks every five minutes, so normal delivery is between 24 hours and 24 hours 5 minutes after signup. Delayed or unavailable cron execution can delay delivery further.

Deploy the updated app and enable its cron schedule on a hosting plan that supports this frequency. Set CRON_SECRET for the cron endpoint and configure Resend with a sender that can deliver to customers. The route is /api/cron/founder-feedback and accepts the existing cron authorization mechanism. A local development server does not run hosted cron jobs automatically.

The email uses the founder_feedback template, addresses the user by name, and sets Reply-To to FOUNDER_REPLY_TO or curiousharsh03@gmail.com. Disabled email notifications suppress the message.

Concurrent workers claim each job once. Accepted sends are recorded as sent. Ambiguous failures remain unconfirmed and require checking provider delivery records before any manual retry. This avoids silently sending the founder email twice. The worker processes up to 25 jobs per invocation.

This change does not send an immediate email or schedule a retrospective campaign for existing users.
