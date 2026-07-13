import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import { verdictTone } from "../utils/formatters";

export function StatusIcon({ status }) {
  if (verdictTone(status) === "success") return <CheckCircle2 size={18} />;
  if (verdictTone(status) === "error") return <XCircle size={18} />;
  return <Clock3 size={18} />;
}
