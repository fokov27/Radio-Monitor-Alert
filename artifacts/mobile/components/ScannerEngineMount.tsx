/**
 * Invisible component that mounts the scanner engine hook.
 * Lives inside all required providers so hooks can access context.
 */
import { useScannerEngine } from "@/hooks/useScannerEngine";

export function ScannerEngineMount() {
  useScannerEngine();
  return null;
}
