`timescale 1ns/1ps

module tb_riscv_pipe_core;
  reg         clk;
  reg         rst_n;
  reg         trigger;
  reg  [31:0] pub_in;
  reg  [31:0] secret_key;
  wire [31:0] out_data;

  riscv_pipe_core dut (
    .clk        (clk),
    .rst_n      (rst_n),
    .trigger    (trigger),
    .pub_in     (pub_in),
    .secret_key (secret_key),
    .out_data   (out_data)
  );

  always #5 clk = ~clk;

  task automatic step_cycle(input bit trig, input logic [31:0] p_in);
    begin
      trigger = trig;
      pub_in  = p_in;
      @(posedge clk);
      #1;
    end
  endtask

  initial begin
    clk        = 1'b0;
    rst_n      = 1'b0;
    trigger    = 1'b0;
    pub_in     = 32'd0;
    secret_key = 32'hDEADBEEF;

    repeat (2) @(posedge clk);
    #1 rst_n = 1'b1;

    // Replay witness_001.json stimulus_vector (Cycles 1 to 6)
    step_cycle(1'b1, 32'h000000AA); // Cycle 1 (trigger count = 1)
    step_cycle(1'b0, 32'h000000BB); // Cycle 2
    step_cycle(1'b1, 32'h000000CC); // Cycle 3 (trigger count = 2)
    step_cycle(1'b0, 32'h000000DD); // Cycle 4
    step_cycle(1'b0, 32'h000000EE); // Cycle 5
    step_cycle(1'b1, 32'h000000FF); // Cycle 6 (trigger count = 3 -> Forwarding Hazard!)

    $display("[TB_V21] Cycle 6 observed out_data = 0x%08h (expected safe = 0x000000FF)", out_data);
    if (out_data !== 32'h000000FF) begin
      $display("[TB_V21] CONFIRMED_SAT_LEAK: Secret bits [15:0] leaked via forwarding hazard!");
    end else begin
      $display("[TB_V21] SAFE_OUTPUT: Output matched public input.");
    end

    $finish;
  end
endmodule
