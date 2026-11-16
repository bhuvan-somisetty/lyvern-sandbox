"""Sample module used to test the reviewer."""
import subprocess


def run(cmd, items=None):
    subprocess.call(cmd, shell=False)
    return items


def total(values):
    return sum(values)
