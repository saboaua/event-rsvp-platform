import type { SupabaseClient } from "@supabase/supabase-js";

export type TeamRole = "owner" | "admin" | "checkin_staff";

export type TeamMember = {
  user_id: string;
  name: string;
  email: string | null;
  role: TeamRole;
  is_owner: boolean;
  added_at: string;
};

export const ROLE_INFO: Record<TeamRole, { label: string; can: string }> = {
  owner: { label: "Owner", can: "Everything, including the team" },
  admin: { label: "Admin", can: "Edit the event, guests and the guest list" },
  checkin_staff: { label: "Check-in staff", can: "See the guest list and check guests in" },
};

export const ASSIGNABLE_ROLES = ["admin", "checkin_staff"] as const;

export async function getTeam(supabase: SupabaseClient, eventId: string) {
  const { data, error } = await supabase.rpc("list_event_team", { p_event_id: eventId });
  return { team: (data ?? []) as TeamMember[], error };
}

/** Database error codes from add_event_member, in words. */
export function describeTeamError(message: string) {
  if (message.includes("NO_ACCOUNT")) {
    return "No Gather account uses that email. Ask them to sign up first, then add them here.";
  }
  if (message.includes("ALREADY_MEMBER")) return "That person is already on the team. Change their role below.";
  if (message.includes("IS_OWNER")) return "That's you: you're the owner of this event.";
  if (message.includes("NOT_OWNER")) return "Only the event owner can add people to the team.";
  if (message.includes("INVALID_ROLE")) return "Choose Admin or Check-in staff.";
  return "Something went wrong adding that person. Please try again.";
}
