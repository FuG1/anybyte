export const contactNetworks = [
  { value: "telegram", label: "ТГ" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "vk", label: "VK" },
  { value: "discord", label: "Discord" },
  { value: "email", label: "Email" },
  { value: "website", label: "Сайт" },
  { value: "github", label: "GitHub" },
] as const;

export type ContactNetwork = (typeof contactNetworks)[number]["value"];

export function parseContacts(raw: string) {
  const separator = raw.indexOf("|");
  if (separator > 0) {
    const network = raw.slice(0, separator) as ContactNetwork;
    if (contactNetworks.some((item) => item.value === network))
      return { network, value: raw.slice(separator + 1) };
  }
  return {
    network: raw.trim().startsWith("@") ? ("telegram" as const) : "",
    value: raw,
  };
}

export function formatContacts(value: string) {
  return value.trim();
}

export function detectContactNetwork(raw: string): ContactNetwork | "" {
  return raw.trim() ? "telegram" : "";
}

export function contactNetworkLabel(network: string) {
  return (
    contactNetworks.find((item) => item.value === network)?.label || "Контакт"
  );
}
