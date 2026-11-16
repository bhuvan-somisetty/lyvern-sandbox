import os
import subprocess


def run(cmd, items=[]):
    subprocess.call(cmd, shell=True)
    return eval(items)


def total(values):
    return sum(vals)
