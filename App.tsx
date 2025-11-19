import React, { useState, useEffect, useRef } from 'react';
import { StatCard, ChartContainer, DataTable, Header } from './components/DashboardComponents';

// --- Types ---
interface SummaryData {
  total_requests: number;
  avg_response_time: number;
  success_rate: number;
  performance_status: string;
}

interface DashboardData {
  summary: SummaryData;
  time_series: { labels: string[]; data: number[] };
  status_codes: Record<string, number>;
  request_paths: Record<string, number>;
  reports: any[];
}

// --- Mock Data Generator (Fallback) ---
const generateMockData = (timeRange: string): DashboardData => {
  const isWeek = timeRange === 'week';
  const multiplier = isWeek ? 7 : 1;
  
  return {
    summary: {
      total_requests: Math.floor((Math.random() * 5000 + 2000) * multiplier),
      avg_response_time: Math.floor(Math.random() * 150 + 50),
      success_rate: parseFloat((98 + Math.random() * 1.9).toFixed(1)),
      performance_status: Math.random() > 0.3 ? "عالی" : "خوب",
    },
    time_series: {
      labels: isWeek 
        ? ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه"]
        : ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"],
      data: Array.from({ length: 7 }, () => Math.floor(Math.random() * 200 + 50)),
    },
    status_codes: {
      "200": Math.floor(Math.random() * 1000 + 500),
      "301": Math.floor(Math.random() * 100),
      "404": Math.floor(Math.random() * 50),
      "500": Math.floor(Math.random() * 10),
    },
    request_paths: {
      "/api/v1/users": Math.floor(Math.random() * 500),
      "/api/v1/products": Math.floor(Math.random() * 400),
      "/auth/login": Math.floor(Math.random() * 300),
      "/static/assets": Math.floor(Math.random() * 200),
    },
    reports: Array.from({ length: 5 }, (_, i) => ({
      date: new Date().toLocaleDateString('fa-IR'),
      requests: Math.floor(Math.random() * 1000),
      avg: Math.floor(Math.random() * 100 + 50),
      status: "عالی"
    }))
  };
};

const App: React.FC = () => {
  const [timeRange, setTimeRange] = useState<string>('today');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [usingMock, setUsingMock] = useState<boolean>(false);

  const fetchData = async () => {
    setLoading(true);
    
    try {
      // Try connecting to the Flask API (assumes running on localhost:5000)
      const response = await fetch(`http://localhost:5000/api/dashboard?time_range=${timeRange}`);
      
      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      
      const result: DashboardData = await response.json();
      setData(result);
      setUsingMock(false);
      
    } catch (error) {
      console.warn("API connection failed, using Mock Data instead:", error);
      // Fallback to mock data if API is offline
      // Add a small delay to simulate network even in mock mode
      await new Promise(resolve => setTimeout(resolve, 600));
      setData(generateMockData(timeRange));
      setUsingMock(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [timeRange]);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      
      <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
        {/* Header */}
        <Header 
          onRefresh={fetchData} 
          timeRange={timeRange} 
          setTimeRange={setTimeRange} 
          loading={loading}
        />
        
        {usingMock && !loading && (
          <div className="mb-4 px-4 py-2 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700 text-sm flex items-center gap-2">
            <span>⚠️</span>
            <span>سرور متصل نیست. در حال نمایش داده‌های آزمایشی (Mock).</span>
          </div>
        )}

        {loading || !data ? (
          <div className="flex items-center justify-center h-[60vh]">
             <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard 
                title="مجموع درخواست‌ها" 
                value={data.summary.total_requests.toLocaleString()} 
                icon="📊" 
                color="blue"
              />
              <StatCard 
                title="زمان پاسخ (ms)" 
                value={`${data.summary.avg_response_time} ms`} 
                icon="⚡" 
                color="violet"
              />
              <StatCard 
                title="نرخ موفقیت" 
                value={`${data.summary.success_rate}%`} 
                icon="✓" 
                color="emerald"
              />
              <StatCard 
                title="وضعیت سیستم" 
                value={data.summary.performance_status} 
                icon="♥" 
                color="rose"
                isStatus
              />
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <ChartContainer title="روند ترافیک و پاسخ‌دهی">
                  <LineChart data={data.time_series} />
                </ChartContainer>
              </div>
              <div>
                <ChartContainer title="وضعیت کد‌های HTTP">
                  <DoughnutChart data={data.status_codes} />
                </ChartContainer>
              </div>
            </div>

            {/* Charts Row 2 & Table */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ChartContainer title="مسیرهای پربازدید (Top Paths)">
                <BarChart data={data.request_paths} />
              </ChartContainer>
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 overflow-hidden">
                <h3 className="text-lg font-bold text-slate-800 mb-4">آخرین گزارش‌ها</h3>
                <DataTable rows={data.reports} />
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
};

// --- Internal Components Wrappers for Charts ---

const LineChart = ({ data }: { data: { labels: string[], data: number[] } }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<any>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) chartRef.current.destroy();

    // @ts-ignore - Chart is global from CDN
    const Chart = window.Chart;

    const ctx = canvasRef.current.getContext('2d');
    const gradient = ctx!.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(99, 102, 241, 0.5)');
    gradient.addColorStop(1, 'rgba(99, 102, 241, 0.0)');

    chartRef.current = new Chart(canvasRef.current, {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: [{
          label: 'زمان پاسخ',
          data: data.data,
          borderColor: '#6366f1',
          backgroundColor: gradient,
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#fff',
          pointBorderWidth: 2,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, grid: { display: true, color: '#f1f5f9' } },
          x: { grid: { display: false } }
        }
      }
    });
  }, [data]);

  return <canvas ref={canvasRef} />;
};

const DoughnutChart = ({ data }: { data: Record<string, number> }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<any>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) chartRef.current.destroy();

    // @ts-ignore
    const Chart = window.Chart;

    chartRef.current = new Chart(canvasRef.current, {
      type: 'doughnut',
      data: {
        labels: Object.keys(data),
        datasets: [{
          data: Object.values(data),
          backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'],
          borderWidth: 0,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '75%',
        plugins: {
          legend: { position: 'bottom', labels: { font: { family: 'Vazirmatn' } } }
        }
      }
    });
  }, [data]);

  return <canvas ref={canvasRef} />;
};

const BarChart = ({ data }: { data: Record<string, number> }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<any>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) chartRef.current.destroy();

    // @ts-ignore
    const Chart = window.Chart;

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels: Object.keys(data).map(k => k.length > 20 ? k.substring(0,20)+'...' : k),
        datasets: [{
          label: 'درخواست‌ها',
          data: Object.values(data),
          backgroundColor: '#8b5cf6',
          borderRadius: 6,
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
           x: { grid: { color: '#f1f5f9' } },
           y: { grid: { display: false } }
        }
      }
    });
  }, [data]);

  return <canvas ref={canvasRef} />;
};

export default App;