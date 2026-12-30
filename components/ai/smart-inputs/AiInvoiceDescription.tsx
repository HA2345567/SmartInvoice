'use client';

import React, { useState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Sparkles, Wand2, RefreshCw, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import {AI_FEATURES_ENABLED} from '@/lib/product-availability';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface AiInvoiceDescriptionProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    field?: 'line_item' | 'notes' | 'terms';
}

export function AiInvoiceDescription({ value, onChange, placeholder, className, field = 'notes' }: AiInvoiceDescriptionProps) {
    const { session } = useAuth();
    const [isEnhancing, setIsEnhancing] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const enhanceText = async (mode: 'formal' | 'friendly' | 'detailed') => {
        if (!value.trim()) return;

        setIsEnhancing(true);
        setErrorMsg(null);

        try {
            const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('auth-token') : null);
            const headers: Record<string, string> = {
                'Content-Type': 'application/json'
            };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await fetch('/api/ai/enhance', {
                method: 'POST',
                headers,
                body: JSON.stringify({ text: value, mode, field })
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data?.details || data?.error || 'Enhancement failed');
            }
            if (typeof data?.enhancedText === 'string' && data.enhancedText.trim()) {
                onChange(data.enhancedText);
            }
        } catch (error: any) {
            setErrorMsg(error?.message || 'Could not enhance text. Check AI settings.');
        } finally {
            setIsEnhancing(false);
        }
    };

    if(!AI_FEATURES_ENABLED)return <Textarea value={value} onChange={event=>onChange(event.target.value)} placeholder={placeholder} className={className}/>;

    return (
        <div className="relative group">
            <Textarea
                value={value}
                onChange={(e) => {
                    if (errorMsg) setErrorMsg(null);
                    onChange(e.target.value);
                }}
                placeholder={placeholder || "Describe the services provided..."}
                className={cn(
                    "pr-12 min-h-[88px] resize-none bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-500 text-xs transition-all duration-200",
                    isEnhancing ? "opacity-50 blur-[1px]" : "",
                    className
                )}
                disabled={isEnhancing}
            />
            {errorMsg && (
                <p className="mt-1.5 text-[11px] text-red-400">{errorMsg}</p>
            )}

            <div className="absolute top-2 right-2">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 rounded-full hover:bg-zinc-800 hover:text-white transition-all"
                            disabled={!value.trim() || isEnhancing}
                        >
                            {isEnhancing ? (
                                <RefreshCw className="w-4 h-4 animate-spin text-zinc-300" />
                            ) : (
                                <Sparkles className="w-4 h-4 text-zinc-400" />
                            )}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-zinc-950 border-zinc-800 backdrop-blur-xl text-white">
                        <DropdownMenuItem onClick={() => enhanceText('formal')} className="cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900">
                            <Wand2 className="w-4 h-4 mr-2 text-blue-400" /> Make Formal
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => enhanceText('friendly')} className="cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900">
                            <Sparkles className="w-4 h-4 mr-2 text-amber-400" /> Make Friendly
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => enhanceText('detailed')} className="cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900">
                            <Check className="w-4 h-4 mr-2 text-zinc-200" /> Make Detailed
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            {isEnhancing && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-zinc-950/90 backdrop-blur-md px-4 py-2 rounded-full border border-zinc-800 flex items-center gap-2"
                    >
                        <Sparkles className="w-4 h-4 text-zinc-300 animate-pulse" />
                        <span className="text-xs font-medium text-zinc-100">AI Rewriting...</span>
                    </motion.div>
                </div>
            )}
        </div>
    );
}
