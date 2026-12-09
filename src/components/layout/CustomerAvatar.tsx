import React from "react";

const AVATAR_THEMES = [
  { bg: "bg-[#E7ECEF]", ring: "ring-[#D5DDE3]", text: "text-[#274056]" },
  { bg: "bg-[#EAE6E1]", ring: "ring-[#DDD6CD]", text: "text-[#4D3B2C]" },
  { bg: "bg-[#E4ECE8]", ring: "ring-[#CFE0D7]", text: "text-[#234C38]" },
  { bg: "bg-[#ECE7F2]", ring: "ring-[#DCD3E8]", text: "text-[#423061]" },
  { bg: "bg-[#F3E7E4]", ring: "ring-[#E6D1CC]", text: "text-[#633229]" },
  { bg: "bg-[#E4EBF5]", ring: "ring-[#CFDBEC]", text: "text-[#2B466D]" },
];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) {
    h = (h * 31 + name.charCodeAt(i)) % 997;
  }
  return h;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function CustomerAvatar({
  name,
  size = "sm",
}: {
  name: string;
  size?: "sm" | "md";
}) {
  const theme = AVATAR_THEMES[hashName(name) % AVATAR_THEMES.length];
  const dims = size === "md" ? "w-9 h-9 text-xs" : "w-7 h-7 text-[11px]";

  return (
    <span
      className={`${dims} ${theme.bg} ${theme.text} ring-1 ${theme.ring} rounded-full inline-flex items-center justify-center font-semibold shrink-0 select-none`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}
