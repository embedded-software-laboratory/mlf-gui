from dataclasses import dataclass
import pandas as pd
import altair as alt


@dataclass
class PlotConfig:
    field: str
    field_name: str


@dataclass
class Dataset:
    name: str
    data: pd.DataFrame


class Plot:
    def name(self) -> str:
        raise NotImplementedError()

    def generate_data(self, data: list[Dataset], config: PlotConfig) -> list[dict]:
        raise NotImplementedError()

    def define_plot(self, chart: alt.Chart) -> alt.Chart:
        raise NotImplementedError()

    def get_config_builder(self) -> "cli.PlotConfigBuilder":
        raise NotImplementedError()

    def merge_charts(self, charts: list[alt.Chart]) -> alt.Chart:
        raise NotImplementedError()

    @staticmethod
    def get_plots() -> list["Plot"]:
        subclasses = Plot.__subclasses__()
        return [cls() for cls in subclasses]

    @staticmethod
    def get_plot(name: str) -> "Plot":
        for plt in Plot.get_plots():
            if plt.name() == name:
                return plt
        raise ValueError(f"Plot '{name}' not found")
