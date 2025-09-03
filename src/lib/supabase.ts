import { createClient } from '@supabase/supabase-js'
import { createServerClient as createServerSupabaseClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseKey)

// Server-side client for API routes
export function createServerClient(cookieStore: any, options?: { serviceRole?: boolean }) {
  const key = options?.serviceRole 
    ? process.env.SUPABASE_SERVICE_ROLE_KEY! 
    : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return createServerSupabaseClient(
    supabaseUrl,
    key,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet: any) {
          try {
            cookiesToSet.forEach(({ name, value, options }: any) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Ignore if we can't set cookies (like in API routes)
          }
        },
      },
    }
  )
}

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          created_at?: string
          updated_at?: string
        }
      }
      calculators: {
        Row: {
          id: string
          title: string
          description: string | null
          prompt: string
          input_fields: any
          logic: string
          outputs: any
          creator_id: string | null
          is_public: boolean
          usage_count: number
          created_at: string
          updated_at: string
          tags: string[] | null
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          prompt: string
          input_fields: any
          logic: string
          outputs: any
          creator_id?: string | null
          is_public?: boolean
          usage_count?: number
          created_at?: string
          updated_at?: string
          tags?: string[] | null
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          prompt?: string
          input_fields?: any
          logic?: string
          outputs?: any
          creator_id?: string | null
          is_public?: boolean
          usage_count?: number
          created_at?: string
          updated_at?: string
          tags?: string[] | null
        }
      }
      saved_calculators: {
        Row: {
          id: string
          user_id: string
          calculator_id: string
          input_values: any
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          calculator_id: string
          input_values: any
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          calculator_id?: string
          input_values?: any
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}