import type { AppRole, ProfileRow } from "@/types/database";

export type { AppRole };
export type Profile = ProfileRow;

export type NavigationItem = {
  href: string;
  label: string;
};

export type ActionState = {
  error?: string;
  success?: string;
};
