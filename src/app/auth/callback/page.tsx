import { redirect } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default async function AuthCallback({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const code = params.code as string
  
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (error) {
      console.error('Error exchanging code for session:', error)
      redirect('/?error=auth_error')
    }
  }
  
  // Redirect to home page after successful authentication
  redirect('/')
}