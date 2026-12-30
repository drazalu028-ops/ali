# Anyms-THANA EDA v4.5 🛡️ (E-JUST Digital IC Edition)

[![Live Demo](https://shields.io)](https://github.io)

A lightweight, zero-setup, browser-based Electronic Design Automation (EDA), Formal Verification, and Deep RTL Audit platform designed for Digital IC students and researchers. Engineered to run natively on mobile and desktop browsers without external server dependencies.

---

### 🚀 Key Capabilities

* **🧮 Bounded Model Checking (BMC) & SAT Engine:** Unrolls sequential RTL designs across clock cycles to mathematically prove safety (`UNSAT`) or pinpoint exact violation cycles (`SAT`) with cycle-accurate waveforms.
* **🔬 Deep RTL Synthesis & Hazard Auditor:** Automatically detects **Combinational Loops** (via DFS cycle detection), **Inferred Latches** in `always @(*)` blocks, and **Blocking Race Conditions (`=`)** inside synchronous `posedge clk` blocks.
* **🔒 FSM Deadlock Hunter:** Exhaustively traverses Flip-Flop (`DFF`) state spaces across all input combinations to expose terminal trap states (`Next_State == Current_State`).
* **🎯 Custom Property Checker (SVA-Lite):** Verifies forbidden boolean assertions directly against the RTL netlist.
* **⚡ Automated Lab Testbench Generator (`Testbench.v`):** Parses module ports (`clk`, `rst`, multi-bit inputs/outputs) to synthesize simulation-ready Verilog testbenches with `$dumpfile` / `$dumpvars` for **ModelSim**, **Vivado**, and **GTKWave**.
* **📈 Real-Time Waveform & Netlist Topology Visualizer:** Renders cycle-accurate signal transitions (highlighting breaches in crimson) alongside gate-level structural graphs and JSON audit exports.

---

### 🌐 Instant Access (Zero Installation)
Open directly on any mobile or desktop browser:  
👉 **[https://github.io](https://github.io)**

---

### 🎓 Built For
Digital Integrated Circuit (Digital IC) Design, Verification & Hardware Security students and researchers.
