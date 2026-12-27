import { useEffect } from "react";
import { holdReload } from "./storage-sync";

/** Synken väntar med att ladda om appen medan `active` är sant (ett pass pågår eller gås igenom). */
export function useHoldReload(active: boolean): void {
  useEffect(() => (active ? holdReload() : undefined), [active]);
}
