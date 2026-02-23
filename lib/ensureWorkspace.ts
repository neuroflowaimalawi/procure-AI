import { supabase } from "@/lib/supabaseClient";

export async function ensureWorkspace(): Promise<string> {
  const { data: auth, error: authErr } = await supabase.auth.getUser();
  if (authErr) throw authErr;

  const user = auth?.user;
  if (!user) throw new Error("Not logged in");

  // 1) Do I already have a workspace membership? (choose first if multiple)
  const { data: memberships, error: memErr } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1);

  if (memErr) throw memErr;

  if (memberships && memberships.length > 0 && memberships[0]?.workspace_id) {
    return memberships[0].workspace_id as string;
  }

  // 2) Create a new workspace for this user
  const orgName = user.email ? user.email.split("@")[0] : "My Workspace";

  const { data: ws, error: wsErr } = await supabase
    .from("workspaces")
    .insert({ name: orgName, owner_user_id: user.id })
    .select("id")
    .single();

  if (wsErr) throw wsErr;

  // 3) Create membership row (owner)
  const { error: insMemErr } = await supabase
    .from("workspace_members")
    .insert({ workspace_id: ws.id, user_id: user.id, role: "owner" });

  if (insMemErr) throw insMemErr;

  return ws.id as string;
}