import { Send } from "lucide-react";
import type { ContactNetwork } from "./contacts";

export function ContactIcon({
  network,
  size = 21,
}: {
  network: ContactNetwork | "";
  size?: number;
}) {
  if (network === "telegram") return <Send size={size} />;
  return null;
}
