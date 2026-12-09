import React from "react";

interface ChannelIconProps {
  channelName: string;
  size?: "sm" | "md";
}

export function ChannelIcon({ channelName, size = "md" }: ChannelIconProps) {
  const boxSize = size === "sm" ? "w-6 h-6 rounded-md" : "w-8 h-8 rounded-lg";
  const norm = channelName.toLowerCase();

  if (norm.includes("intercom")) {
    return (
      <div
        className={`${boxSize} border border-[#EAECEF] bg-white flex items-center justify-center shadow-[0_1px_1px_rgba(16,24,40,0.03)]`}
        aria-hidden="true"
      >
        <div className="w-[18px] h-[18px] rounded-[4px] bg-[#18181B] flex items-center justify-center">
          <svg
            viewBox="0 0 16 16"
            className="w-3 h-3 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="M4 4.5v4.5M6.6 3.5v6M9.4 3.5v6M12 4.5v4.5M4.5 11.5c1.8 1.2 5.2 1.2 7 0" />
          </svg>
        </div>
      </div>
    );
  }

  if (norm.includes("trustpilot")) {
    return (
      <div
        className={`${boxSize} border border-[#EAECEF] bg-white flex items-center justify-center shadow-[0_1px_1px_rgba(16,24,40,0.03)]`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 20 20" className="w-[18px] h-[18px]">
          <path
            d="M10 2.2l2.35 5.15 5.65.62-4.22 3.84 1.15 5.56L10 14.52l-4.93 2.85 1.15-5.56L2 7.97l5.65-.62L10 2.2z"
            fill="#00B67A"
          />
        </svg>
      </div>
    );
  }

  if (norm.includes("twitter") || norm === "x" || norm.startsWith("x ")) {
    return (
      <div
        className={`${boxSize} border border-[#EAECEF] bg-white flex items-center justify-center shadow-[0_1px_1px_rgba(16,24,40,0.03)]`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#111827]" fill="currentColor">
          <path d="M12.6 2h2.1L10.1 7.25 15.5 14h-4.25L7.9 9.7 4.1 14H2l4.9-5.6L1.7 2h4.35l3 3.95L12.6 2zm-.75 10.75h1.15L5.35 3.15H4.1l7.75 9.6z" />
        </svg>
      </div>
    );
  }

  if (norm.includes("app store")) {
    return (
      <div
        className={`${boxSize} border border-[#EAECEF] bg-white flex items-center justify-center shadow-[0_1px_1px_rgba(16,24,40,0.03)]`}
        aria-hidden="true"
      >
        <div className="w-[18px] h-[18px] rounded-[5px] bg-[#1D9BF0] flex items-center justify-center">
          <svg
            viewBox="0 0 16 16"
            className="w-3 h-3 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="M8 3.2L4.2 11M8 3.2l3.8 7.8M4.8 9.2h6.4" />
          </svg>
        </div>
      </div>
    );
  }

  if (norm.includes("email")) {
    return (
      <div
        className={`${boxSize} border border-[#EAECEF] bg-white flex items-center justify-center shadow-[0_1px_1px_rgba(16,24,40,0.03)]`}
        aria-hidden="true"
      >
        <div className="w-[18px] h-[18px] rounded-[4px] bg-[#4F46E5] flex items-center justify-center">
          <svg
            viewBox="0 0 16 16"
            className="w-3 h-3 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="2.5" y="4" width="11" height="8" rx="1.2" />
            <path d="M3 4.8l5 3.6 5-3.6" />
          </svg>
        </div>
      </div>
    );
  }

  // Survey (coral-orange document badge matching screenshot)
  return (
    <div
      className={`${boxSize} border border-[#EAECEF] bg-white flex items-center justify-center shadow-[0_1px_1px_rgba(16,24,40,0.03)]`}
      aria-hidden="true"
    >
      <div className="w-[18px] h-[18px] rounded-[4px] bg-[#EF5B38] flex items-center justify-center">
        <svg
          viewBox="0 0 16 16"
          className="w-3 h-3 text-white"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          <path d="M4.5 5.2h7M4.5 8h7M4.5 10.8h4.5" />
        </svg>
      </div>
    </div>
  );
}
