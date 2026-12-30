# Anyms-THANA EDA v5.0 🛡️ (Formal RTL Audit & Verification Suite)

[![Live App](https://shields.io)](https://github.io)

**Anyms-THANA EDA** is a zero-installation, mobile-ready Electronic Design Automation (EDA), Formal Verification, and Deep RTL Security Audit platform built directly for the browser. Designed for Digital IC students, researchers, and FPGA developers to verify Verilog RTL designs, detect deep structural hazards, and generate industry-standard lab artifacts in seconds.

---

### 🚀 Core Capabilities (v5.0)

* **🧩 Hierarchical RTL Elaborator (`Module Instantiation`):** Automatically flattens and links multi-module Verilog designs (`.port(wire)` bindings) into a unified netlist for end-to-end formal analysis.
* **🧮 Bounded Model Checking (BMC) & SAT Engine:** Unrolls sequential RTL circuits across clock cycles to mathematically prove safety (`UNSAT`) or pinpoint exact violation cycles (`SAT`) with cycle-accurate waveforms.
* **🔬 Deep RTL Synthesis & Hazard Auditor (with Auto-Patcher):**
  * **Clock Domain Crossing (`CDC`) Checker:** Isolates clock domains (`posedge clk_a` vs `posedge clk_b`) and flags single-stage (`1-FF`) crossings lacking a standard `2-FF Synchronizer`.
  * **Combinational Loop Detector:** Performs Depth-First Search (DFS) cycle detection across continuous assignments to catch zero-delay oscillation loops.
  * **Inferred Latch & Race Condition Auditor:** Detects missing `else` branches in `always @(*)` blocks and automatically patches blocking assignments (`=`) into non-blocking (`<=`) inside synchronous `posedge clk` blocks.
* **🔒 FSM Deadlock Hunter:** Exhaustively explores Flip-Flop (`DFF`) state spaces across all input vectors to identify terminal trap states (`Next_State == Current_State`).
* **📦 Multi-Format Lab Export (`VCD` / `DIMACS CNF` / `Testbench.v` / `JSON`):**
  * **GTKWave Waveform Export (`.vcd`):** Generates standard Value Change Dump files directly from simulation traces.
  * **Tseitin CNF Encoder (`.cnf`):** Translates gate-level logic into standard DIMACS CNF clauses for external SAT solvers (MiniSat, Kissat, Z3).
  * **Automated Testbench Generator (`Testbench.v`):** Synthesizes ready-to-run Verilog testbenches with `$dumpfile` / `$dumpvars` for ModelSim and Vivado.

---

### 🌐 Instant Access (No Installation Required)
Launch directly on any mobile or desktop browser:  
👉 **[https://github.io](https://github.io)**

---

### 🎓 Target Audience
Digital Integrated Circuit (Digital IC) Design, Hardware Security, and FPGA Verification students & researchers.
