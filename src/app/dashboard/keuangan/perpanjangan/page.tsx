"use client";

import React, { useEffect, useState, startTransition } from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/pricing";

interface RenewalItem {
  id: string;
  memberId: string;
  paymentId: string | null;
  previousValidFrom: string | null;
  previousValidUntil: string | null;
  newValidFrom: string;
  newValidUntil: string;
  membershipType: string;
  renewalType: string;
  createdAt: string;
  member: {
    name: string;
    memberId: string;
    userType: string;
  };
  payment: {
    amount: number;
    notes: string | null;
  } | null;
}

export default function KelolaPerpanjanganPage() {
  const [renewals, setRenewals] = useState<RenewalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Edit modal states
  const [editingRenewal, setEditingRenewal] = useState<RenewalItem | null>(null);
  const [editType, setEditType] = useState("DAILY");
  const [editFrom, setEditFrom] = useState("");
  const [editUntil, setEditUntil] = useState("");
  const [editAmount, setEditAmount] = useState(0);
  const [editNotes, setEditNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchRenewals = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        page: page.toString(),
        limit: "15",
      });

      const res = await fetch(`/api/renewals?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setRenewals(data.renewals || []);
        setTotalPages(data.totalPages || 1);
        setTotalItems(data.total || 0);
      }
    } catch (err) {
      console.error("Gagal memuat data perpanjangan:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRenewals();
  }, [page]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchRenewals();
  };

  const handleReset = () => {
    setSearch("");
    setPage(1);
    startTransition(() => {
      fetchRenewals();
    });
  };

  const openEditModal = (item: RenewalItem) => {
    setEditingRenewal(item);
    setEditType(item.membershipType);
    setEditFrom(item.newValidFrom.substring(0, 10));
    setEditUntil(item.newValidUntil.substring(0, 10));
    setEditAmount(item.payment?.amount || 0);
    setEditNotes(item.payment?.notes || "");
    setErrorMsg("");
    setSuccessMsg("");
  };

  const closeEditModal = () => {
    setEditingRenewal(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRenewal) return;

    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch(`/api/renewals/${editingRenewal.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          membershipType: editType,
          newValidFrom: new Date(editFrom).toISOString(),
          newValidUntil: new Date(editUntil).toISOString(),
          amount: editAmount,
          notes: editNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui perpanjangan.");

      setSuccessMsg("Data perpanjangan berhasil diperbarui!");
      fetchRenewals();
      setTimeout(() => {
        closeEditModal();
      }, 1000);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Terjadi kesalahan internal.";
      setErrorMsg(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus data perpanjangan ini? Masa aktif kartu anggota terkait akan disesuaikan otomatis.")) return;

    try {
      const res = await fetch(`/api/renewals/${id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus data.");

      alert("Data perpanjangan berhasil dihapus!");
      fetchRenewals();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Gagal menghapus data.";
      alert(errorMessage);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const getRenewalBadge = (type: string) => {
    if (type === "INITIAL") {
      return <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[9px] font-extrabold uppercase">DAFTAR BARU</span>;
    }
    return <span className="px-2.5 py-1 bg-blue-500/10 text-blue-400 rounded-full text-[9px] font-extrabold uppercase">PERPANJANG</span>;
  };

  const getUserTypeLabel = (type: string) => {
    if (type === "STUDENT") return "MAHASISWA";
    if (type === "STAFF") return "STAFF";
    return "UMUM";
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-black tracking-tight text-white font-sans">Kelola Perpanjangan Keanggotaan</h2>
        <p className="text-xs text-gray-400 mt-1">Kelola, edit, dan hapus riwayat perpanjangan keanggotaan/kartu gym.</p>
      </div>

      {/* Filter and Search Form */}
      <form onSubmit={handleSearch} className="bg-[#161616] border border-[#222] rounded-3xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-end">
          <div className="space-y-1.5 flex-1">
            <label className="block text-gray-400 uppercase tracking-wider text-[10px] font-bold">Cari Anggota</label>
            <input
              type="text"
              placeholder="Cari nama anggota atau ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-4 py-3 bg-[#1f1f1f] border border-[#2b2b2b] rounded-xl text-xs text-white placeholder-zinc-650 focus:outline-none focus:border-[#f5b731]"
            />
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="px-5 py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-extrabold text-xs rounded-xl transition cursor-pointer"
            >
              Reset
            </button>
            <button
              type="submit"
              className="px-6 py-3 bg-[#f5b731] hover:bg-[#c9941f] text-black font-extrabold text-xs rounded-xl transition cursor-pointer"
            >
              Cari
            </button>
          </div>
        </div>
      </form>

      {/* Renewals Table */}
      <div className="bg-[#161616] border border-[#222] rounded-3xl p-6">
        {loading ? (
          <div className="flex justify-center py-20">
            <svg className="animate-spin h-8 w-8 text-[#f5b731]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        ) : renewals.length > 0 ? (
          <div className="space-y-6">
            <div className="overflow-x-auto rounded-2xl border border-[#2b2b2b] bg-[#1f1f1f]">
              <table className="w-full text-left border-collapse text-xs font-semibold">
                <thead>
                  <tr className="border-b border-[#2b2b2b] bg-[#1a1a1a] text-gray-400 uppercase tracking-wider">
                    <th className="p-4">Anggota</th>
                    <th className="p-4">Kategori</th>
                    <th className="p-4">Jenis Transaksi</th>
                    <th className="p-4">Durasi Mulai</th>
                    <th className="p-4">Durasi Selesai</th>
                    <th className="p-4">Pembayaran</th>
                    <th className="p-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2b2b2b] text-white font-medium">
                  {renewals.map((item) => (
                    <tr key={item.id} className="hover:bg-[#252525]/30 transition duration-150">
                      <td className="p-4">
                        <Link href={`/dashboard/anggota/${item.memberId}`} className="hover:underline font-extrabold block">
                          {item.member.name}
                        </Link>
                        <span className="text-[10px] text-gray-500 font-mono block">ID: {item.member.memberId}</span>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 bg-zinc-800 text-zinc-400 rounded-lg text-[9px] font-bold">
                          {getUserTypeLabel(item.member.userType)}
                        </span>
                      </td>
                      <td className="p-4">{getRenewalBadge(item.renewalType)}</td>
                      <td className="p-4 text-zinc-400">{formatDate(item.newValidFrom)}</td>
                      <td className="p-4 text-zinc-400 font-bold">{formatDate(item.newValidUntil)}</td>
                      <td className="p-4">
                        <span className="text-[#f5b731] font-black block">
                          {item.payment ? formatRupiah(item.payment.amount) : "Rp 0"}
                        </span>
                        <span className="text-[9px] text-gray-500 font-bold block max-w-[120px] truncate" title={item.payment?.notes || ""}>
                          {item.payment?.notes || "-"}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2 justify-center font-bold text-[10px]">
                          <button
                            onClick={() => openEditModal(item)}
                            className="px-3 py-1.5 bg-[#f5b731]/10 text-[#f5b731] border border-[#f5b731]/20 rounded-lg hover:bg-[#f5b731]/20 transition cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="px-3 py-1.5 bg-red-950/20 text-red-500 border border-red-900/30 rounded-lg hover:bg-red-950/40 transition cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-bold pt-2">
              <span className="text-gray-400">
                Menampilkan {(page - 1) * 15 + 1} - {Math.min(page * 15, totalItems)} dari {totalItems} Data Perpanjangan
              </span>

              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="px-4 py-2.5 bg-zinc-800 text-white rounded-xl hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  Sebelumnya
                </button>
                <div className="px-4 py-2.5 bg-[#1f1f1f] border border-[#2b2b2b] rounded-xl text-white">
                  Halaman {page} dari {totalPages}
                </div>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  className="px-4 py-2.5 bg-zinc-800 text-white rounded-xl hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-zinc-650 text-xs font-semibold py-20 text-center bg-[#1c1c1c]/30 rounded-2xl border border-dashed border-[#222]">
            Tidak ada data perpanjangan ditemukan.
          </p>
        )}
      </div>

      {/* Edit Modal Dialog */}
      {editingRenewal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#161616] border border-[#222] rounded-3xl p-6 space-y-6 shadow-2xl relative">
            <button
              onClick={closeEditModal}
              className="absolute top-4 right-4 text-gray-450 hover:text-white transition text-lg"
            >
              ✕
            </button>

            <div>
              <h3 className="text-lg font-black text-white">Edit Durasi Keanggotaan</h3>
              <p className="text-[10px] text-gray-400 mt-1">Ubah tanggal masa aktif dan rincian transaksi perpanjangan.</p>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-950/20 border border-red-900/30 text-red-500 rounded-xl text-xs font-bold">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="p-3 bg-emerald-950/20 border border-emerald-900/30 text-emerald-500 rounded-xl text-xs font-bold">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs font-bold">
              <div>
                <label className="block text-gray-450 uppercase tracking-wider mb-2">Tipe Keanggotaan</label>
                <select
                  value={editType}
                  onChange={(e) => setEditType(e.target.value)}
                  className="w-full px-4 py-3 bg-[#1f1f1f] border border-[#2b2b2b] rounded-xl text-white focus:outline-none focus:border-[#f5b731] cursor-pointer"
                >
                  <option value="DAILY">DAILY (Harian)</option>
                  <option value="MONTHLY">MONTHLY (Bulanan)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-450 uppercase tracking-wider mb-2">Mulai Tanggal</label>
                  <input
                    type="date"
                    required
                    value={editFrom}
                    onChange={(e) => setEditFrom(e.target.value)}
                    className="w-full px-4 py-3 bg-[#1f1f1f] border border-[#2b2b2b] rounded-xl text-white focus:outline-none focus:border-[#f5b731] cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-gray-450 uppercase tracking-wider mb-2">Selesai Tanggal</label>
                  <input
                    type="date"
                    required
                    value={editUntil}
                    onChange={(e) => setEditUntil(e.target.value)}
                    className="w-full px-4 py-3 bg-[#1f1f1f] border border-[#2b2b2b] rounded-xl text-white focus:outline-none focus:border-[#f5b731] cursor-pointer"
                  />
                </div>
              </div>

              {editingRenewal.paymentId && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-450 uppercase tracking-wider mb-2">Nominal Pembayaran (Rp)</label>
                    <input
                      type="number"
                      required
                      value={editAmount}
                      onChange={(e) => setEditAmount(parseFloat(e.target.value) || 0)}
                      className="w-full px-4 py-3 bg-[#1f1f1f] border border-[#2b2b2b] rounded-xl text-white focus:outline-none focus:border-[#f5b731]"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-450 uppercase tracking-wider mb-2">Catatan</label>
                    <input
                      type="text"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="e.g. Koreksi data"
                      className="w-full px-4 py-3 bg-[#1f1f1f] border border-[#2b2b2b] rounded-xl text-white focus:outline-none focus:border-[#f5b731]"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="w-1/2 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-1/2 py-3 bg-[#f5b731] hover:bg-[#c9941f] text-black font-extrabold rounded-xl cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
