'use client';
import { useState } from 'react';
import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight, Menu } from 'lucide-react';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Brand } from './Brand';
import { GlobalSearch } from '@/components/search/GlobalSearch';
const nav=[['Discover','/'],['Opportunities','/opportunities'],['Careers','/careers'],['Industries','/industries'],['Companies','/companies'],['Insights','/insights'],['My Track','/my-track'],['About','/about']];
export function Header(){const [open,setOpen]=useState(false);return <header className="site-header"><Brand/><nav aria-label="Primary navigation">{nav.map(([label,href])=><Link key={href} href={href}>{label}</Link>)}</nav><div className="header-actions"><GlobalSearch/><Link className="btn" href="/personalise">Find my path<ArrowRight/></Link><Sheet open={open} onOpenChange={setOpen}><SheetTrigger className="menu-button" aria-label="Open navigation"><Menu/></SheetTrigger><SheetContent className="mobile-nav" side="right"><SheetTitle>Explore STEMTRACK</SheetTitle><SheetDescription>Careers, employers and opportunities in one connected map.</SheetDescription><nav>{nav.map(([label,href])=><SheetClose key={href} nativeButton={false} render={<Link href={href}/>}>{label}</SheetClose>)}</nav><SheetClose nativeButton={false} render={<Link className="btn" href="/personalise"/>}>Find my path<ArrowRight/></SheetClose></SheetContent></Sheet></div></header>}
