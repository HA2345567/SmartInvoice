# Domain verification

Verified on 2026-12-28T04:19:28.585Z

- Added apex A record smartinvoice.dev -> 216.198.79.1 at Name.com. Existing www A record preserved.
- Issued Vercel TLS certificate for smartinvoice.dev.
- Vercel domains verify reports configured-correctly, certificate issued, project smartinvoice.
- HTTPS GET returned 200 for both smartinvoice.dev and www.smartinvoice.dev.
- Opened root domain in browser and verified SmartInvoice homepage.
- Added Resend DKIM TXT and rsend/send CNAME records. Public DNS resolves all three. Resend reports verified for the domain and all three records. A test from hello@smartinvoice.dev to the approved founder inbox was accepted and reported delivered.

These checks verify domain routing and HTTPS. They do not certify the deployed application feature set or deploy local changes.

- Name.com forwarding rules saved for support@smartinvoice.dev and hello@smartinvoice.dev to the approved founder inbox. Public MX records resolve to Name.com; sending subdomain records remain intact. Inbound forwarding has not been tested from an independent mailbox.
