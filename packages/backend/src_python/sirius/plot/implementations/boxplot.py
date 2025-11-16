import argparse
from dataclasses import dataclass
import altair as alt
from plot.plot import Dataset, Plot, PlotConfig
from plotconfigbuilder import PlotConfigBuilder


@dataclass
class BoxplotConfig(PlotConfig):
    pass


class Boxplot(Plot):
    config: BoxplotConfig

    def name(self) -> str:
        return "boxplot"

    def get_config_builder(self) -> PlotConfigBuilder:
        return BoxplotConfigBuilder()

    def generate_data(self, data: list[Dataset], config: BoxplotConfig) -> list[dict]:
        self.config = config
        values = []

        for dataset in data:
            group_data = dataset.data[config.field]
            group_data = group_data.dropna()

            q1 = group_data.quantile(0.25)
            q3 = group_data.quantile(0.75)
            iqr = q3 - q1
            border_lower = q1 - 1.5 * iqr
            border_upper = q3 + 1.5 * iqr
            outliers = group_data[
                (group_data < border_lower) | (
                    group_data > border_upper)
            ]

            # Only show the whiskers up to a point that has actually been encountered
            min_in_lower = group_data[group_data >= border_lower].min()
            max_in_upper = group_data[group_data <= border_upper].max()

            values.append({
                "key": dataset.name,
                "lower": float(min_in_lower),
                "q1": float(q1),
                "median": float(group_data.quantile(0.5)),
                "q3": float(q3),
                "upper": float(max_in_upper),
                "outliers": list(outliers)
            })

        return [{"values": values}]

    def define_plot(self, chart: alt.Chart) -> alt.Chart:
        # Base chart
        base = chart.encode(
            y=alt.Y('key:N', title=None)
        )

        # Rule for lower and upper
        rule = base.mark_rule().encode(
            x=alt.X('lower:Q', scale=alt.Scale(zero=False),
                    title=self.config.field_name),
            x2='upper:Q',
            tooltip=[
                alt.Tooltip('key:N', title='Dataset'),
                alt.Tooltip('lower:Q', title='Lower'),
                alt.Tooltip('upper:Q', title='Upper')
            ]
        )

        # Bar for IQR
        # bar_color = alt.Color(f'{self.config.group_by_field}:N', legend=None) if self.config.group_by_field is not None else alt.Color()
        bar = base.mark_bar(size=14).encode(
            x='q1:Q',
            x2='q3:Q',
            color=alt.Color('key:N', legend=None),
            tooltip=[
                alt.Tooltip('key:N', title='Dataset'),
                alt.Tooltip('q1:Q', title='Q1'),
                alt.Tooltip('q3:Q', title='Q3')
            ]
        )

        # Tick for median
        tick = base.mark_tick(color='white', size=14).encode(
            x='median:Q',
            tooltip=[
                alt.Tooltip('key:N', title='Dataset'),
                alt.Tooltip('median:Q', title='Median')
            ]
        )

        points = base.transform_flatten(['outliers']).mark_point(style='boxplot-outliers').encode(
            x='outliers:Q',
            tooltip=[
                alt.Tooltip('key:N', title='Dataset'),
                alt.Tooltip('outliers:Q', title='Outlier')
            ]
        )

        # Combine layers
        chart = alt.layer(rule, bar, tick, points)

        return chart


class BoxplotConfigBuilder(PlotConfigBuilder):
    def make_subparser(self, parser: argparse.ArgumentParser) -> argparse.ArgumentParser:
        parser.add_argument('--field', type=str,
                            help='Field to plot', required=True)
        parser.add_argument('--field-name', type=str,
                            help='Display name of the field', required=True)
        return parser

    def make_config(self, args: argparse.Namespace) -> BoxplotConfig:
        return BoxplotConfig(
            field=args.field,
            field_name=args.field_name
        )
