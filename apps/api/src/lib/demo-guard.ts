/** Demo uçları yalnızca DEMO_MODE=true ve NODE_ENV !== "production" iken açıktır; aksi halde 404. */
export function isDemoEnabled(opts: { demoMode: boolean; nodeEnv: string }): boolean {
  return opts.demoMode && opts.nodeEnv !== "production";
}
