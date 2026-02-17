import { z } from "zod"

//===== Asset Schemas =====
export const createAssetSchema = z.object({
    name: z
        .string()
        .min(3, "Name must be at least 3 characters")
        .max(100, "Name must be at most 100 characters"),
    type: z.enum(["sensor", "server", "gpu", "dataset", "other"]),
    status: z
        .enum(["available", "in_use", "maintenance", "retired"])
        .default("available"),
    description: z.string().max(500).optional(),
    location: z.string().max(100).optional(),
    purchase_date: z.string().optional(), // ISO date string
    department_id: z.string().uuid("Invalid department ID"),
})

// TypeScript type generated FROM the Zod schema
export type CreateAssetInput = z.infer<typeof createAssetSchema>

// ===== Maintenance Log Schemas =====
export const createMaintenanceLogSchema = z.object({
    asset_id: z.string().uuid("Invalid asset ID"),
    description: z
        .string()
        .min(5, "Description must be at least 5 characters")
        .max(1000),
    scheduled_date: z.string().optional(),
    completed_date: z.string().optional(),
})

export type CreateMaintenanceLogInput = z.infer<
    typeof createMaintenanceLogSchema
>