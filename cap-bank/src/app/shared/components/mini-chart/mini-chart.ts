import { Component, computed, input } from '@angular/core';

export interface ChartSeries {
  name: string;
  color: string;
  values: number[];
}

/** Dependency-free grouped bar chart. */
@Component({
  selector: 'app-mini-chart',
  templateUrl: './mini-chart.html',
  styleUrl: './mini-chart.css',
})
export class MiniChart {
  labels = input.required<string[]>();
  series = input.required<ChartSeries[]>();
  max = computed(() => Math.max(1, ...this.series().flatMap((s) => s.values)));

  pct(v: number): number {
    return (v / this.max()) * 100;
  }
}
