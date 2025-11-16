import argparse


class PlotConfigBuilder:
    def make_subparser(self, parser: argparse.ArgumentParser) -> argparse.ArgumentParser:
        raise NotImplementedError()

    def make_config(self, args: argparse.Namespace) -> "plot.PlotConfig":
        raise NotImplementedError()
