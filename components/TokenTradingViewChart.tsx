"use client";

import { useEffect, useRef } from "react";
import {
  AreaSeries,
  createChart,
  ColorType,
  type IChartApi,
  type ISeriesApi,
  type Time,
} from "lightweight-charts";

type ChartPoint = {
  time?: string | number;
  created_at?: string;
  price?: number | string;
  value?: number | string;
};

type TokenTradingViewChartProps = {
  data?: ChartPoint[];
};

export default function TokenTradingViewChart({
  data = [],
}: TokenTradingViewChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Area"> | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "#000000" },
        textColor: "#a1a1aa",
      },
      grid: {
        vertLines: { color: "#18181b" },
        horzLines: { color: "#18181b" },
      },
      crosshair: {
        mode: 1,
      },
      rightPriceScale: {
        borderColor: "#27272a",
      },
      timeScale: {
        borderColor: "#27272a",
        timeVisible: true,
        secondsVisible: false,
      },
    });

    const areaSeries = chart.addSeries(AreaSeries, {
      lineColor: "#22c55e",
      topColor: "rgba(34, 197, 94, 0.35)",
      bottomColor: "rgba(34, 197, 94, 0.02)",
      lineWidth: 2,
      priceLineVisible: true,
      lastValueVisible: true,
    });

    chartRef.current = chart;
    seriesRef.current = areaSeries;

    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!seriesRef.current || !chartRef.current) return;

    const formattedData = data
      .map((point, index) => {
        const rawPrice = point.price ?? point.value ?? 0;
        const value = Number(rawPrice);

        let time: Time;

        if (point.created_at) {
          time = Math.floor(new Date(point.created_at).getTime() / 1000) as Time;
        } else if (typeof point.time === "number") {
          time = point.time as Time;
        } else if (typeof point.time === "string") {
          const parsed = new Date(point.time).getTime();
          time = Number.isNaN(parsed)
            ? (Math.floor(Date.now() / 1000) + index) as Time
            : (Math.floor(parsed / 1000) as Time);
        } else {
          time = (Math.floor(Date.now() / 1000) - data.length * 60 + index * 60) as Time;
        }

        return {
          time,
          value: value > 0 ? value : 0.000001,
        };
      })
      .filter((point) => Number.isFinite(point.value))
      .sort((a, b) => Number(a.time) - Number(b.time));

    if (formattedData.length > 0) {
      seriesRef.current.setData(formattedData);
      chartRef.current.timeScale().fitContent();
    }
  }, [data]);

  if (!data || data.length < 2) {
    return (
      <div className="flex h-[420px] items-center justify-center rounded-xl border border-zinc-800 bg-black text-center">
        <div>
          <p className="text-lg font-bold text-zinc-300">
            Chart will appear after trades
          </p>
          <p className="mt-2 text-sm text-zinc-500">
            Buy and sell activity will build the price history.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[420px] overflow-hidden rounded-xl border border-zinc-800 bg-black">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}