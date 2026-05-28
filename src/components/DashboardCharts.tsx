import React, { useState, useMemo } from "react";
import { Transaction, CustomCategory } from "../types";
import { BarChart3, PieChart, TrendingUp, Info } from "lucide-react";
import { motion } from "motion/react";

interface DashboardChartsProps {
  transactions: Transaction[];
  categories: CustomCategory[];
  currency: string;
}

export default function DashboardCharts({
  transactions,
  categories,
  currency
}: DashboardChartsProps) {
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);
  const [hoveredTrend, setHoveredTrend] = useState<number | null>(null);

  // ----------------------------------------------------
  // 1. DATA PREPARATION: INCOME VS EXPENSE BY MONTH
  // ----------------------------------------------------
  const monthData = useMemo(() => {
    const data: { [key: string]: { income: number; expense: number } } = {};
    
    // Sort transactions chronologically
    const sorted = [...transactions].sort((a, b) => a.date.localeCompare(b.date));
    
    sorted.forEach((tx) => {
      if (!tx.date) return;
      // Extract month name (e.g., "May") or Yr-Mo
      const dateObj = new Date(tx.date + "T00:00:00");
      const monthName = dateObj.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      
      if (!data[monthName]) {
        data[monthName] = { income: 0, expense: 0 };
      }
      
      if (tx.type === "income") {
        data[monthName].income += tx.amount;
      } else {
        data[monthName].expense += tx.amount;
      }
    });

    return Object.entries(data).map(([month, vals]) => ({
      month,
      income: Math.round(vals.income),
      expense: Math.round(vals.expense)
    })).slice(-4); // Take last 4 recorded months for a clean bar layout
  }, [transactions]);

  // ----------------------------------------------------
  // 2. DATA PREPARATION: CATEGORY BREAKDOWN (DONUT)
  // ----------------------------------------------------
  const categoryDonutData = useMemo(() => {
    const expenseTx = transactions.filter((t) => t.type === "expense");
    const totalExpenses = expenseTx.reduce((acc, t) => acc + t.amount, 0);

    const data: { [key: string]: { amount: number; color: string } } = {};
    expenseTx.forEach((tx) => {
      const catObj = categories.find((c) => c.name.toLowerCase() === tx.category.toLowerCase());
      const catColor = catObj ? catObj.color : "#64748b"; // fallback slate
      
      if (!data[tx.category]) {
        data[tx.category] = { amount: 0, color: catColor };
      }
      data[tx.category].amount += tx.amount;
    });

    const segments = Object.entries(data).map(([name, val]) => ({
      name,
      amount: Math.round(val.amount),
      percentage: totalExpenses > 0 ? (val.amount / totalExpenses) * 100 : 0,
      color: val.color
    })).sort((a, b) => b.amount - a.amount);

    return { segments, totalExpenses: Math.round(totalExpenses) };
  }, [transactions, categories]);

  // ----------------------------------------------------
  // 3. DATA PREPARATION: DAILY + CUMULATIVE TRENDS (LAST 30 DAYS Only as requested)
  // ----------------------------------------------------
  const trendData = useMemo(() => {
    // Generate an array of last 30 dates in order
    const dates: string[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split("T")[0]);
    }

    const expensesByDay: { [date: string]: number } = {};
    dates.forEach(d => { expensesByDay[d] = 0; });

    transactions.forEach((tx) => {
      if (tx.type === "expense" && expensesByDay[tx.date] !== undefined) {
        expensesByDay[tx.date] += tx.amount;
      }
    });

    let cumulativeSum = 0;
    const finalSeries = dates.map((date) => {
      const dailyVal = expensesByDay[date];
      cumulativeSum += dailyVal;
      const formattedLabel = new Date(date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return {
        date,
        label: formattedLabel,
        daily: Math.round(dailyVal),
        cumulative: Math.round(cumulativeSum)
      };
    });

    const maxDaily = Math.max(...finalSeries.map(s => s.daily), 10);
    const maxCumulative = Math.max(...finalSeries.map(s => s.cumulative), 10);

    return { series: finalSeries, maxDaily, maxCumulative };
  }, [transactions]);

  // ----------------------------------------------------
  // Donut SVG Math helper
  // ----------------------------------------------------
  const donutPaths = useMemo(() => {
    let accumulatedAngle = 0;
    const radius = 60;
    const cx = 80;
    const cy = 80;

    return categoryDonutData.segments.map((s, idx) => {
      const angle = (s.percentage / 100) * 360;
      const startAngle = accumulatedAngle;
      const endAngle = accumulatedAngle + angle;
      accumulatedAngle = endAngle;

      const rad = Math.PI / 180;
      const x1 = cx + radius * Math.cos((startAngle - 90) * rad);
      const y1 = cy + radius * Math.sin((startAngle - 90) * rad);
      const x2 = cx + radius * Math.cos((endAngle - 90) * rad);
      const y2 = cy + radius * Math.sin((endAngle - 90) * rad);

      const largeArc = angle > 180 ? 1 : 0;
      const pathData = `
        M ${x1} ${y1}
        A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}
      `;

      return {
        ...s,
        pathData,
        centerAngle: startAngle + angle / 2
      };
    });
  }, [categoryDonutData]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      
      {/* 1. Bar Chart Card: Monthly Flow */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition-colors duration-200">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-purple-500 animate-pulse" />
          <h3 className="font-sans text-sm font-bold text-slate-800 dark:text-slate-100">Income vs Expenses</h3>
        </div>

        {monthData.length === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center text-slate-400 dark:text-slate-500">
            <Info className="h-4 w-4 mb-1" />
            <p className="text-[11px] font-medium font-sans">No monthly history recorded yet.</p>
          </div>
        ) : (
          <div className="relative">
            <svg viewBox="0 0 300 200" className="w-full h-auto overflow-visible">
              {/* Grid Lines */}
              {[40, 80, 120, 160].map((y, i) => (
                <line key={i} x1="30" y1={y} x2="290" y2={y} className="stroke-slate-100 dark:stroke-slate-800/60" strokeWidth="1" />
              ))}

              {/* Render comparative bars */}
              {monthData.map((item, idx) => {
                const totalMax = Math.max(...monthData.map(m => Math.max(m.income, m.expense)), 100);
                const chartHeight = 150;
                
                // Heights
                const incHeight = (item.income / totalMax) * chartHeight;
                const expHeight = (item.expense / totalMax) * chartHeight;
                
                // Coordinates
                const groupWidth = 60;
                const gap = 15;
                const startX = 40 + idx * (groupWidth + gap);
                
                const incY = 170 - incHeight;
                const expY = 170 - expHeight;

                return (
                  <g key={item.month}>
                    {/* Income Bar (Green) */}
                    <rect
                       x={startX}
                      y={incY}
                      width="18"
                      height={incHeight}
                      fill="#10b981"
                      rx="3"
                      className="transition-all duration-300 opacity-90 hover:opacity-100 cursor-pointer"
                      onMouseEnter={() => setHoveredBar(`${item.month}-inc`)}
                      onMouseLeave={() => setHoveredBar(null)}
                    />
                    
                    {/* Expense Bar (Purple Theme Accent) */}
                    <rect
                      x={startX + 22}
                      y={expY}
                      width="18"
                      height={expHeight}
                      fill="#8b5cf6"
                      rx="3"
                      className="transition-all duration-300 opacity-90 hover:opacity-100 cursor-pointer"
                      onMouseEnter={() => setHoveredBar(`${item.month}-exp`)}
                      onMouseLeave={() => setHoveredBar(null)}
                    />

                    {/* Labels */}
                    <text
                      x={startX + 20}
                      y="185"
                      textAnchor="middle"
                      className="fill-slate-400 dark:fill-slate-500 font-mono text-[9px] font-medium"
                    >
                      {item.month}
                    </text>

                    {/* Interactive Tooltips */}
                    {hoveredBar === `${item.month}-inc` && (
                      <g>
                        <rect x={startX - 10} y={incY - 26} width="60" height="18" fill="#1e293b" rx="4" />
                        <text x={startX + 20} y={incY - 14} textAnchor="middle" fill="#fff" className="font-mono text-[9px] font-bold">
                          +{currency}{item.income}
                        </text>
                      </g>
                    )}
                    {hoveredBar === `${item.month}-exp` && (
                      <g>
                        <rect x={startX + 12} y={expY - 26} width="60" height="18" fill="#1e293b" rx="4" />
                        <text x={startX + 42} y={expY - 14} textAnchor="middle" fill="#fff" className="font-mono text-[9px] font-bold">
                          -{currency}{item.expense}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Bottom Baseline */}
              <line x1="30" y1="170" x2="290" y2="170" className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="1.5" />
            </svg>

            {/* Legends */}
            <div className="flex justify-center gap-4 mt-2 font-sans text-[10px] font-bold">
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>Income</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span className="h-2 w-2 rounded-full bg-purple-500" />
                <span>Expenses</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Donut Chart Card: Categories distribution */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition-colors duration-200">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-purple-500" />
            <h3 className="font-sans text-sm font-bold text-slate-800 dark:text-slate-100">Category Expense Shares</h3>
          </div>
          <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 font-semibold bg-slate-50 dark:bg-slate-950 px-1.5 py-0.5 border border-slate-200/60 dark:border-slate-800 rounded">
            Outflow
          </span>
        </div>

        {categoryDonutData.segments.length === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center text-slate-400 dark:text-slate-500">
            <Info className="h-4 w-4 mb-0.5" />
            <p className="text-[11px] font-medium font-sans">No expenses logged yet.</p>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-4">
            
            {/* SVG Donut Circle */}
            <div className="relative h-40 w-40 flex-shrink-0">
              <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
                {donutPaths.map((seg, i) => (
                  <path
                    key={i}
                    d={seg.pathData}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="18"
                    className="transition-all duration-300 hover:scale-105 cursor-pointer origin-center"
                    style={{
                      strokeDasharray: hoveredSegment === seg.name ? "110% 10%" : "none",
                    }}
                    onMouseEnter={() => setHoveredSegment(seg.name)}
                    onMouseLeave={() => setHoveredSegment(null)}
                  />
                ))}
              </svg>
              {/* Inner Label layout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-sans text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-tight">Total Spent</span>
                <span className="font-mono text-base font-extrabold text-slate-950 dark:text-slate-100">
                  {currency}{categoryDonutData.totalExpenses.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Color keys legend list */}
            <div className="flex-1 w-full max-h-44 overflow-y-auto pr-1 space-y-1.5 text-xs">
              {categoryDonutData.segments.slice(0, 5).map((seg) => (
                <div
                  key={seg.name}
                  className={`flex items-center justify-between p-1 rounded transition duration-150 ${
                    hoveredSegment === seg.name ? "bg-slate-50 dark:bg-slate-950" : ""
                  }`}
                  onMouseEnter={() => setHoveredSegment(seg.name)}
                  onMouseLeave={() => setHoveredSegment(null)}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: seg.color }} />
                    <span className="font-sans font-semibold text-slate-700 dark:text-slate-300 truncate">{seg.name}</span>
                  </div>
                  <div className="text-right font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400 pl-2">
                    <span>{currency}{seg.amount}</span>
                    <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 ml-1">({Math.round(seg.percentage)}%)</span>
                  </div>
                </div>
              ))}
              {categoryDonutData.segments.length > 5 && (
                <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 text-center italic mt-1 font-sans">
                  + {categoryDonutData.segments.length - 5} minor categories
                </p>
              )}
            </div>

          </div>
        )}
      </div>

      {/* 3. Spending Trend Graph (Daily + Cumulative Line Chart) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition-colors duration-200 lg:col-span-3">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-purple-500" />
            <h3 className="font-sans text-sm font-bold text-slate-800 dark:text-slate-100">
              30-Day Outflow & Cumulative Trend
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 font-sans text-[10px] font-semibold">
            <div className="flex items-center gap-1 text-purple-650 dark:text-purple-400">
              <span className="h-1 lg:w-4 w-2 border-t-2 border-dashed border-purple-500" />
              <span>Cumulative Accumulation ({currency})</span>
            </div>
            <div className="flex items-center gap-1 text-slate-400 dark:text-slate-500">
              <span className="h-2 w-2 rounded-xs bg-slate-200 dark:bg-slate-800" />
              <span>Daily Spend Bars</span>
            </div>
          </div>
        </div>

        {/* Math of Dual Line Graph */}
        <div className="relative">
          <svg viewBox="0 0 900 240" className="w-full h-auto overflow-visible">
            {/* Horizontal Grid lines */}
            {[50, 100, 150, 200].map((y, i) => (
              <line key={i} x1="50" y1={y} x2="860" y2={y} className="stroke-slate-100 dark:stroke-slate-800/40" strokeWidth="1" />
            ))}

            {trendData.series.map((pt, idx) => {
              const count = trendData.series.length;
              const colWidth = 810 / (count - 1);
              const x = 50 + idx * colWidth;

              const barMaxHeight = 150;
              // Daily Bar Height math
              const dailyHeight = (pt.daily / trendData.maxDaily) * 70; // Map daily to lower 70px height range
              const dailyY = 200 - dailyHeight;

              // Cumulative Line Height math SVG coordinates
              const lineMaxRange = 170; // Max allowed line drawing height pixel-bound
              const cumulativeHeight = (pt.cumulative / trendData.maxCumulative) * lineMaxRange;
              const cumulativeY = 200 - cumulativeHeight;

              return (
                <g key={idx}>
                  {/* Daily Spend Grey Background Rectangles */}
                  <rect
                    x={x - 4}
                    y={dailyY}
                    width="8"
                    height={dailyHeight}
                    fill="currentColor"
                    className="text-slate-200 dark:text-slate-800 hover:text-purple-400 dark:hover:text-purple-500 transition cursor-pointer"
                    opacity="0.8"
                    rx="1.5"
                    onMouseEnter={() => setHoveredTrend(idx)}
                    onMouseLeave={() => setHoveredTrend(null)}
                  />

                  {/* Date labels on dynamic subdivisions intervals */}
                  {idx % 4 === 0 && (
                    <g>
                      <line x1={x} y1="200" x2={x} y2="205" className="stroke-slate-300 dark:stroke-slate-800" />
                      <text x={x} y="222" textAnchor="middle" className="fill-slate-400 dark:fill-slate-500 font-mono text-[8px] font-bold">
                        {pt.label}
                      </text>
                    </g>
                  )}

                  {/* interactive Hover tooltip triggers */}
                  {hoveredTrend === idx && (
                    <g>
                      <line x1={x} y1="30" x2={x} y2="200" className="stroke-purple-500" strokeWidth="1" strokeDasharray="3 3" />
                      <circle cx={x} cy={cumulativeY} r="5" className="fill-purple-600 stroke-white dark:stroke-slate-900" strokeWidth="2" />
                      
                      {/* Tooltip Card */}
                      <rect
                        x={x > 450 ? x - 135 : x + 15}
                        y="40"
                        width="120"
                        height="45"
                        fill="#1e1b4b"
                        rx="6"
                      />
                      <text x={x > 450 ? x - 125 : x + 25} y="56" fill="#c084fc" className="font-mono text-[9px] font-bold">
                        {pt.date}
                      </text>
                      <text x={x > 450 ? x - 125 : x + 25} y="72" fill="#fff" className="font-sans text-[9px] font-medium">
                        Daily spend: {currency}{pt.daily}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Sweep Cumulative Path Layer (Purple bezier connection) */}
            {(() => {
              const points = trendData.series.map((pt, idx) => {
                const count = trendData.series.length;
                const colWidth = 810 / (count - 1);
                const x = 50 + idx * colWidth;
                const cumulativeHeight = (pt.cumulative / trendData.maxCumulative) * 170;
                const y = 200 - cumulativeHeight;
                return `${x},${y}`;
              });
              const polylinePath = points.join(" ");

              return (
                <polyline
                  fill="none"
                  stroke="#a855f7"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePath}
                />
              );
            })()}

            {/* Baseline axis */}
            <line x1="50" y1="200" x2="860" y2="200" className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="1.5" />
          </svg>
        </div>
      </div>

    </div>
  );
}
