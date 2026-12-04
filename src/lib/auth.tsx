import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { getErrorMessage, supabase } from './supabase'
import { AuthContext, type Profile } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [ready, setReady] = useState(!supabase)
  const [profileError, setProfileError] = useState<string | null>(null)

  const loadProfile = useCallback(async (nextSession: Session | null) => {
    if (!supabase || !nextSession) {
      setProfile(null)
      setProfileError(null)
      setReady(true)
      return
    }

    setReady(false)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', nextSession.user.id)
        .maybeSingle()

      if (error) throw error
      setProfile(data as Profile | null)
      setProfileError(
        data ? null : 'Your account profile is not ready. Contact an administrator.',
      )
    } catch (reason) {
      setProfile(null)
      setProfileError(getErrorMessage(reason))
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client) return
    let active = true
    let request = 0

    const refresh = async (nextSession: Session | null) => {
      const requestId = ++request
      if (!active) return
      setSession(nextSession)
      setProfile(null)
      if (!nextSession) {
        setProfileError(null)
        setReady(true)
        return
      }

      setReady(false)
      try {
        const { data, error } = await client
          .from('profiles')
          .select('*')
          .eq('id', nextSession.user.id)
          .maybeSingle()
        if (!active || requestId !== request) return
        if (error) throw error
        setProfile(data as Profile | null)
        setProfileError(
          data ? null : 'Your account profile is not ready. Contact an administrator.',
        )
      } catch (reason) {
        if (!active || requestId !== request) return
        setProfile(null)
        setProfileError(getErrorMessage(reason))
      } finally {
        if (active && requestId === request) setReady(true)
      }
    }

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      void refresh(nextSession)
    })
    void client.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setProfileError(getErrorMessage(error))
          setReady(true)
          return
        }
        void refresh(data.session)
      })
      .catch((reason: unknown) => {
        if (!active) return
        setProfileError(getErrorMessage(reason))
        setReady(true)
      })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!supabase || profile?.account_status !== 'Active') return
    let active = true
    void supabase.rpc('record_login_activity').then(({ error }) => {
      if (active && error) console.error('Could not record login activity.', error)
    })
    return () => { active = false }
  }, [profile?.account_status, profile?.id])

  const value = useMemo(
    () => ({
      session,
      profile,
      ready,
      profileError,
      refreshProfile: () => loadProfile(session),
    }),
    [loadProfile, profile, profileError, ready, session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
