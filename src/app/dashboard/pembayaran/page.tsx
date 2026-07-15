"use client";

import React, { useEffect, useState, startTransition } from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/pricing";

interface PaymentItem {
  id: string;
  amount: number;
  paymentMethod: string;
  notes: string | null;
  paidAt: string;
  memberId: string;
  member: {
    name: string;
    memberId: string;
    userType: string;
  };
  renewal: {
    membershipType: string;
    renewalType: string;
  } | null;
}

export default function PembayaranPage() {
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        dateFrom,
        dateTo,
        page: page.toString(),
        limit: "15",
      });

      const res = await fetch(`/api/payments?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setPayments(data.payments || []);
        setTotalPages(data.totalPages || 1);
        setTotalItems(data.total || 0);
      }
    } catch (err) {
      console.error("Gagal memuat data pembayaran:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [page]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchPayments();
  };

  const handleReset = () => {
    setSearch("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
    startTransition(() => {
      fetchPayments();
    });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB";
  };

  const getRenewalBadge = (renewal: PaymentItem["renewal"]) => {
    if (!renewal) return <span className="px-2.5 py-1 bg-zinc-800 text-zinc-400 rounded-full text-[9px] font-extrabold uppercase">MIGRASI</span>;
    if (renewal.renewalType === "INITIAL") {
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
        <h2 className="text-2xl font-black tracking-tight text-white font-sans">Riwayat Pembayaran Tunai</h2>
        <p className="text-xs text-gray-400 mt-1">Daftar lengkap transaksi pembayaran manual cash dari anggota.</p>
      </div>

      {/* Filter and Search Form */}
      <form onSubmit={handleSearch} className="bg-[#161616] border border-[#222] rounded-3xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="space-y-1.5 col-span-1 md:col-span-2">
            <label className="block text-gray-400 uppercase tracking-wider text-[10px] font-bold">Cari Anggota</label>
            <input
              type="text"
              placeholder="Cari nama, ID anggota, atau WhatsApp..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-4 py-3 bg-[#1f1f1f] border border-[#2b2b2b] rounded-xl text-xs text-white placeholder-zinc-650 focus:outline-none focus:border-[#f5b731]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-gray-400 uppercase tracking-wider text-[10px] font-bold">Mulai Tanggal</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-4 py-3 bg-[#1f1f1f] border border-[#2b2b2b] rounded-xl text-xs text-white focus:outline-none focus:border-[#f5b731] cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-gray-400 uppercase tracking-wider text-[10px] font-bold">Sampai Tanggal</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-4 py-3 bg-[#1f1f1f] border border-[#2b2b2b] rounded-xl text-xs text-white focus:outline-none focus:border-[#f5b731] cursor-pointer"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-5 py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-extrabold text-xs rounded-xl transition cursor-pointer"
          >
            Reset Filter
          </button>
          <button
            type="submit"
            className="px-6 py-3 bg-[#f5b731] hover:bg-[#c9941f] text-black font-extrabold text-xs rounded-xl transition cursor-pointer"
          >
            Terapkan Filter
          </button>
        </div>
      </form>

      {/* Payments Table */}
      <div className="bg-[#161616] border border-[#222] rounded-3xl p-6">
        {loading ? (
          <div className="flex justify-center py-20">
            <svg className="animate-spin h-8 w-8 text-[#f5b731]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        ) : payments.length > 0 ? (
          <div className="space-y-6">
            <div className="overflow-x-auto rounded-2xl border border-[#2b2b2b] bg-[#1f1f1f]">
              <table className="w-full text-left border-collapse text-xs font-semibold">
                <thead>
                  <tr className="border-b border-[#2b2b2b] bg-[#1a1a1a] text-gray-400 uppercase tracking-wider">
                    <th className="p-4">Tanggal Pembayaran</th>
                    <th className="p-4">Anggota</th>
                    <th className="p-4">Kategori</th>
                    <th className="p-4">Tipe Transaksi</th>
                    <th className="p-4">Nominal</th>
                    <th className="p-4">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2b2b2b] text-white font-medium">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-[#252525]/30 transition duration-150">
                      <td className="p-4 text-zinc-400 font-mono text-[11px]">{formatDate(p.paidAt)}</td>
                      <td className="p-4">
                        <Link href={`/dashboard/anggota/${p.memberId}`} className="hover:underline font-extrabold block">
                          {p.member.name}
                        </Link>
                        <span className="text-[10px] text-gray-500 font-mono block">ID: {p.member.memberId}</span>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 bg-zinc-800 text-zinc-400 rounded-lg text-[9px] font-bold">
                          {getUserTypeLabel(p.member.userType)}
                        </span>
                      </td>
                      <td className="p-4">{getRenewalBadge(p.renewal)}</td>
                      <td className="p-4 text-[#f5b731] font-black text-sm">{formatRupiah(p.amount)}</td>
                      <td className="p-4 text-zinc-400 text-[11px] max-w-[200px] truncate" title={p.notes || ""}>
                        {p.notes || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-bold pt-2">
              <span className="text-gray-400">
                Menampilkan {(page - 1) * 15 + 1} - {Math.min(page * 15, totalItems)} dari {totalItems} Transaksi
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
            Tidak ada data pembayaran yang ditemukan.
          </p>
        )}
      </div>
    </div>
  );
}
