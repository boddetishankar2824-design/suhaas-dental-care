export interface ChatActionLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: "assistant" | "user";
  text: string;
  timestamp: string;
  isError?: boolean;
  action?: ChatActionLink;
}

export const WELCOME_MESSAGE_TEXT =
  "Hello! 👋 Welcome to Suhaas Dental Care.\n\nI'm your virtual dental assistant. How can I help you today?";

export function formatTimeNow(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}
