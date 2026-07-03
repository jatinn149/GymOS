'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { createClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Activity, Mail, Globe, ArrowRight, AlertCircle, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export default function LoginPage() {
  const [mode, setPhase] = useState<'options' | 'email'>('options')
  const [authType, setAuthType] = useState<'login' | 'signup'>('login')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  
  const supabase = createClient()

  const handleGoogleLogin = async () => {
    setIsLoading(true)
    setErrorMsg(null)
    console.log('[Auth] Initiating Google OAuth...')
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      })
      if (error) throw error
      console.log('[Auth] Google OAuth success signal sent.')
    } catch (error: any) {
      console.error('[Auth] Google error:', error)
      setErrorMsg(error.message)
      setIsLoading(false)
    }
  }

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setErrorMsg(null)
    console.log(`[Auth] Initiating Email ${authType}...`)
    
    try {
      if (authType === 'signup') {
        const { error } = await supabase.auth.signUp({ 
          email, 
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` }
        })
        if (error) throw error
        console.log('[Auth] Signup success. Verification pending.')
        setErrorMsg('Check your email for verification link.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        console.log('[Auth] Login success. Redirecting...')
        window.location.href = '/dashboard'
      }
    } catch (error: any) {
      console.error('[Auth] Email error:', error)
      setErrorMsg(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-matte-black flex items-center justify-center p-6 relative overflow-hidden">
      {/* Cinematic Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[800px] h-[800px] bg-forest-green/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-emerald-green/5 rounded-full blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="glass p-6 md:p-10 rounded-3xl md:rounded-[2.5rem] border-white/10 premium-shadow">
          <div className="flex flex-col items-center text-center mb-10">
            <Link href="/" className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-6 border border-white/10 group hover:border-forest-green transition-colors">
              <Activity className="w-8 h-8 text-emerald-green glow-green group-hover:scale-110 transition-transform" />
            </Link>
            <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Welcome to GymOS</h1>
            <p className="text-muted-foreground font-medium">The future of performance intelligence.</p>
          </div>

          <AnimatePresence mode="wait">
            {mode === 'options' ? (
              <motion.div
                key="options"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-4"
              >
                <Button
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="w-full h-14 rounded-2xl bg-white text-black hover:bg-white/90 font-bold text-lg flex items-center gap-3 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Globe className="w-6 h-6" />
                  Continue with Google
                </Button>

                <Button
                  onClick={() => setPhase('email')}
                  variant="outline"
                  className="w-full h-14 rounded-2xl border-white/10 bg-white/5 text-white hover:bg-white/10 font-bold text-lg flex items-center gap-3 transition-all"
                >
                  <Mail className="w-6 h-6" />
                  Continue with Email
                </Button>
              </motion.div>
            ) : (
              <motion.form
                key="email"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleEmailAuth}
                className="space-y-4"
              >
                <button 
                  type="button"
                  onClick={() => setPhase('options')}
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-white transition-colors mb-6 font-bold uppercase tracking-widest"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>

                <div className="space-y-4">
                  <Input 
                    placeholder="Email address" 
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-14 bg-white/5 border-white/10 rounded-xl px-4 text-lg focus:border-forest-green"
                  />
                  <Input 
                    placeholder="Password" 
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-14 bg-white/5 border-white/10 rounded-xl px-4 text-lg focus:border-forest-green"
                  />
                </div>

                <Button
                  disabled={isLoading}
                  className="w-full h-14 rounded-2xl bg-forest-green hover:bg-emerald-green text-white font-bold text-lg mt-6 shadow-[0_0_20px_rgba(15,107,62,0.3)]"
                >
                  {isLoading ? 'Processing...' : authType === 'login' ? 'Sign In' : 'Create Account'}
                </Button>

                <div className="text-center mt-6">
                  <button
                    type="button"
                    onClick={() => setAuthType(authType === 'login' ? 'signup' : 'login')}
                    className="text-sm text-muted-foreground hover:text-emerald-green transition-colors font-medium"
                  >
                    {authType === 'login' ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {errorMsg && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 p-4 bg-destructive/10 border border-destructive/20 rounded-xl flex items-start gap-3 text-left"
            >
              <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <p className="text-sm text-destructive font-medium">{errorMsg}</p>
            </motion.div>
          )}
        </div>

        <p className="text-center mt-10 text-sm text-white/20 font-medium tracking-wide">
          By continuing, you agree to the <span className="underline cursor-pointer hover:text-white/40">Terms of Service</span>
        </p>
      </motion.div>
    </div>
  )
}
