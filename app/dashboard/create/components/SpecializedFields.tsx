'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Globe, Clock } from 'lucide-react';
import { MacIcon } from '@/components/ui/mac-icon';

interface SpecializedFieldsProps {
    invoiceType: string;
    invoiceData: any;
    setInvoiceData: (data: any) => void;
}

export const SpecializedFields = React.memo(({ invoiceType, invoiceData, setInvoiceData }: SpecializedFieldsProps) => {
    if (invoiceType === 'sales') return null;

    const updateField = (field: string, value: any) => {
        setInvoiceData((prev: any) => ({ ...prev, [field]: value }));
    };

    return (
        <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
            <CardHeader className="pb-3">
                <div className="flex items-center gap-2.5">
                    <MacIcon icon={Sparkles} tint="blue" size="sm" />
                    <div>
                        <CardTitle className="text-white text-sm font-semibold capitalize">
                            {invoiceType.replace('-', ' ')} Details
                        </CardTitle>
                        <CardDescription className="text-zinc-400 text-xs mt-0.5">
                            Extra compliance &amp; billing fields for this format
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
                {/* Proforma */}
                {invoiceType === 'proforma' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2 text-sm">
                            <Label className="text-white">Validity Period</Label>
                            <Input
                                value={invoiceData.validityPeriod}
                                onChange={(e) => updateField('validityPeriod', e.target.value)}
                                placeholder="e.g. 30 Days"
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                        <div className="space-y-2 text-sm">
                            <Label className="text-white">Estimated Delivery</Label>
                            <Input
                                value={invoiceData.estimatedDelivery}
                                onChange={(e) => updateField('estimatedDelivery', e.target.value)}
                                placeholder="e.g. 2 weeks after order"
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                        <div className="flex items-center space-x-2 pt-2">
                            <Switch
                                checked={invoiceData.notForPaymentNote}
                                onCheckedChange={(checked) => updateField('notForPaymentNote', checked)}
                            />
                            <Label className="text-white text-xs cursor-pointer">Show &ldquo;Not for Payment&rdquo; note</Label>
                        </div>
                    </div>
                )}

                {/* Interim/Final */}
                {(invoiceType === 'interim' || invoiceType === 'final') && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2 text-sm">
                            <Label className="text-white">Project Name</Label>
                            <Input
                                value={invoiceData.projectName}
                                onChange={(e) => updateField('projectName', e.target.value)}
                                placeholder="Project Omega"
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                        <div className="space-y-2 text-sm">
                            <Label className="text-white">Milestone Description</Label>
                            <Input
                                value={invoiceData.milestoneDescription}
                                onChange={(e) => updateField('milestoneDescription', e.target.value)}
                                placeholder="Initial Design Handoff"
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                        <div className="space-y-2 text-sm">
                            <Label className="text-white">Completion (%)</Label>
                            <Input
                                type="number"
                                value={invoiceData.percentComplete}
                                onChange={(e) => updateField('percentComplete', parseFloat(e.target.value) || 0)}
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                    </div>
                )}

                {/* Recurring */}
                {invoiceType === 'recurring' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2 text-sm">
                            <Label className="text-white">Billing Cycle</Label>
                            <Select
                                value={invoiceData.billingCycle}
                                onValueChange={(val) => updateField('billingCycle', val)}
                            >
                                <SelectTrigger className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs">
                                    <SelectValue placeholder="Select cycle" />
                                </SelectTrigger>
                                <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                                    <SelectItem value="monthly">Monthly</SelectItem>
                                    <SelectItem value="quarterly">Quarterly</SelectItem>
                                    <SelectItem value="annually">Annually</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2 text-sm">
                            <Label className="text-white">Next Billing Date</Label>
                            <Input
                                type="date"
                                value={invoiceData.nextBillingDate}
                                onChange={(e) => updateField('nextBillingDate', e.target.value)}
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                        <label className="flex items-center justify-between gap-4 rounded-lg border border-zinc-800 p-3 md:col-span-2">
                            <span className="text-xs text-zinc-300">Automatically create future invoices<span className="mt-1 block text-zinc-500">Enable after choosing a billing cycle and next date. New invoices stay drafts when email delivery is unavailable.</span></span>
                            <Switch checked={invoiceData.autoRenewal === true} onCheckedChange={(enabled) => updateField('autoRenewal', enabled)} />
                        </label>
                    </div>
                )}

                {/* Credit Note */}
                {invoiceType === 'credit-note' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2 text-sm">
                            <Label className="text-white">Original Invoice #</Label>
                            <Input
                                value={invoiceData.originalInvoiceNumber}
                                onChange={(e) => updateField('originalInvoiceNumber', e.target.value)}
                                placeholder="INV-2024-001"
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                        <div className="space-y-2 text-sm">
                            <Label className="text-white">Reason for Credit</Label>
                            <Input
                                value={invoiceData.creditReason}
                                onChange={(e) => updateField('creditReason', e.target.value)}
                                placeholder="Return of damaged goods"
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                    </div>
                )}

                {/* Commercial - Phase 2 */}
                {invoiceType === 'commercial' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className="space-y-2">
                            <Label className="text-white"><Globe className="w-3 h-3 inline mr-1" /> HS Code</Label>
                            <Input
                                value={invoiceData.hsCode}
                                onChange={(e) => updateField('hsCode', e.target.value)}
                                placeholder="8471.30.0000"
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-white">Country of Origin</Label>
                            <Input
                                value={invoiceData.countryOfOrigin}
                                onChange={(e) => updateField('countryOfOrigin', e.target.value)}
                                placeholder="United States"
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-white">Shipping Terms (Incoterms)</Label>
                            <Select
                                value={invoiceData.shippingTerms}
                                onValueChange={(val) => updateField('shippingTerms', val)}
                            >
                                <SelectTrigger className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs">
                                    <SelectValue placeholder="FOB, CIF, EXW..." />
                                </SelectTrigger>
                                <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                                    <SelectItem value="FOB">FOB - Free On Board</SelectItem>
                                    <SelectItem value="CIF">CIF - Cost, Insurance, and Freight</SelectItem>
                                    <SelectItem value="EXW">EXW - Ex Works</SelectItem>
                                    <SelectItem value="DDP">DDP - Delivered Duty Paid</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                )}

                {/* Timesheet */}
                {invoiceType === 'timesheet' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className="space-y-2">
                            <Label className="text-white"><Clock className="w-3 h-3 inline mr-1" /> Consultant</Label>
                            <Input
                                value={invoiceData.consultantName}
                                onChange={(e) => updateField('consultantName', e.target.value)}
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-white">Rate Override</Label>
                            <Input
                                type="number"
                                value={invoiceData.hourlyRate}
                                onChange={(e) => updateField('hourlyRate', parseFloat(e.target.value) || 0)}
                                className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
                            />
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
});

SpecializedFields.displayName = 'SpecializedFields';
