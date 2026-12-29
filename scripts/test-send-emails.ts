import dotenv from 'dotenv';
dotenv.config({path:'.env.local'});dotenv.config();
import {randomUUID} from 'node:crypto';
import {EmailService} from '../lib/email-service';

/** No customer mail or financial sample data. Default is a connection check. */
async function main(){
 if(!process.env.EMAIL_USER||!process.env.EMAIL_PASS)throw new Error('Configure EMAIL_USER and EMAIL_PASS in the environment.');
 const email=new EmailService();
 if(!await email.testConnection())throw new Error('SMTP connection/authentication failed. No test email was sent.');
 const send=process.argv.includes('--send');
 if(!send){console.log(JSON.stringify({smtpConnectionVerified:true,messageSent:false,hint:'Use --send to send one verification message to the configured SMTP sender account.'}));return;}
 const recipient=process.env.EMAIL_USER.trim();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient))throw new Error('The configured SMTP sender must be a valid email address.');
 const marker='SmartInvoice delivery verification '+randomUUID();
 const sent=await email.sendEmail({to:recipient,subject:marker,html:'<p>This is a SmartInvoice email delivery verification.</p><p>No invoice, payment or customer action is associated with this message.</p>'});
 if(!sent)throw new Error('SMTP did not confirm acceptance. Check the delivery outcome before retrying.');
 console.log(JSON.stringify({smtpConnectionVerified:true,messageAccepted:true,recipient:'configured SMTP sender account',subject:marker,inboxReceipt:'requires mailbox verification'}));
}
main().catch(error=>{console.error(error instanceof Error?error.message:'Email verification failed');process.exitCode=1;});
