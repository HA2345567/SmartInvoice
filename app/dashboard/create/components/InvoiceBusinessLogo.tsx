'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Pencil, Upload, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { BRANDING_CHANGED_EVENT, brandingKey, readBusinessLogo } from '@/lib/browser-branding';
import { invoiceLogo } from '@/lib/invoice-logo';

export function InvoiceBusinessLogo({ value: storedValue, onChange, userId, accountLogo, initial = 'B', showInitial = true }: { value: string; onChange: (logo: string) => void; userId?: string; accountLogo?: string; initial?: string; showInitial?: boolean }) {
  const value = invoiceLogo(storedValue);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [settingsLogo, setSettingsLogo] = useState('');
  const mode = useRef<'settings' | 'custom' | 'none'>('settings');
  const lastDefault = useRef('');
  const valueRef = useRef(storedValue);
  const changeRef = useRef(onChange);
  const request = useRef(0);
  valueRef.current = storedValue;
  changeRef.current = onChange;

  useEffect(() => {
    const sync = () => {
      const logo = invoiceLogo(accountLogo) || invoiceLogo(readBusinessLogo(userId));
      setSettingsLogo(logo);
      // An existing invoice or a directly uploaded logo retains its own branding.
      if (mode.current === 'settings' && (!valueRef.current || valueRef.current === lastDefault.current || valueRef.current === accountLogo || valueRef.current === readBusinessLogo(userId))) {
        lastDefault.current = logo;
        valueRef.current = logo;
        changeRef.current(logo);
      }
    };
    const storage = (event: StorageEvent) => { if (!event.key || event.key === brandingKey(userId)) sync(); };
    sync();
    window.addEventListener('storage', storage);
    window.addEventListener('focus', sync);
    window.addEventListener(BRANDING_CHANGED_EVENT, sync);
    return () => {
      window.removeEventListener('storage', storage);
      window.removeEventListener('focus', sync);
      window.removeEventListener(BRANDING_CHANGED_EVENT, sync);
    };
  }, [userId, accountLogo]);
  useEffect(() => () => { request.current++; }, []);

  async function upload(file?: File) {
    if (!file) return;
    const current = ++request.current;
    setError('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { setError('Choose a PNG, JPG or WebP image.'); return; }
    if (file.size > 2 * 1024 * 1024) { setError('Choose an image smaller than 2 MB.'); return; }
    setBusy(true);
    try {
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Image could not be read.'));
        reader.readAsDataURL(file);
      });
      const img = new Image(); img.src = data; await img.decode();
      if (request.current !== current) return;
      mode.current = 'custom';
      onChange(data);
    } catch { if (request.current === current) setError('This image could not be opened. Try a different file.'); }
    finally { if (request.current === current) setBusy(false); }
  }

  return <>
    <button type="button" onClick={() => { setError(''); setOpen(true); }} aria-label={value ? 'Change business logo' : 'Add business logo'} title={value ? 'Change business logo' : 'Add business logo'} className={`invoice-business-logo group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl p-1.5 transition focus-visible:ring-2 focus-visible:ring-zinc-500 focus-visible:ring-offset-2 ${value ? 'bg-transparent' : 'bg-[#0f172a] text-white'}`}>
      {value ? <img src={value} alt="Business logo" className="h-full w-full object-contain"/> : showInitial ? <span className="invoice-business-initial text-base font-semibold">{initial.toUpperCase()}</span> : <span className="flex flex-col items-center justify-center gap-1 text-zinc-500"><ImagePlus className="h-5 w-5" strokeWidth={1.5}/><span className="whitespace-nowrap text-[9px] font-medium leading-3">Add logo</span></span>}
      <span data-pdf-hide className="absolute -bottom-1 -right-1 rounded-full border border-zinc-200 bg-white p-1 text-zinc-500 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100"><Pencil className="h-3 w-3"/></span>
    </button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="rounded-2xl border-zinc-200 bg-white text-zinc-900 sm:max-w-md"><DialogHeader><DialogTitle>Business logo</DialogTitle><DialogDescription className="text-xs text-zinc-500">Upload a logo for this invoice or use your saved branding.</DialogDescription></DialogHeader><div className="my-3 flex h-40 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 p-5">{value ? <img src={value} alt="Logo preview" className="h-full max-w-full object-contain"/> : <ImagePlus className="h-10 w-10 text-zinc-300"/>}</div><label className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white p-3 text-sm text-zinc-700 focus-within:ring-2 focus-within:ring-zinc-500 ${busy ? 'pointer-events-none opacity-50' : ''}`}><Upload className="h-4 w-4"/>{busy ? 'Opening image…' : 'Choose image'}<input aria-label="Upload business logo" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} className="sr-only" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }}/></label><p className="text-[11px] text-zinc-500">PNG, JPG or WebP · up to 2 MB. This upload changes this invoice only.</p>{error && <p role="alert" className="text-xs text-red-600">{error}</p>}<div className="flex flex-wrap gap-2"><button type="button" disabled={!settingsLogo || busy} onClick={() => { mode.current = 'settings'; lastDefault.current = settingsLogo; onChange(settingsLogo); }} className="rounded-full border border-zinc-200 px-3 py-2 text-xs text-zinc-700 disabled:opacity-40">Use Settings logo</button><button type="button" disabled={!value || busy} onClick={() => { mode.current = 'none'; onChange(''); }} className="flex items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-2 text-xs text-zinc-700 disabled:opacity-40"><Trash2 className="h-3 w-3"/>Remove</button><button type="button" onClick={() => setOpen(false)} className="ml-auto rounded-full bg-zinc-900 px-4 py-2 text-xs text-white">Done</button></div><a href="/dashboard/settings#branding" target="_blank" rel="noreferrer" className="text-xs text-zinc-500 underline underline-offset-4">Manage default logo in Settings → Branding</a></DialogContent></Dialog>
  </>;
}
