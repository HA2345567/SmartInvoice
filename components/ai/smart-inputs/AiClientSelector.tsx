'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Search, Loader2, Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';

export interface Client {
    id: string;
    name: string;
    email: string;
    company?: string;
    address: string;
    gstNumber?: string;
    currency: string;
}

interface AiClientSelectorProps {
    clients: Client[];
    onSelect: (client: Client) => void;
    value: string;
    onChange: (value: string) => void;
    className?: string;
}

export function AiClientSelector({ clients, onSelect, value, onChange, className }: AiClientSelectorProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [suggestions, setSuggestions] = useState<(Client & { matchScore: number })[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Match saved customers locally; this is ordinary search, not an AI feature.
    useEffect(() => {
        if (!value || value.length < 1) {
            setSuggestions([]);
            return;
        }

        setIsSearching(true);
        const timer = setTimeout(() => {
            // Rank exact, prefix and partial customer matches deterministically.
            const results = clients
                .map(client => {
                    let score = 0;
                    const lowerName = client.name.toLowerCase();
                    const lowerValue = value.toLowerCase();

                    if (lowerName === lowerValue) score += 100;
                    else if (lowerName.startsWith(lowerValue)) score += 80;
                    else if (lowerName.includes(lowerValue)) score += 60;

                    if (client.email.toLowerCase().includes(lowerValue)) score += 40;
                    if (client.company?.toLowerCase().includes(lowerValue)) score += 30;

                    return { ...client, matchScore: score };
                })
                .filter(c => c.matchScore > 25)
                .sort((a, b) => b.matchScore - a.matchScore)
                .slice(0, 5);

            setSuggestions(results);
            setIsSearching(false);
        }, 300); // Faster response

        return () => clearTimeout(timer);
    }, [value, clients]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (client: Client) => {
        onSelect(client);
        onChange(client.name); // Update the text input to match selection
        setIsOpen(false);
    };

    return (
        <div className={cn("relative z-20", className)} ref={containerRef}>
            <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none">
                    {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </div>
                <Input
                    value={value}
                    onChange={(e) => {
                        onChange(e.target.value);
                        setIsOpen(true);
                    }}
                    onFocus={() => setIsOpen(true)}
                    placeholder="Type client name..."
                    className={cn(
                        "pl-10 bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-500 h-9 text-xs transition-all duration-200",
                        isOpen && value.length > 0 ? "ring-1 ring-zinc-600 rounded-b-none border-b-0" : ""
                    )}
                />
            </div>

            <AnimatePresence>
                {isOpen && value.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="absolute top-full left-0 w-full bg-zinc-950 backdrop-blur-xl border border-zinc-800 border-t-0 rounded-b-xl shadow-2xl overflow-hidden z-50"
                    >
                        {isSearching ? (
                            <div className="p-3 text-center text-xs text-zinc-400">
                                <span className="animate-pulse">Searching customers…</span>
                            </div>
                        ) : suggestions.length > 0 ? (
                            <div className="py-0">
                                <div className="px-3 py-1.5 text-[10px] font-bold text-zinc-400 uppercase tracking-widest bg-zinc-900/70 flex justify-between items-center">
                                    <span>Matching customers</span>
                                </div>
                                {suggestions.map((client) => (
                                    <div
                                        key={client.id}
                                        onClick={() => handleSelect(client)}
                                        className="px-4 py-3 hover:bg-zinc-900 cursor-pointer transition-all border-l-2 border-transparent hover:border-white group flex justify-between items-center"
                                    >
                                        <div>
                                            <p className="text-sm text-zinc-200 group-hover:text-white font-medium">{client.name}</p>
                                            <div className="flex gap-2 text-xs text-zinc-500">
                                                <span>{client.email}</span>
                                                {client.company && <span>• {client.company}</span>}
                                            </div>
                                        </div>

                                    </div>
                                ))}
                            </div>
                        ) : (
                            !isSearching && (
                                <div className="p-3 text-center cursor-default">
                                    <p className="text-xs text-zinc-500">No registered clients match.</p>
                                    <div className="mt-2 text-xs text-zinc-300 flex items-center justify-center gap-1">
                                        <Plus className="w-3 h-3" /> New client will be created
                                    </div>
                                </div>
                            )
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
