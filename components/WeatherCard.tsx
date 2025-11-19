import React from 'react';
import { WeatherData, GroundingChunk } from '../types';
import { SunIcon, CloudIcon, WindIcon, DropIcon, MapPinIcon } from './Icons';

interface WeatherCardProps {
  data: WeatherData;
  sources: GroundingChunk[];
  lastUpdated: Date;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({ data, sources, lastUpdated }) => {
  
  const getIcon = (condition: string) => {
    const lower = condition.toLowerCase();
    if (lower.includes('rain') || lower.includes('shower') || lower.includes('drizzle')) return <DropIcon className="w-24 h-24 text-sky-400" />;
    if (lower.includes('snow')) return <CloudIcon className="w-24 h-24 text-sky-200" />;
    if (lower.includes('cloud') || lower.includes('overcast') || lower.includes('fog')) return <CloudIcon className="w-24 h-24 text-gray-300" />;
    if (lower.includes('wind') || lower.includes('storm')) return <WindIcon className="w-24 h-24 text-slate-400" />;
    return <SunIcon className="w-24 h-24 text-yellow-400" />;
  };

  return (
    <div className="w-full bg-white rounded-[2rem] shadow-2xl shadow-slate-200/50 overflow-hidden border border-slate-100">
      
      {/* Top Section: Location & Time */}
      <div className="px-8 pt-8 pb-4 flex justify-between items-start">
        <div>
          <div className="flex items-center gap-1.5 text-sky-500 mb-1">
            <MapPinIcon className="w-4 h-4" />
            <span className="text-xs font-bold tracking-widest uppercase">Live Feed</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-800">{data.location}</h2>
        </div>
        <div className="text-right">
          <p className="text-3xl font-light text-slate-700">{data.localTime}</p>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mt-1">{data.localDate}</p>
        </div>
      </div>

      {/* Middle Section: Main Weather */}
      <div className="flex flex-col items-center justify-center py-8 px-6 relative">
        {/* Abstract background blobs */}
        <div className="absolute top-10 left-10 w-20 h-20 bg-sky-100 rounded-full blur-3xl opacity-50"></div>
        <div className="absolute bottom-10 right-10 w-24 h-24 bg-yellow-100 rounded-full blur-3xl opacity-50"></div>

        <div className="z-10 mb-6 animate-pulse-slow">
          {getIcon(data.condition)}
        </div>
        
        <h1 className="text-7xl font-bold text-slate-800 tracking-tighter z-10">{data.temperature}</h1>
        <p className="text-lg text-sky-500 font-medium mt-2 z-10">{data.condition}</p>
        <p className="text-slate-400 text-sm text-center max-w-[200px] mt-4 leading-relaxed z-10">
          "{data.description}"
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-px bg-slate-100 border-y border-slate-100">
        <div className="bg-white p-5 flex flex-col items-center justify-center">
          <div className="flex items-center gap-2 mb-1">
            <DropIcon className="w-4 h-4 text-sky-500" />
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Humidity</span>
          </div>
          <span className="text-lg font-semibold text-slate-700">{data.humidity}</span>
        </div>
        <div className="bg-white p-5 flex flex-col items-center justify-center">
          <div className="flex items-center gap-2 mb-1">
            <WindIcon className="w-4 h-4 text-yellow-500" />
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Wind</span>
          </div>
          <span className="text-lg font-semibold text-slate-700">{data.wind}</span>
        </div>
      </div>

      {/* Forecast */}
      <div className="bg-slate-50/50 p-6">
        <div className="space-y-3">
          {data.forecast.map((day, index) => (
            <div key={index} className="flex items-center justify-between text-sm group">
              <span className="text-slate-500 font-medium w-1/4">{day.day}</span>
              <div className="flex items-center justify-center w-2/4 gap-2">
                 <span className="h-1 w-1 rounded-full bg-slate-300 group-hover:bg-sky-400 transition-colors"></span>
                 <span className="text-slate-400 text-xs truncate">{day.condition}</span>
              </div>
              <span className="text-slate-700 font-bold w-1/4 text-right">{day.temp}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Info */}
      <div className="bg-white p-4 flex items-center justify-between border-t border-slate-100">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          <span className="text-[10px] text-slate-400 font-medium">Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>

        {sources.length > 0 && (
           <a href={sources[0].web?.uri} target="_blank" rel="noreferrer" className="text-[10px] text-sky-500 hover:text-sky-600 font-semibold">
             Source Verification &rarr;
           </a>
        )}
      </div>
    </div>
  );
};