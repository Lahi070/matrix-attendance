'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, Loader2 } from 'lucide-react';

interface OverallStatusButtonProps {
  className?: string;
}

export default function OverallStatusButton({ className }: OverallStatusButtonProps) {
  const [loading, setLoading] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setLoading(false);
  }, [pathname]);

  const defaultClasses =
    'flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-6 py-3 rounded-xl text-sm font-bold transition-all shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] cursor-pointer';

  return (
    <>
      <Link
        href="/overall-status"
        onClick={() => setLoading(true)}
        className={`${className || defaultClasses} ${loading ? 'opacity-85 pointer-events-none' : ''}`}
        aria-label="Overall Plant Status"
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin text-white shrink-0" />
            <span>Loading Plant Matrix...</span>
          </>
        ) : (
          <>
            <LayoutGrid className="w-5 h-5 shrink-0" />
            <span>Overall Plant Status</span>
          </>
        )}
      </Link>

      {loading && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070b14]/75 backdrop-blur-md">
          <div className="flex flex-col items-center justify-center p-8 rounded-3xl bg-[#0a1120]/95 border border-emerald-500/40 shadow-[0_0_50px_rgba(16,185,129,0.3)] max-w-sm mx-4 text-center">
            <div className="relative mb-5 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border-4 border-emerald-500/20 border-t-emerald-400 animate-spin"></div>
              <Loader2 className="w-8 h-8 text-emerald-400 animate-spin absolute" />
            </div>
            <p className="text-lg font-bold text-slate-100 tracking-wide">
              Loading Overall Plant Status
            </p>
            <p className="text-xs text-emerald-400/90 mt-1.5 font-medium animate-pulse tracking-wider uppercase">
              Aggregating all departments...
            </p>
          </div>
        </div>
      )}
    </>
  );
}
