import React from 'react';

export const StatCard = ({ title, value, icon, color, isStatus }: any) => {
  const bgColors: any = {
    blue: 'bg-blue-50 text-blue-600',
    violet: 'bg-violet-50 text-violet-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    rose: 'bg-rose-50 text-rose-600',
  };

  const statusColor = isStatus && value === 'عالی' ? 'text-emerald-600' : (isStatus ? 'text-rose-500' : 'text-slate-800');

  return (
    <div className="bg-white rounded-2xl p-6 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 flex items-center gap-4 hover:transform hover:-translate-y-1 transition-all duration-300">
      <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl ${bgColors[color] || 'bg-slate-100'}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-slate-400 font-medium mb-1">{title}</p>
        <h3 className={`text-2xl font-bold tracking-tight ${statusColor}`}>{value}</h3>
      </div>
    </div>
  );
};

export const ChartContainer = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 h-[350px] flex flex-col">
    <h3 className="text-lg font-bold text-slate-800 mb-6 pb-2 border-b border-slate-50">{title}</h3>
    <div className="flex-1 relative min-h-0">
      {children}
    </div>
  </div>
);

export const DataTable = ({ rows }: { rows: any[] }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-right">
      <thead>
        <tr className="text-xs text-slate-400 uppercase border-b border-slate-100">
          <th className="pb-3 font-semibold">تاریخ</th>
          <th className="pb-3 font-semibold">درخواست‌ها</th>
          <th className="pb-3 font-semibold">میانگین (ms)</th>
          <th className="pb-3 font-semibold">وضعیت</th>
        </tr>
      </thead>
      <tbody className="text-sm">
        {rows.map((row, i) => (
          <tr key={i} className="group hover:bg-slate-50 transition-colors">
            <td className="py-4 border-b border-slate-50 text-slate-600">{row.date}</td>
            <td className="py-4 border-b border-slate-50 font-medium text-slate-800">{row.requests.toLocaleString()}</td>
            <td className="py-4 border-b border-slate-50 text-slate-600">{row.avg}</td>
            <td className="py-4 border-b border-slate-50">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                {row.status}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const Header = ({ onRefresh, timeRange, setTimeRange, loading }: any) => (
  <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
    <div>
      <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
        <span className="text-indigo-600 text-3xl">❖</span>
        داشبورد نظارت سیستم
      </h1>
      <p className="text-slate-400 text-sm mt-1 font-medium">بررسی عملکرد و ترافیک سرور به صورت لحظه‌ای</p>
    </div>

    <div className="flex items-center bg-white p-1 rounded-xl shadow-sm border border-slate-200">
      <select 
        value={timeRange}
        onChange={(e) => setTimeRange(e.target.value)}
        className="bg-transparent text-sm font-medium text-slate-600 px-3 py-2 outline-none cursor-pointer hover:text-indigo-600 transition-colors"
      >
        <option value="today">امروز</option>
        <option value="week">هفته گذشته</option>
        <option value="month">ماه گذشته</option>
      </select>
      <div className="w-px h-4 bg-slate-200 mx-1"></div>
      <button 
        onClick={onRefresh}
        disabled={loading}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-white transition-all ${loading ? 'bg-indigo-300 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 shadow-md hover:shadow-lg shadow-indigo-200'}`}
      >
        {loading ? '...' : 'بروزرسانی'}
        {!loading && <span className="text-lg leading-none">↻</span>}
      </button>
    </div>
  </div>
);
