"use server"
// ↑ This magic string tells Next.js: "This code runs ONLY on the server, never in the browser"
// It's like a Django view — the browser never sees this code

import { createClient } from "@/lib/supabase/server"
import { createAssetSchema } from "@/lib/schemas"
import { revalidatePath } from "next/cache"
import { logAction } from "@/lib/actions/audit"

type ActionResult = {
    success: boolean
    error?: string | Record<string, string[]>
    data?: unknown
}

export async function createAsset(formData: FormData): Promise<ActionResult> {
    // Step 1: Extract from data
    // FormData is like a dictionary of form fields
    const rawData = {
        name: formData.get("name"),
        type: formData.get("type"),
        status: formData.get("status") || "available",
        description: formData.get("description"),
        location: formData.get("location"),
        purchase_date: formData.get("purchase_date"),
        department_id: formData.get("department_id"),
    }

    // Step 2: Validate using Zod
    const validated = createAssetSchema.safeParse(rawData)

    if (!validated.success) {
        // Return field-level errors 
        return {
            success: false,
            error: validated.error.flatten().fieldErrors,
        }
    }

    // Steps 3: Get the current user
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return { success: false, error: "You must be logged in" }
    }

    // Step 4: Insert into database
    const { data, error } = await supabase
        .from("assets")
        .insert({
            ...validated.data,
            owner_id: user.id,
        })
        .select() // Return the created row
        .single() // Expect exactly one row

    if (error) {
        return { success: false, error: error.message }
    }

    await logAction("created", "assets", data.id, undefined, data)

    // Step 5: Tell Next.js to refresh the page data
    revalidatePath("/dashboard")

    return { success: true, data }
}

export async function deleteAsset(assetId: string): Promise<ActionResult> {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return { success: false, error: "You must be logged in" }
    }

    const { error } = await supabase.from("assets").delete().eq("id", assetId)

    if (error) {
        return { success: false, error: error.message }
    }

    await logAction("deleted", "assets", assetId)

    revalidatePath("/dashboard")
    return { success: true }
}

export async function updateAssetStatus(
    assetId: string,
    newStatus: string
): Promise<ActionResult> {
    const supabase = await createClient()

    const { error } = await supabase
        .from("assets")
        .update({ status: newStatus, update_at: new Date().toISOString() })
        .eq("id", assetId)

    if (error) {
        return { success: false, error: error.message }
    }

    await logAction("updated", "assets", assetId, undefined, { status: newStatus })

    revalidatePath("/dashboard")
    return { success: true }
}