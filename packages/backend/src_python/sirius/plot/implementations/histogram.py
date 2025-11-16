import argparse
import math
from dataclasses import dataclass
import pandas as pd
import numpy as np
import altair as alt
from plot.plot import Plot, PlotConfig, Dataset
from plotconfigbuilder import PlotConfigBuilder


@dataclass
class HistogramConfig(PlotConfig):
    pass


class Histogram(Plot):
    config: HistogramConfig

    def name(self) -> str:
        return "histogram"

    def get_config_builder(self) -> PlotConfigBuilder:
        return HistogramConfigBuilder()

    def generate_data(self, data: list[Dataset], config: HistogramConfig) -> list[dict]:
        self.config = config

        all_datasets = pd.concat([d.data[config.field] for d in data])
        all_datasets = all_datasets.dropna()

        bin_count = 1 + math.log2(all_datasets.shape[0])  # Sturges' formula
        bin_count = math.ceil(bin_count)

        data_range = math.floor(all_datasets.max() - all_datasets.min())

        # If the number of bins is close to the data range, use the data range
        # This helps avoid both ugly non-integer bin edges,
        # as well as uneven bin sizes
        if math.fabs(bin_count - data_range) < 3:
            bin_count = data_range

        bin_width = data_range / bin_count
        if bin_width > 1:
            bin_width = math.floor(bin_width)  # Ensure nice bin edges

        bin_borders = np.arange(
            math.floor(all_datasets.min()), math.ceil(all_datasets.max()) + bin_width, bin_width)

        bins = [(bin_borders[i], bin_borders[i + 1])
                for i in range(len(bin_borders) - 1)]

        values = []
        # Minimize overlaps in plot
        data_sorted = sorted(data, key=lambda x: x.data.shape[0], reverse=True)
        for dataset in data_sorted:
            output = list(map(lambda x: {
                "key": dataset.name,
                "bin_start": float(x[0]),
                "bin_end": float(x[1]),
                "count": len(dataset.data[(dataset.data[config.field] >= x[0]) & (dataset.data[config.field] < x[1])])
            }, bins))
            values.extend(output)

        return list(map(lambda x: {"values": x}, values))

    def define_plot(self, chart: alt.Chart) -> alt.Chart:
        return chart.mark_bar(opacity=0.8).encode(
            x=alt.X('bin_start:Q', bin=alt.Bin(
                binned=True, step=2), title=self.config.field_name),
            x2='bin_end:Q',
            y=alt.Y('count:Q', title='Count'),
            color=alt.Color('key:N'),
            tooltip=[
               alt.Tooltip('key:N', title='Dataset'),
               alt.Tooltip('bin_start:Q', title='Bin Start'),
               alt.Tooltip('bin_end:Q', title='Bin End'),
               alt.Tooltip('count:Q', title='Count'),
            ]
        )

    def merge_charts(self, charts: list[alt.Chart]) -> alt.Chart:
        return alt.layer(*charts).resolve_scale(y='shared')


class HistogramConfigBuilder(PlotConfigBuilder):
    def make_subparser(self, parser: argparse.ArgumentParser) -> argparse.ArgumentParser:
        parser.add_argument('--field', type=str,
                            help='Field to plot', required=True)
        parser.add_argument('--field-name', type=str,
                            help='Display name of the field', required=True)
        return parser

    def make_config(self, args: argparse.Namespace) -> HistogramConfig:
        return HistogramConfig(
            field=args.field,
            field_name=args.field_name
        )
