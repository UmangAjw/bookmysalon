import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
from pathlib import Path

sns.set_theme(style="whitegrid")

def generate_pie_chart(data: pd.Series, title: str, filename: str, show_counts=True, size=(6, 6)):
    plt.figure(figsize=size)
    labels = data.index
    if show_counts:
        values = data.values
        plt.pie(values, labels=labels, autopct=lambda p: f"{int(p * sum(values) / 100)}", startangle=90, counterclock=False)
    else:
        data.plot.pie(autopct='%1.1f%%', startangle=90, counterclock=False)

    plt.title(title)
    plt.ylabel("")
    plt.tight_layout()
    Path(filename).parent.mkdir(parents=True, exist_ok=True)
    plt.savefig(filename)
    plt.close()



def generate_heatmap(df: pd.DataFrame, filename: str):
    pivot = df.groupby(["hour", "staff"]).size().unstack(fill_value=0)
    plt.figure(figsize=(7, 4))
    sns.heatmap(pivot, cmap="YlOrRd", annot=True, fmt="d")
    plt.title("Salon Busy Hours Heatmap")
    plt.tight_layout()
    Path(filename).parent.mkdir(parents=True, exist_ok=True)
    plt.savefig(filename)
    plt.close()
