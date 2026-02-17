"use server"

import { createClient } from "@/lib/supabase/server"

export async function logAction(
    action: "created" | "updated" | "deleted" | "viewed",
    tableName: string,
    recordId: string,
    oldValues?: Record<string, unknown>,
    newValues?: Record<string, unknown>
) {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) return // Can't log without a user

    // This insert is protected by RLS Policy 16:
    // auth.uid() must equal user_id
    await supabase.from("audit_logs").insert({
        user_id: user.id,
        action,
        table_name: tableName,
        record_id: recordId,
        old_values: oldValues ?? null,
        new_values: newValues ?? null,
    })
}