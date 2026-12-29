# SmartInvoice email copy

All templates use plain text. Replace the placeholders with confirmed values before sending. Attach a PDF only where the email says one is attached.

Existing delivery flows use plain text for invoices, recurring invoices, reminders, proposals, shared documents, workspace invitations, AI follow-ups, and delivery tests. Account, trial, subscription, export, and support templates below are prepared copy. Their presence does not enable automatic delivery. Connect each to a confirmed application event before use. Subscription copy must use the actual paid plan and provider-confirmed dates. Security alerts must describe recorded events.

## trial day three

Subject — How is your SmartInvoice trial going?

Hi {{name}},

You’re on day 3 of your seven-day SmartInvoice trial. How is it going so far?

If you haven’t explored the workspace yet, try adding a customer, organizing a project, or creating a proposal. Start with whichever task would help your business most.

Continue your trial
{{workspace_url}}

Your trial ends on {{trial_end_date}}. Free invoice creation and PDF downloads remain available after the trial.

The SmartInvoice team

---

## trial final day

Subject — Today is the final day of your SmartInvoice trial

Hi {{name}},

You’re on the final day of your seven-day SmartInvoice trial. Paid workspace access ends on {{trial_end_date}}.

If SmartInvoice is useful for your business, choose a plan to keep using the paid workspace features.

Review the plans
{{billing_url}}

Your saved data remains available for export. You can continue creating and downloading free invoices without a paid plan.

Thank you for trying SmartInvoice,
The SmartInvoice team

---

## founder feedback

Subject — How was your first experience with SmartInvoice?

Hi {{name}},

I’m Harsh Bhardwaj, the founder of SmartInvoice. Thanks for giving it a try.

I wanted to check in personally—were you able to create the invoice you needed? Was anything confusing, missing, or frustrating?

Just reply to this email. Even a sentence or two would help me understand what to improve.

Thanks for your time,
Harsh Bhardwaj
Founder, SmartInvoice

---

## welcome

Subject — Welcome to SmartInvoice, {{name}}

Hi {{name}},

Your SmartInvoice workspace is ready. Add your business details, create your first invoice, and preview it before sending.

Open your workspace
{{workspace_url}}

You can find your current plan and trial details in workspace settings.

Thank you for choosing SmartInvoice,
The SmartInvoice team

---

## verify email

Subject — Verify your SmartInvoice email address

Hi {{name}},

Please verify this email address to finish setting up your account.

Verify your email
{{verification_url}}

This link expires in {{expiry_minutes}} minutes. If you did not create this account, you can ignore this message.

The SmartInvoice team

---

## password reset

Subject — Reset your SmartInvoice password

Hi {{name}},

We received a request to reset your password. Use the link below to choose a new one.

Reset your password
{{reset_url}}

This link expires in {{expiry_minutes}} minutes. If you did not request a reset, no action is needed and your password will stay the same.

The SmartInvoice team

---

## password changed

Subject — Your SmartInvoice password was changed

Hi {{name}},

Your password was changed on {{changed_at}}.

If you made this change, no action is needed. If you do not recognize it, reset your password and contact support.

Secure your account
{{reset_url}}

Contact support
{{support_email}}

The SmartInvoice team

---

## new sign in

Subject — New sign-in to your SmartInvoice account

Hi {{name}},

A new sign-in was recorded on {{signed_in_at}}.

Device {{device}}
Approximate location {{location}}

If this was you, no action is needed. If you do not recognize this activity, reset your password and review your account.

Review your account
{{account_url}}

The SmartInvoice team

---

## email changed

Subject — Your SmartInvoice email address was updated

Hi {{name}},

Your account email was changed to {{new_email}} on {{changed_at}}.

If you did not make this change, contact support as soon as possible.

{{support_email}}

The SmartInvoice team

---

## workspace invitation

Subject — {{inviter}} invited you to {{workspace}}

Hello,

{{inviter}} invited you to join {{workspace}} on SmartInvoice as a {{role}}.

Accept your invitation
{{invitation_url}}

Sign in with {{email}} to accept. This invitation expires in seven days.

If you were not expecting this invitation, you can ignore it.

The SmartInvoice team

---

## invitation accepted

Subject — {{name}} joined {{workspace}}

Hi {{owner_name}},

{{name}} accepted your invitation and joined {{workspace}} as a {{role}}.

Review your team
{{team_url}}

The SmartInvoice team

---

## workspace role changed

Subject — Your role in {{workspace}} has changed

Hi {{name}},

Your role in {{workspace}} is now {{role}}. Your available workspace actions have been updated.

Open the workspace
{{workspace_url}}

If you have questions, contact your workspace owner.

The SmartInvoice team

---

## invoice sent

Subject — Invoice {{invoice_number}} from {{business_name}}

Hi {{client_name}},

Thank you for working with {{business_name}}. Your invoice is ready, and a PDF copy is attached for your records.

Invoice {{invoice_number}}
Issued {{issue_date}}
Due {{due_date}}
Amount due {{amount}}

Please use the payment details in the attached invoice. If anything needs clarifying, contact us before making payment.

Thank you,
{{business_name}}
{{contact_email}}

---

## recurring invoice

Subject — Your {{billing_period}} invoice from {{business_name}}

Hi {{client_name}},

Your invoice for {{billing_period}} is ready. A PDF copy is attached.

Invoice {{invoice_number}}
Amount due {{amount}}
Due {{due_date}}

Please review the invoice and use its payment details when arranging payment.

Thank you,
{{business_name}}
{{contact_email}}

---

## invoice updated

Subject — Updated invoice {{invoice_number}} from {{business_name}}

Hi {{client_name}},

We have updated invoice {{invoice_number}}. Please use the attached version in place of the previous copy.

What changed
{{change_summary}}

Current amount due {{amount}}
Due {{due_date}}

If you have already paid, contact us so we can reconcile the update.

Thank you,
{{business_name}}
{{contact_email}}

---

## invoice voided

Subject — Invoice {{invoice_number}} has been canceled

Hi {{client_name}},

Invoice {{invoice_number}} from {{business_name}} has been canceled. Please do not make a payment against it.

{{reason}}

If you have already paid, contact us so we can confirm the next steps.

Thank you,
{{business_name}}
{{contact_email}}

---

## payment due soon

Subject — Invoice {{invoice_number}} is due on {{due_date}}

Hi {{client_name}},

A friendly reminder that invoice {{invoice_number}} for {{amount}} is due on {{due_date}}.

Please refer to the payment details on your invoice. If you have already paid, thank you. Send us the payment reference so we can update our records.

For questions or a copy of the invoice, contact {{contact_email}}.

Thank you,
{{business_name}}

---

## payment due today

Subject — Invoice {{invoice_number}} is due today

Hi {{client_name}},

Invoice {{invoice_number}} for {{amount}} is due today.

Please use the payment details on your invoice. If payment is already on its way, thank you. A payment reference will help us match it to your invoice.

Contact {{contact_email}} if you need assistance.

Thank you,
{{business_name}}

---

## payment overdue

Subject — Payment reminder for invoice {{invoice_number}}

Hi {{client_name}},

Our records show that invoice {{invoice_number}} for {{amount}} remains unpaid. It was due on {{due_date}}.

Please let us know when payment is expected. If you have already paid, send us the payment reference so we can check our records.

If you need to discuss payment timing, contact {{contact_email}}.

Thank you,
{{business_name}}

---

## payment follow up

Subject — Please review outstanding invoice {{invoice_number}}

Hi {{client_name}},

We are following up on invoice {{invoice_number}}. The outstanding amount is {{amount}}, originally due on {{due_date}}.

Please arrange payment or contact us by {{response_date}} to discuss the next steps. If there is an issue with the invoice, we would appreciate the opportunity to resolve it.

If payment has already been made, please share the payment reference.

Thank you,
{{business_name}}
{{contact_email}}

---

## payment received

Subject — Payment received for invoice {{invoice_number}}

Hi {{client_name}},

Thank you. We have recorded your payment of {{amount}} for invoice {{invoice_number}}.

Payment date {{payment_date}}
Payment reference {{payment_reference}}
Remaining balance {{remaining_balance}}

Please keep this confirmation for your records. For any questions, contact {{contact_email}}.

Thank you,
{{business_name}}

---

## credit note

Subject — Credit note {{credit_number}} from {{business_name}}

Hi {{client_name}},

We have issued credit note {{credit_number}} for {{credit_amount}}, relating to invoice {{invoice_number}}. A copy is attached.

Reason
{{reason}}

How the credit will be applied
{{credit_details}}

For any questions, contact {{contact_email}}.

Thank you,
{{business_name}}

---

## quote shared

Subject — Quote {{quote_number}} from {{business_name}}

Hi {{client_name}},

Thank you for considering {{business_name}}. Your quote is ready to review.

Quote {{quote_number}}
Quoted total {{amount}}
Valid until {{valid_until}}

Review the quote
{{document_url}}

This access link expires in seven days. If you have questions or would like to discuss the scope, contact {{contact_email}} before accepting.

Thank you,
{{business_name}}

---

## proposal shared

Subject — Your proposal from {{business_name}} — {{proposal_title}}

Hi {{client_name}},

We have prepared your proposal for {{proposal_title}}. Please review the scope, pricing, and terms before accepting.

Proposal {{proposal_number}}
Proposed total {{amount}}

Review and accept the proposal
{{document_url}}

This link expires in seven days. We are happy to answer questions or discuss changes.

Thank you,
{{business_name}}
{{contact_email}}

---

## proposal accepted

Subject — {{client_name}} accepted proposal {{proposal_number}}

Hi {{name}},

{{client_name}} accepted {{proposal_title}} on {{accepted_at}}.

Proposal {{proposal_number}}
Accepted total {{amount}}

Review the accepted proposal and confirm the next steps with your customer.

{{proposal_url}}

The SmartInvoice team

---

## document shared

Subject — {{sender}} shared {{document_title}} with you

Hello,

{{sender}} shared {{document_title}} with you through SmartInvoice.

View the document
{{document_url}}

This link expires in seven days. Keep it private and contact the sender if you need an updated link.

Thank you,
The SmartInvoice team

---

## trial started

Subject — Your seven-day SmartInvoice trial has started

Hi {{name}},

Your seven-day trial is active until {{trial_end_date}}. You can now explore the workspace and try the tools included in your trial.

Open your workspace
{{workspace_url}}

When the trial ends, choose a plan to continue using paid workspace features. You can still create and download free invoices and export your saved data.

The SmartInvoice team

---

## trial ending

Subject — Your SmartInvoice trial ends on {{trial_end_date}}

Hi {{name}},

Your trial ends on {{trial_end_date}}. If you would like to continue using paid workspace features, you can choose a plan from your workspace.

Review the plans
{{billing_url}}

Your saved data remains available for export. Free invoice creation and downloads remain available.

The SmartInvoice team

---

## trial ended

Subject — Your SmartInvoice trial has ended

Hi {{name}},

Your trial has ended. Paid workspace features are now paused until you choose a plan.

Your saved data has been retained, and you can export it. You can also continue creating and downloading free invoices.

Review the plans
{{billing_url}}

Export your data
{{export_url}}

The SmartInvoice team

---

## subscription active

Subject — Your SmartInvoice {{plan_name}} plan is active

Hi {{name}},

Your {{plan_name}} plan is active for {{workspace}}.

Recurring price {{price}} per month
Next billing date {{next_billing_date}}

Manage your subscription
{{billing_url}}

Thank you for choosing SmartInvoice.

The SmartInvoice team

---

## subscription payment failed

Subject — Action needed for your SmartInvoice subscription payment

Hi {{name}},

We could not confirm the subscription payment of {{amount}} for {{workspace}}.

Please review your billing details to keep your subscription up to date. If your bank shows a completed payment, contact support before making another payment.

Review billing
{{billing_url}}

{{support_email}}

The SmartInvoice team

---

## subscription canceled

Subject — Your SmartInvoice subscription cancellation is confirmed

Hi {{name}},

Your {{plan_name}} subscription for {{workspace}} has been canceled.

Paid access ends on {{access_end_date}}. Your saved data will remain available for export, and free invoice creation and downloads remain available.

Review billing and access details
{{billing_url}}

Thank you for using SmartInvoice,
The SmartInvoice team

---

## export ready

Subject — Your SmartInvoice data export is ready

Hi {{name}},

Your requested export for {{workspace}} is ready.

Download your export
{{download_url}}

This link expires on {{expires_at}}. Your export may contain customer and financial information. Store it securely and share it only with people you trust.

The SmartInvoice team

---

## delivery test

Subject — SmartInvoice email delivery test

Hi {{name}},

This is the email delivery test you requested from SmartInvoice. No payment is required and no customer action is needed.

If you can read this message, it has reached this mailbox.

The SmartInvoice team

---

## support received

Subject — We received your SmartInvoice support request — {{ticket_reference}}

Hi {{name}},

Thank you for contacting SmartInvoice. We have received your request about {{topic}}.

Reference {{ticket_reference}}

Please keep this reference if you contact us again. Do not send passwords, API keys, or payment-card details.

The SmartInvoice team

---

## account deletion requested

Subject — Confirm your SmartInvoice account deletion request

Hi {{name}},

We received a request to delete your SmartInvoice account. Before continuing, export any records you need to keep and review the deletion details shown on the confirmation page.

Review and confirm the request
{{confirmation_url}}

This link expires in {{expiry_minutes}} minutes. If you did not request deletion, ignore this email and contact support.

{{support_email}}

The SmartInvoice team

---

## account deleted

Subject — Your SmartInvoice account deletion is complete

Hi {{name}},

Your SmartInvoice account deletion was completed on {{deleted_at}}.

For details about retained billing records and other applicable retention requirements, refer to our privacy policy.

{{privacy_url}}

If you did not request this, contact {{support_email}}.

The SmartInvoice team
