import React, { useEffect, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  createChart,
  createSeriesMarkers,
  type CandlestickData,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type SeriesMarker,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { CandleBar, ChartMarker, ChartPriceLine } from '../types/trading';
import { formatNumber } from '../utils/format';

interface CandleChartProps {
  symbol: string;
  candles: CandleBar[];
  latestCandle: CandleBar | null;
  priceLines: ChartPriceLine[];
  markers: ChartMarker[];
  feedLive: boolean;
}

interface OhlcReadout {
  open: number;
  high: number;
  low: number;
  close: number;
}

export const CandleChart: React.FC<CandleChartProps> = ({
  symbol,
  candles,
  latestCandle,
  priceLines,
  markers,
  feedLive,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const markersPluginRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null);
  const priceLineHandlesRef = useRef<IPriceLine[]>([]);
  const [hoverOhlc, setHoverOhlc] = useState<OhlcReadout | null>(null);

  // Initialize chart once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      width: container.clientWidth,
      height: 360,
      layout: {
        background: { type: ColorType.Solid, color: '#ffffff' },
        textColor: '#475569',
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#f1f5f9' },
        horzLines: { color: '#f1f5f9' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: '#0f766e',
          width: 1,
          style: 2,
          labelBackgroundColor: '#0b2540',
        },
        horzLine: {
          color: '#0f766e',
          width: 1,
          style: 2,
          labelBackgroundColor: '#0b2540',
        },
      },
      rightPriceScale: {
        borderColor: '#e2e8f0',
      },
      timeScale: {
        borderColor: '#e2e8f0',
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false,
      },
      handleScale: {
        axisPressedMouseMove: true,
        mouseWheel: true,
        pinch: true,
      },
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#059669',
      downColor: '#dc2626',
      borderVisible: false,
      wickUpColor: '#059669',
      wickDownColor: '#dc2626',
    });

    const markersPlugin = createSeriesMarkers(series, []);

    chart.subscribeCrosshairMove((param) => {
      if (!param.time) {
        setHoverOhlc(null);
        return;
      }
      const data = param.seriesData.get(series) as CandlestickData | undefined;
      if (data && typeof data.open === 'number') {
        setHoverOhlc({
          open: data.open,
          high: data.high,
          low: data.low,
          close: data.close,
        });
      } else {
        setHoverOhlc(null);
      }
    });

    chartRef.current = chart;
    seriesRef.current = series;
    markersPluginRef.current = markersPlugin;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          chart.applyOptions({ width: Math.floor(entry.contentRect.width) });
        }
      }
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      markersPluginRef.current = null;
      priceLineHandlesRef.current = [];
    };
  }, []);

  // Load full candle history when candles array changes
  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return;
    if (candles.length === 0) {
      series.setData([]);
      return;
    }
    const mapped: CandlestickData[] = candles.map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));
    series.setData(mapped);
  }, [candles]);

  // Real-time WebSocket candle update via series.update()
  useEffect(() => {
    const series = seriesRef.current;
    if (!series || !latestCandle) return;
    series.update({
      time: latestCandle.time as UTCTimestamp,
      open: latestCandle.open,
      high: latestCandle.high,
      low: latestCandle.low,
      close: latestCandle.close,
    });
  }, [latestCandle]);

  // Optional price lines
  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return;
    for (const handle of priceLineHandlesRef.current) {
      series.removePriceLine(handle);
    }
    priceLineHandlesRef.current = priceLines.map((pl) =>
      series.createPriceLine({
        price: pl.price,
        color: pl.color || '#0d9488',
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: pl.title,
      })
    );
  }, [priceLines]);

  // Optional markers
  useEffect(() => {
    const plugin = markersPluginRef.current;
    if (!plugin) return;
    const mapped: SeriesMarker<Time>[] = markers.map((m) => ({
      time: m.time as UTCTimestamp,
      position: m.position,
      color: m.color,
      shape: m.shape,
      text: m.text,
    }));
    plugin.setMarkers(mapped);
  }, [markers]);

  const handleFit = () => {
    chartRef.current?.timeScale().fitContent();
  };

  const handleZoom = (factor: number) => {
    const ts = chartRef.current?.timeScale();
    if (!ts) return;
    const range = ts.getVisibleLogicalRange();
    if (!range) return;
    const span = range.to - range.from;
    const center = (range.from + range.to) / 2;
    const nextSpan = Math.max(10, span * factor);
    ts.setVisibleLogicalRange({
      from: center - nextSpan / 2,
      to: center + nextSpan / 2,
    });
  };

  const activeBar =
    hoverOhlc ??
    (candles.length > 0
      ? {
          open: candles[candles.length - 1].open,
          high: candles[candles.length - 1].high,
          low: candles[candles.length - 1].low,
          close: candles[candles.length - 1].close,
        }
      : null);

  const isUp = activeBar ? activeBar.close >= activeBar.open : true;

  return (
    <div className="surface-card p-4 sm:p-5">
      {/* Header & OHLC Readout Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-sm font-bold text-slate-900">
            {symbol || 'INDEX SPOT'} · 1m Chart
          </h3>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold tracking-wide ${
              feedLive
                ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                feedLive ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {feedLive ? 'LIVE STREAM' : 'AWAITING CANDLES'}
          </span>

          {/* Live OHLC Readout */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-num bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1">
            <span>
              <span className="text-slate-400 mr-1">O</span>
              <span className="font-semibold text-slate-800">
                {activeBar ? formatNumber(activeBar.open) : '—'}
              </span>
            </span>
            <span>
              <span className="text-slate-400 mr-1">H</span>
              <span className="font-semibold text-slate-800">
                {activeBar ? formatNumber(activeBar.high) : '—'}
              </span>
            </span>
            <span>
              <span className="text-slate-400 mr-1">L</span>
              <span className="font-semibold text-slate-800">
                {activeBar ? formatNumber(activeBar.low) : '—'}
              </span>
            </span>
            <span>
              <span className="text-slate-400 mr-1">C</span>
              <span
                className={`font-bold ${
                  activeBar ? (isUp ? 'text-emerald-600' : 'text-red-600') : 'text-slate-800'
                }`}
              >
                {activeBar ? formatNumber(activeBar.close) : '—'}
              </span>
            </span>
          </div>
        </div>

        {/* Chart Controls: Zoom / Fit */}
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleZoom(0.75)}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(1.33)}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFit}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            title="Fit content"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Fit</span>
          </button>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="relative rounded-xl border border-slate-100 overflow-hidden bg-white">
        <div ref={containerRef} className="w-full h-[360px]" />
        {candles.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-white/75 backdrop-blur-[1px] text-center px-4">
            <p className="text-sm font-semibold text-slate-700">
              Waiting for 1-Minute Market Feed
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              Connect at least one Zebu MYNT account and stream live ticks via WebSocket to render
              real-time 1m candlesticks, price lines, and execution markers.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
