"use client";

import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const C = {
  grid: "#d8e0e8",
  tick: "#5c6b7a",
  ink: "#102a43",
  accent: "#0d7c78",
  gold: "#c9922a",
  blue: "#2563eb",
  bad: "#b91c1c",
  ok: "#0f7b4b",
  muted: "#64748b",
};

const TOOLTIP_STYLE = {
  background: "#ffffff",
  border: "1px solid #c5d0dc",
  borderRadius: 10,
  fontSize: 12,
  boxShadow: "0 8px 24px rgba(16, 42, 67, 0.08)",
};

const ANIM = {
  isAnimationActive: true,
  animationDuration: 900,
  animationEasing: "ease-out" as const,
};

function ChartFrame({ children, className = "h-64", delay = false }: { children: ReactNode; className?: string; delay?: boolean }) {
  return <div className={`w-full ${className} ${delay ? "animate-chart-delay" : "animate-chart"}`}>{children}</div>;
}

function AxisProps() {
  return {
    tick: { fill: C.tick, fontSize: 11 },
  };
}

export function DeptLoadChart({ data }: { data: { name: string; bags: number; gross: number; dia: number }[] }) {
  return (
    <ChartFrame>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="name" {...AxisProps()} />
          <YAxis {...AxisProps()} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend />
          <Bar dataKey="bags" name="Bags" fill={C.ink} radius={[4, 4, 0, 0]} {...ANIM} />
          <Bar dataKey="gross" name="Gross wt" fill={C.gold} radius={[4, 4, 0, 0]} {...ANIM} animationBegin={80} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function PipelinePie({ data }: { data: { name: string; value: number; color: string }[] }) {
  return (
    <ChartFrame>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={52}
            outerRadius={88}
            paddingAngle={2}
            {...ANIM}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function LossTrendChart({ data }: { data: { day: string; loss: number; recovery: number }[] }) {
  return (
    <ChartFrame>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="lossFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.bad} stopOpacity={0.35} />
              <stop offset="100%" stopColor={C.bad} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="recFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.ok} stopOpacity={0.35} />
              <stop offset="100%" stopColor={C.ok} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="day" {...AxisProps()} />
          <YAxis {...AxisProps()} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend />
          <Area type="monotone" dataKey="loss" name="Loss g" stroke={C.bad} fill="url(#lossFill)" {...ANIM} />
          <Area type="monotone" dataKey="recovery" name="Recovery g" stroke={C.ok} fill="url(#recFill)" {...ANIM} animationBegin={100} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function CostMixChart({ data }: { data: { name: string; metal: number; stone: number; labour: number }[] }) {
  return (
    <ChartFrame>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="name" tick={{ fill: C.tick, fontSize: 10 }} />
          <YAxis {...AxisProps()} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend />
          <Bar dataKey="metal" stackId="a" fill={C.gold} name="Metal" {...ANIM} />
          <Bar dataKey="stone" stackId="a" fill={C.blue} name="Stone" {...ANIM} animationBegin={60} />
          <Bar dataKey="labour" stackId="a" fill={C.ink} name="Labour" radius={[4, 4, 0, 0]} {...ANIM} animationBegin={120} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function ThroughputLine({ data }: { data: { day: string; moves: number; bags: number }[] }) {
  return (
    <ChartFrame className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="day" {...AxisProps()} />
          <YAxis {...AxisProps()} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend />
          <Line type="monotone" dataKey="moves" name="Transfers" stroke={C.gold} strokeWidth={2} dot={false} {...ANIM} />
          <Line type="monotone" dataKey="bags" name="Active bags" stroke={C.accent} strokeWidth={2} dot={false} {...ANIM} animationBegin={80} />
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function CastingTrendChart({
  data,
}: {
  data: { day: string; trees: number; lossG: number; issueG: number; receiveG: number }[];
}) {
  return (
    <ChartFrame>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="castIssue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.gold} stopOpacity={0.35} />
              <stop offset="100%" stopColor={C.gold} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="castLoss" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.bad} stopOpacity={0.4} />
              <stop offset="100%" stopColor={C.bad} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="day" tick={{ fill: C.tick, fontSize: 10 }} />
          <YAxis {...AxisProps()} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend />
          <Area type="monotone" dataKey="issueG" name="Issue g" stroke={C.gold} fill="url(#castIssue)" {...ANIM} />
          <Area type="monotone" dataKey="lossG" name="Loss g" stroke={C.bad} fill="url(#castLoss)" {...ANIM} animationBegin={90} />
          <Line type="monotone" dataKey="trees" name="Trees" stroke={C.accent} strokeWidth={2.5} dot={false} {...ANIM} animationBegin={140} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function CastingGroupBar({
  data,
  valueKey = "trees",
  valueName = "Trees",
}: {
  data: { name: string; trees: number; lossG: number; issueG: number; ghatG?: number }[];
  valueKey?: "trees" | "lossG" | "issueG" | "ghatG";
  valueName?: string;
}) {
  const slim = data.slice(0, 12).map((d) => ({
    name: d.name.length > 16 ? `${d.name.slice(0, 14)}…` : d.name,
    full: d.name,
    trees: d.trees,
    lossG: d.lossG,
    issueG: d.issueG,
    ghatG: d.ghatG || 0,
  }));
  return (
    <ChartFrame>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={slim} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="name" tick={{ fill: C.tick, fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={52} />
          <YAxis {...AxisProps()} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey={valueKey} name={valueName} fill={C.accent} radius={[4, 4, 0, 0]} {...ANIM} />
          <Bar dataKey="lossG" name="Loss g" fill={C.bad} radius={[4, 4, 0, 0]} {...ANIM} animationBegin={100} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function CastingMonthChart({
  data,
}: {
  data: { label: string; trees: number; lossG: number; issueG: number; ghatG: number }[];
}) {
  return (
    <ChartFrame delay>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="label" {...AxisProps()} />
          <YAxis {...AxisProps()} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend />
          <Bar dataKey="trees" name="Trees" fill={C.accent} radius={[4, 4, 0, 0]} {...ANIM} />
          <Bar dataKey="issueG" name="Issue g" fill={C.gold} radius={[4, 4, 0, 0]} {...ANIM} animationBegin={80} />
          <Bar dataKey="lossG" name="Loss g" fill={C.bad} radius={[4, 4, 0, 0]} {...ANIM} animationBegin={160} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function GhatDeptChart({
  data,
}: {
  data: { name: string; weightG: number; lossG: number; bags: number }[];
}) {
  return (
    <ChartFrame>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="name" tick={{ fill: C.tick, fontSize: 10 }} />
          <YAxis {...AxisProps()} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend />
          <Bar dataKey="weightG" name="Weight now (g)" fill={C.accent} radius={[4, 4, 0, 0]} {...ANIM} />
          <Bar dataKey="lossG" name="Loss in dept (g)" fill={C.bad} radius={[4, 4, 0, 0]} {...ANIM} animationBegin={90} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function CastingIssueMixChart({
  data,
}: {
  data: { name: string; scrapG: number; pureG: number; alloyG: number }[];
}) {
  const slim = data.slice(0, 10).map((d) => ({
    ...d,
    name: d.name.length > 14 ? `${d.name.slice(0, 12)}…` : d.name,
  }));
  return (
    <ChartFrame delay>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={slim} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="name" tick={{ fill: C.tick, fontSize: 10 }} />
          <YAxis {...AxisProps()} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend />
          <Bar dataKey="scrapG" stackId="a" fill={C.muted} name="Scrap" {...ANIM} />
          <Bar dataKey="pureG" stackId="a" fill={C.gold} name="Pure" {...ANIM} animationBegin={70} />
          <Bar dataKey="alloyG" stackId="a" fill={C.accent} name="Alloy" radius={[4, 4, 0, 0]} {...ANIM} animationBegin={140} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
