import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  TrendingUp,
  DollarSign,
  PieChart as PieIcon,
  BarChart3,
  Calendar,
  Percent,
} from 'lucide-react';

export const AdminProfitChart: React.FC = () => {
  const { profitStats } = useApp();
  const [chartMode, setChartMode] = useState<'trend' | 'category'>('trend');

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const maxDailyRevenue = Math.max(
    ...profitStats.dailyTrend.map((d) => d.revenue),
    100000
  );

  const maxCategoryRevenue = Math.max(
    ...profitStats.categoryRevenue.map((c) => c.amount),
    50000
  );

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-5">
      
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Diagram Analisis Keuntungan & Omzet
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Kalkulasi otomatis: Laba Bersih = Omzet Penjualan − Harga Pokok Modal
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 self-start sm:self-auto">
          <button
            onClick={() => setChartMode('trend')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
              chartMode === 'trend'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Tren 7 Hari</span>
          </button>
          <button
            onClick={() => setChartMode('category')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
              chartMode === 'category'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PieIcon className="w-3.5 h-3.5" />
            <span>Per Kategori</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Badges */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-2xl">
          <span className="text-[10px] uppercase font-bold text-blue-600 tracking-wider block">
            Total Omzet (Kotor)
          </span>
          <span className="text-base sm:text-lg font-extrabold text-blue-950 tabular-nums">
            {formatRp(profitStats.totalRevenue)}
          </span>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
            Total Harga Pokok (Modal)
          </span>
          <span className="text-base sm:text-lg font-extrabold text-slate-800 tabular-nums">
            {formatRp(profitStats.totalCost)}
          </span>
        </div>

        <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-2xl">
          <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider block">
            Total Laba Bersih
          </span>
          <span className="text-base sm:text-lg font-extrabold text-emerald-900 tabular-nums">
            {formatRp(profitStats.totalProfit)}
          </span>
        </div>

        <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl">
          <span className="text-[10px] uppercase font-bold text-amber-700 tracking-wider block">
            Margin Keuntungan
          </span>
          <span className="text-base sm:text-lg font-extrabold text-amber-900 tabular-nums">
            {profitStats.profitMarginPercent.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Visual Chart View */}
      {chartMode === 'trend' ? (
        <div className="space-y-4 pt-2">
          {/* Legend */}
          <div className="flex items-center justify-end gap-4 text-xs font-semibold text-slate-600">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-blue-600"></span>
              <span>Omzet Penjualan</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-emerald-500"></span>
              <span>Laba Bersih</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-slate-300"></span>
              <span>Modal</span>
            </div>
          </div>

          {/* Bar Chart Grid */}
          <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 pt-4 border-b border-slate-200 px-2">
            {profitStats.dailyTrend.map((item, idx) => {
              const revHeight = Math.max(12, Math.round((item.revenue / maxDailyRevenue) * 100));
              const profitHeight = Math.max(8, Math.round((item.profit / maxDailyRevenue) * 100));
              const isToday = idx === profitStats.dailyTrend.length - 1;

              return (
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center h-full justify-end group relative"
                >
                  {/* Tooltip on hover */}
                  <div className="absolute -top-12 z-20 hidden group-hover:flex flex-col items-center bg-slate-900 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap pointer-events-none">
                    <span className="font-bold">{item.day}</span>
                    <span>Omzet: {formatRp(item.revenue)}</span>
                    <span className="text-emerald-400">Laba: {formatRp(item.profit)}</span>
                  </div>

                  {/* Dual Bars */}
                  <div className="w-full flex items-end justify-center gap-1 h-44">
                    {/* Revenue Bar */}
                    <div
                      style={{ height: `${revHeight}%` }}
                      className={`w-3 sm:w-5 rounded-t transition-all ${
                        isToday
                          ? 'bg-blue-700 shadow-md shadow-blue-700/30'
                          : 'bg-blue-500/80 group-hover:bg-blue-600'
                      }`}
                    ></div>

                    {/* Profit Bar */}
                    <div
                      style={{ height: `${profitHeight}%` }}
                      className={`w-3 sm:w-5 rounded-t transition-all ${
                        isToday
                          ? 'bg-emerald-600 shadow-md shadow-emerald-600/30'
                          : 'bg-emerald-400 group-hover:bg-emerald-500'
                      }`}
                    ></div>
                  </div>

                  {/* Day Label */}
                  <span
                    className={`text-[11px] mt-2 font-bold tracking-tight ${
                      isToday ? 'text-blue-700' : 'text-slate-500'
                    }`}
                  >
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
            <span>Menampilkan fluktuasi omzet dan laba harian operasional</span>
            <span className="font-semibold text-blue-700">Data Real-Time</span>
          </div>
        </div>
      ) : (
        /* Category Breakdown View */
        <div className="space-y-3 pt-2">
          {profitStats.categoryRevenue.map((cat) => {
            const percent =
              maxCategoryRevenue > 0
                ? Math.round((cat.amount / maxCategoryRevenue) * 100)
                : 0;

            return (
              <div key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">{cat.label}</span>
                    <span className="text-slate-400">({cat.itemCount} terjual)</span>
                  </div>
                  <span className="font-bold text-blue-900 tabular-nums">
                    {formatRp(cat.amount)}
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    style={{ width: `${percent}%` }}
                    className="bg-blue-700 h-full rounded-full transition-all duration-500"
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
