import React, { useState } from 'react';
import { Lock, Plus, Trash2, Upload, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { deleteLibraryFee, saveLibraryFee } from '../firebase/firestoreService';
import { LibraryFee } from '../types/models';
import { formatMonthLabel, getLocalDateKey, getMonthKey } from '../utils/date';
import { getLocalFileBlob } from '../utils/offlineFiles';

export function LibraryFeesView() {
  const { profile, myFees } = useStudy();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [monthKey, setMonthKey] = useState(getMonthKey());
  const [monthlyFee, setMonthlyFee] = useState('800');
  const [amountPaid, setAmountPaid] = useState('');
  const [dueDate, setDueDate] = useState(getLocalDateKey());
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  if (!profile) return null;

  const currentYear = String(new Date().getFullYear());
  const annualPaid = myFees
    .filter((f) => f.monthKey.startsWith(currentYear))
    .reduce((sum, f) => sum + f.amountPaid, 0);
  const totalRemaining = myFees.reduce((sum, f) => sum + f.remainingAmount, 0);
  const upcomingDue = myFees.find((f) => f.status !== 'Paid');

  const openEdit = (fee: LibraryFee) => {
    setEditingId(fee.id);
    setMonthKey(fee.monthKey);
    setMonthlyFee(String(fee.monthlyFee));
    setAmountPaid(String(fee.amountPaid));
    setDueDate(fee.dueDate);
    setPaymentDate(fee.paymentDate);
    setPaymentMethod(fee.paymentMethod);
    setNotes(fee.notes);
    setReceiptFile(null);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const feeNum = Number(monthlyFee) || 0;
      const paidNum = Number(amountPaid) || 0;
      const remaining = Math.max(0, feeNum - paidNum);
      const status: 'Paid' | 'Unpaid' | 'Partial' =
        paidNum <= 0 ? 'Unpaid' : paidNum >= feeNum ? 'Paid' : 'Partial';
      const existing = myFees.find((f) => f.id === editingId);

      await saveLibraryFee(
        profile.uid,
        {
          monthKey,
          monthlyFee: feeNum,
          amountPaid: paidNum,
          remainingAmount: remaining,
          dueDate,
          paymentDate,
          status,
          paymentMethod,
          receiptName: existing?.receiptName || '',
          receiptUrl: existing?.receiptUrl || '',
          notes,
        },
        editingId,
        receiptFile
      );
      setShowForm(false);
      setEditingId(undefined);
      setReceiptFile(null);
    } finally {
      setBusy(false);
    }
  };

  const openReceipt = async (fee: LibraryFee) => {
    if (fee.receiptUrl.startsWith('http')) {
      const link = document.createElement('a');
      link.href = fee.receiptUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
      return;
    }
    const blob = await getLocalFileBlob(`receipt_${fee.id}`);
    if (blob) {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fee.receiptName || 'receipt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 text-xs text-[#788195]">
          <Lock className="w-3.5 h-3.5" />
          <span>{profile.shareFinancials ? 'Shared with partner' : 'Private — hidden from partner'}</span>
        </div>
        <button
          onClick={() => {
            setEditingId(undefined);
            setMonthKey(getMonthKey());
            setAmountPaid('');
            setPaymentDate('');
            setNotes('');
            setReceiptFile(null);
            setShowForm(true);
          }}
          className="px-4 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Add Fee Record
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Annual Paid ({currentYear})</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-[#172554] mt-1">₹{annualPaid}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Total Remaining</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-[#172554] mt-1">₹{totalRemaining}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Upcoming Due</div>
          <div className="font-display text-base font-bold text-[#172554] mt-1.5">
            {upcomingDue ? `${formatMonthLabel(upcomingDue.monthKey)} (${upcomingDue.dueDate})` : 'All clear'}
          </div>
        </div>
      </div>

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <form onSubmit={handleSave} className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-6 shadow-xl space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#172554]">
                {editingId ? 'Edit Fee Record' : 'Log Library Fee'}
              </h2>
              <button type="button" onClick={() => setShowForm(false)} className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#788195] hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs text-[#788195] mb-1">Month</label>
                <input type="month" value={monthKey} onChange={(e) => setMonthKey(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm" required />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Monthly Fee (₹)</label>
                <input type="number" value={monthlyFee} onChange={(e) => setMonthlyFee(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" required />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Amount Paid (₹)</label>
                <input type="number" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" required />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Due Date</label>
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Payment Date</label>
                <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-[#788195] mb-1">Payment Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm">
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-[#788195] mb-1">Receipt Image or PDF (optional)</label>
                <label className="flex items-center justify-center gap-2 min-h-[42px] rounded-xl border border-dashed border-slate-300 text-xs text-[#788195] cursor-pointer hover:bg-slate-50 px-3">
                  <Upload className="w-4 h-4" />
                  <span className="truncate">{receiptFile ? receiptFile.name : 'Upload receipt file'}</span>
                  <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setReceiptFile(e.target.files?.[0] || null)} />
                </label>
              </div>
            </div>
            <p className="text-[11px] text-[#788195]">Tracking record only — not a payment gateway.</p>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 min-h-[42px] rounded-xl border border-slate-200 text-xs font-medium text-[#788195]">Cancel</button>
              <button type="submit" disabled={busy} className="px-5 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium disabled:opacity-60">
                {busy ? 'Saving...' : 'Save Fee'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Fee History */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5">
        <h2 className="font-display text-sm font-semibold text-[#172554] mb-3">Monthly Fee History</h2>
        {myFees.length === 0 ? (
          <p className="text-xs text-[#788195] py-4">No library fee records saved yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {myFees.map((f) => (
              <div key={f.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#172033]">
                    {formatMonthLabel(f.monthKey)}
                    <span className={`ml-2 text-xs font-medium ${f.status === 'Paid' ? 'text-emerald-700' : f.status === 'Partial' ? 'text-amber-700' : 'text-rose-700'}`}>
                      {f.status}
                    </span>
                  </div>
                  <div className="text-xs text-[#788195] mt-0.5 tabular-nums">
                    Paid ₹{f.amountPaid} / ₹{f.monthlyFee} · Remaining ₹{f.remainingAmount} · {f.paymentMethod}
                    {f.dueDate ? ` · Due ${f.dueDate}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {f.receiptName && (
                    <button onClick={() => void openReceipt(f)} className="text-xs font-medium text-[#356AE6] px-2 min-h-[36px]">
                      Receipt
                    </button>
                  )}
                  <button onClick={() => openEdit(f)} className="text-xs font-medium text-[#172554] px-2 min-h-[36px]">
                    Edit
                  </button>
                  <button onClick={() => void deleteLibraryFee(profile.uid, f.id)} className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#788195] hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
