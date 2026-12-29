import { redirect } from 'next/navigation';

// Keep old bookmarks connected to the authenticated dashboard.
export default function ComingSoonPage() {
  redirect('/dashboard');
}
