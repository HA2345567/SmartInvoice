'use client';
import type {ReactNode} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';

export function WorkspaceFormDialog({title,description,onClose,children}:{title:string;description:string;onClose:()=>void;children:ReactNode}) {
 return <Dialog open onOpenChange={open=>{if(!open)onClose();}}><DialogContent className="w-[calc(100%-2rem)] max-w-lg gap-0 border-0 bg-transparent p-0 shadow-none"><DialogTitle className="sr-only">{title}</DialogTitle><DialogDescription className="sr-only">{description}</DialogDescription>{children}</DialogContent></Dialog>;
}
