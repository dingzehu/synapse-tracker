import { createClient } from "@/lib/supabase/server"

// Generics: T is a placeholder type - like Python's TypeVar
// fetchData<Asset>("assets") -> return Assets[]
// fetchData<User>("users") -> return User[]
export async function fetchData<T>(
    tableName: string,
    options?: {
        filters?: { column: string; value: string }[]
        orderBy?: { column: string; ascending?: boolean }
        limit?: number
    }
): Promise<T[]> {
    const supabase = await createClient()

    let query = supabase.from(tableName).select("*")

    // Apply filters
    if (options?.filters) {
        for (const { column, value } of options.filters) {
            query = query.eq(column, value)
        }
    }

    // Apply ordering
    if (options?.orderBy) {
        query = query.order(options.orderBy.column, {
            ascending: options.orderBy.ascending ?? false,
        })
    }

    // Apply limit 
    if (options?.limit) {
        query = query.limit(options.limit)
    }

    // Execute query
    const { data, error } = await query

    if (error) {
        throw new Error(`Failed to fetch from ${tableName}: ${error.message}`)
    }

    return (data as T[]) ?? []
}