# Banker's Algorithm Simulator

An interactive web simulator for the **Banker's Algorithm**, the classic
deadlock-avoidance algorithm from operating systems. Built as a university
Operating Systems project by Khaled Ahmed Adam (Misr University for Science
and Technology).

## What it does

- Configure the number of processes (1–10) and resource types (1–5), then
  initialize a random system state.
- Edit the **Maximum**, **Allocation**, and **Available** matrices directly;
  **Need** (`Maximum − Allocation`) is calculated automatically.
- Run the safety algorithm to check whether the system is in a **safe state**
  and see a safe execution sequence (e.g. `P1 → P3 → P0 → P2`).
- Submit a resource request for a process. The request is granted only if:
  1. it does not exceed the process's remaining need,
  2. enough resources are available, and
  3. the resulting state is still safe (the algorithm "pretends" to allocate,
     re-runs the safety check, and rolls back if the state would be unsafe).
- Includes a short in-app explanation of how the algorithm works.

## Tech stack

- React 19 + TypeScript
- Vite 7 (with `vite-plugin-singlefile`)
- Tailwind CSS 4

## Run locally

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (usually http://localhost:5173).

## Build

```bash
npm run build
```

## How the safety check works

The core logic lives in `src/App.tsx` (`checkSafety`):

1. `Work` starts as a copy of `Available`; every process starts unfinished.
2. Repeatedly find an unfinished process whose `Need ≤ Work`, let it
   "finish", and add its `Allocation` back to `Work`.
3. If all processes finish, the state is safe and the order they finished in
   is a safe sequence. Otherwise the state is unsafe (deadlock is possible).
