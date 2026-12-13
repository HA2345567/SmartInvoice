'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, CalendarDays, Clock3 } from 'lucide-react';
export function ReportNavigation(){const path=usePathname();return <nav aria-label="Report views" className="mx-auto mb-5 flex w-fit items-center gap-1 rounded-full border border-white/[.07] bg-[#151515] p-1.5">{[{href:'/dashboard/reports',name:'Overview',icon:LayoutGrid},{href:'/dashboard/reports/calendar',name:'Calendar',icon:CalendarDays},{href:'/dashboard/reports/time',name:'Time tracking',icon:Clock3}].map(({href,name,icon:Icon})=><Link key={href} href={href} title={name} aria-label={name} aria-current={path===href?'page':undefined} className={`flex h-8 w-8 items-center justify-center rounded-full transition ${path===href?'bg-zinc-200 text-zinc-900':'text-zinc-500 hover:text-zinc-200'}`}><Icon className="h-4 w-4"/></Link>)}</nav>;}
