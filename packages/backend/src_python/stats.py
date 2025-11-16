import pandas as pd
import json
import sys

task = sys.argv[1]
name = sys.argv[2]
field = sys.argv[3]

if name.endswith(".npy"):
    header = None
    with open(name + ".vars", "rb") as f:
        header = f.read().decode("utf-8").split(" ")
    import numpy as np
    data = pd.DataFrame(
        np.load(name),
        columns=header)
else:
    data = pd.read_csv(name)

if "--ards" in sys.argv:
    positive_patient_ids = data[data["ards"] == 1]["patient_id"]
    data = data[data["patient_id"].isin(positive_patient_ids)]
elif "--non-ards" in sys.argv:
    negative_patient_ids = data[data["ards"] == 0]["patient_id"]
    data = data[data["patient_id"].isin(negative_patient_ids)]

if task == "stats":
    output = {}

    if data[field].count() == 0:
        raise ValueError("No data")

    stats = [
        ["mean", lambda x, _: x.mean()],
        ["median", lambda x, _: x.median()],
        ["std", lambda x, _: x.std()],
        ["count_absolute", lambda x, _: x.count()],
        ["count_relative", lambda x, data: x.count() / data.shape[0] * 100],
        ["min", lambda x, _: x.min()],
        ["max", lambda x, _: x.max()],
        ["iqr", lambda x, _: x.quantile(0.75) - x.quantile(0.25)]
    ]

    for id, stat_fn in stats:
        output[id] = float(stat_fn(data[field], data))

elif task == "plot":
    import matplotlib.pyplot as plt
    import io
    dark = sys.argv[4] == "true"
    plt.style.use("dark_background" if dark else "default")

    output = []

    plot_types = [
        ["boxplot", lambda x: x.plot.box(), "boxplot"],
        ["histogram", lambda x: x.plot.hist(), "histogram"],
    ]

    for kind, plot_fn, id in plot_types:
        plt.clf()
        plot_fn(data[field])
        svg_buffer = io.StringIO()
        plt.savefig(svg_buffer, format="svg")
        output.append({"kind": kind, "svg": svg_buffer.getvalue(), "id": id})
else:
    raise ValueError("Unknown task: " + task)

print(json.dumps(output))
