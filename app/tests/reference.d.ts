declare module '*/browser-spike/sim.mjs' {
  export function simulate(options: Record<string, unknown>): {
    us: number; fin: number[]; events: number; resend: number;
    st: { sent: number; rtx: number; trims: number; lost: number }; LOG: number[]; SEG: number[]; QL: number[];
  };
}
