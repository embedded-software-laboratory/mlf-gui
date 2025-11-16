import argparse
import plot.plot as plot

cli = argparse.ArgumentParser(description='Sirius CLI')
cli.add_argument('--dataset', '-d', action='append', help='Path to dataset')
cli.add_argument('--pretty', '-p', action='store_true',
                 help='Pretty print JSON output')
cli.add_argument('--split-ards', action='store_true',
                 help='Split into seoarate ARDS and non-ARDS datasets')
cli.add_argument('--title', type=str, help='Title for the plot')

subparsers = cli.add_subparsers(
    help='What kind of plot to generate', dest='plot', required=True)
for plt in plot.Plot.get_plots():
    subparser = subparsers.add_parser(plt.name())
    plt.get_config_builder().make_subparser(subparser)


# Next steps:
# - fix circular import,
# - auto-add per-plot subparsers to CLI,
# - implement other plot types,
# - integrate into frontend (including light/dark theming & interactivity)
