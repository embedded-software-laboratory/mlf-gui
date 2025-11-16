# ba-baron

## Getting started
- Prerequisites:
    - [NodeJS](https://nodejs.org/en) and [PNPM](https://pnpm.io/) installed
    - [Python](https://www.python.org/) and [MicroMamba](https://mamba.readthedocs.io/en/latest/user_guide/micromamba.html) installed
- Install depedencies:
    - Run pnpm install in 05_Implementierung
    - Run the following in 05_Implementierung/packages/backend/mlp-framework:
    bash
micromamba create -q -n mlp_framework
micromamba activate mlp_framework
micromamba install --yes -f src/environment_hpc.yml -c conda-forge
    
- Launch the frontend & backend: run pnpm dev in 05_Implementierung
    - Make sure to have the mlp_framework-environment active