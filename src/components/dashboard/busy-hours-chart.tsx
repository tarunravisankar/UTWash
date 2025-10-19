'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';

const baseChartData = [
  { time: '6-8a', machines: 3 },
  { time: '8-10a', machines: 5 },
  { time: '10a-12p', machines: 7 },
  { time: '12-2p', machines: 6 },
  { time: '2-4p', machines: 4 },
  { time: '4-6p', machines: 8 },
  { time: '6-8p', machines: 9 },
  { time: '8-10p', machines: 7 },
  { time: '10p-12a', machines: 4 },
];

const chartConfig = {
  machines: {
    label: 'Machines in Use',
  },
  low: {
    label: 'Low',
    color: 'hsl(120, 60%, 55%)',
  },
  medium: {
    label: 'Medium',
    color: 'hsl(48, 90%, 55%)',
  },
  high: {
    label: 'High',
    color: 'hsl(0, 85%, 60%)',
  },
} satisfies ChartConfig;

export default function BusyHoursChart() {
  const chartData = useMemo(() => {
    // This is a simple way to create variation for different rooms.
    // In a real app, this data would come from a backend.
    const seed = Math.random();
    return baseChartData.map(item => ({
      ...item,
      machines: Math.max(1, Math.min(10, item.machines + Math.floor(seed * 5) - 2)),
    })).map(item => {
        let fill = 'var(--color-low)';
        if (item.machines > 7) {
            fill = 'var(--color-high)';
        } else if (item.machines > 4) {
            fill = 'var(--color-medium)';
        }
        return {...item, fill};
    });
  }, []);

  return (
    <Card className="shadow-lg h-full">
      <CardHeader>
        <CardTitle>Peak Laundry Hours</CardTitle>
        <CardDescription>
          Busier times based on historical usage for today.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[220px] w-full">
          <BarChart
            accessibilityLayer
            data={chartData}
            margin={{
              top: 5,
              right: 20,
              left: -10,
              bottom: 5,
            }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="time"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              tickFormatter={(value) => value.replace('-', '-\n')}
              interval={0}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              label={{
                value: 'Machines in Use',
                angle: -90,
                position: 'insideLeft',
                offset: 10,
                style: { textAnchor: 'middle', fill: 'hsl(var(--muted-foreground))' },
              }}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <Bar dataKey="machines" radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
