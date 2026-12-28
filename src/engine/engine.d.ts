import type { createBridge } from "./bridge";
export function mount(bridge: ReturnType<typeof createBridge>): { toast: (text: string) => void };
