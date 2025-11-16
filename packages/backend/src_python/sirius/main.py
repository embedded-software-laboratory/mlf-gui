# Load all plot implementations,
# so they can be found by reflection
from plot.implementations import *

import plot.plot as plot
from cli import cli
import numpy as np
import pandas as pd
import altair as alt


def make_chart(dataset, args) -> alt.Chart:
    chart = alt.Chart(dataset)
    if args.title:
        chart = chart.properties(title=args.title)
    return chart


if __name__ == '__main__':
    args = cli.parse_args()

    plt = plot.Plot.get_plot(args.plot)
    config = plt.get_config_builder().make_config(args)

    all_data = []

    for dataset in args.dataset:
        # Try to take the name from the tab-separated dataset string
        dataset_name = None
        if "\t" in dataset:
            dataset = dataset.split("\t")
            dataset_name = dataset[1]
            dataset = dataset[0]

        data_type = dataset.split('.')[-1]
        if data_type == 'json':
            data = pd.read_json(dataset)
        elif data_type == 'csv':
            data = pd.read_csv(dataset)
        elif data_type == 'npy':
            with open(dataset + ".vars", 'r') as f:
                columns = f.read().split(" ")

            data_np = np.load(dataset, mmap_mode="r+")
            data = pd.DataFrame(data_np, columns=columns)
        else:
            raise ValueError(f"Unknown data type: {data_type}")
        data = data.replace(-100000, pd.NA)

        if dataset_name is None:
            dataset_name = ".".join(dataset.split('.')[0:-1])
            dataset_name = dataset_name.split('/')[-1]

        datasets = [(dataset_name, data)]
        if args.split_ards:
            # Diagnoses are on a separate row, so we need to group by patient_id
            positive_patient_ids = data[data['ards'] == 1]['patient_id']
            negative_patient_ids = data[data['ards'] == 0]['patient_id']
            ards_data = data[data['patient_id'].isin(positive_patient_ids)]
            non_ards_data = data[data['patient_id'].isin(negative_patient_ids)]

            datasets = [
                ("ARDS positive", ards_data),
                ("ARDS negative", non_ards_data)
            ]

        for dataset_name, data in datasets:
            data = plot.Dataset(dataset_name, data)
            all_data.append(data)

    data = plt.generate_data(all_data, config)
    if len(data) == 1:
        chart = make_chart(data[0], args)
        rendered = plt.define_plot(chart)
    else:
        charts = [make_chart(d, args) for d in data]
        all_rendered = [plt.define_plot(c) for c in charts]
        rendered = plt.merge_charts(all_rendered)

    indent = 2 if args.pretty else None
    out = rendered.to_json(indent=indent)
    print(out)
