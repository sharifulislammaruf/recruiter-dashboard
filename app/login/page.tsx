'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/Button'
import { Mail, Lock, Eye, EyeOff, Loader2, Building2 } from 'lucide-react'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export default function LoginPage() {
  const { signIn, signInWithGoogle } = useAuth()
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: any) => {
    try {
      setLoading(true)
      setError('')
      setSuccessMessage('')
      
      const { data: sessionData, error } = await signIn(data.email, data.password)
      if (error) throw error
      
      if (sessionData?.session) {
        setSuccessMessage('Login successful! Redirecting...')
        setTimeout(() => {
          router.push('/dashboard')
        }, 1500)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to sign in')
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true)
      setError('')
      setSuccessMessage('')
      await signInWithGoogle()
    } catch (err: any) {
      setError(err.message || 'Failed to sign in with Google')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] p-3.5 rounded-2xl shadow-lg shadow-blue-500/20">
              <Building2 className="h-9 w-9 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-[#1a1a2e]">RecruitOS</h1>
          <p className="text-[#6b7280] text-sm mt-1.5">AI-powered recruitment platform</p>
          <p className="text-[#6b7280] text-sm mt-1.5">Sign in to your account to continue</p>
        </div>

        {/* Card - Softer white with subtle shadow */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-white/50 p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-[#374151] mb-1.5">
                Email Address
              </label>
              <div className="relative group">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#9ca3af] group-focus-within:text-[#2563eb] transition-colors" />
                <input
                  {...register('email')}
                  type="email"
                  className="w-full pl-11 pr-3.5 py-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563eb] focus:bg-white transition-all duration-200 text-[#1a1a2e] placeholder:text-[#94a3b8]"
                  placeholder="you@example.com"
                />
              </div>
              {errors.email && (
                <p className="text-sm text-[#ef4444] mt-1.5 flex items-center gap-1">
                  <span className="inline-block w-1 h-1 rounded-full bg-[#ef4444] mr-1"></span>
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-[#374151] mb-1.5">
                Password
              </label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#9ca3af] group-focus-within:text-[#2563eb] transition-colors" />
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  className="w-full pl-11 pr-12 py-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563eb] focus:bg-white transition-all duration-200 text-[#1a1a2e] placeholder:text-[#94a3b8]"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9ca3af] hover:text-[#6b7280] transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-4.5 w-4.5" />
                  ) : (
                    <Eye className="h-4.5 w-4.5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-sm text-[#ef4444] mt-1.5 flex items-center gap-1">
                  <span className="inline-block w-1 h-1 rounded-full bg-[#ef4444] mr-1"></span>
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Forgot Password */}
            <div className="flex items-center justify-end">
              <Link
                href="/forgot-password"
                className="text-sm font-medium text-[#2563eb] hover:text-[#1d4ed8] hover:underline transition-all"
              >
                Forgot password?
              </Link>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-[#fef2f2]/80 border border-[#fecaca]/80 text-[#dc2626] p-3.5 rounded-xl text-sm flex items-center gap-2.5 backdrop-blur-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-[#ef4444] flex-shrink-0"></div>
                {error}
              </div>
            )}

            {/* Success Message */}
            {successMessage && (
              <div className="bg-[#f0fdf4]/80 border border-[#bbf7d0]/80 text-[#16a34a] p-3.5 rounded-xl text-sm flex items-center gap-2.5 backdrop-blur-sm">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-[#22c55e] border-t-transparent flex-shrink-0"></div>
                {successMessage}
              </div>
            )}

            {/* Sign In Button */}
            <Button 
              type="submit" 
              className="w-full h-12 text-sm font-semibold bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] hover:from-[#1d4ed8] hover:to-[#1e40af] shadow-lg shadow-blue-500/25 hover:shadow-blue-500/35 transition-all duration-200 rounded-xl"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4.5 w-4.5 animate-spin mr-2.5" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>

            {/* Divider */}
            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#e2e8f0]/80"></div>
              </div>
              <div className="relative flex justify-center">
                <span className="px-4 bg-white text-xs font-medium text-[#9ca3af] uppercase tracking-wider">
                  Or continue with
                </span>
              </div>
            </div>

            {/* Google Button */}
            <Button
              type="button"
              variant="outline"
              className="w-full h-12 text-sm font-medium border-2 border-[#e2e8f0] hover:border-[#cbd5e1] hover:bg-[#f8fafc] transition-all duration-200 rounded-xl text-[#374151]"
              onClick={handleGoogleSignIn}
              disabled={loading}
            >
              <svg className="h-5 w-5 mr-2.5" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Continue with Google
            </Button>

            {/* Sign Up Link */}
            <p className="text-center text-sm text-[#6b7280] pt-1">
              Don't have an account?{' '}
              <Link href="/signup" className="font-semibold text-[#2563eb] hover:text-[#1d4ed8] hover:underline transition-all">
                Sign up
              </Link>
            </p>
          </form>
        </div>

        {/* Demo Credentials - Softer */}
        <div className="mt-6 p-4 bg-[#eff6ff]/60 backdrop-blur-sm rounded-xl border border-[#dbeafe]/60 shadow-sm">
          <div className="flex items-center gap-2 mb-2.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#2563eb]"></div>
            <p className="text-xs font-semibold text-[#2563eb] uppercase tracking-wider">Demo Credentials</p>
<p className="text-xs text-[#6b7280] mt-2.5 text-center">
  Use these credentials to explore RecruitOS
</p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-[#6b7280] text-xs font-medium">Email:</span>
              <code className="px-2.5 py-1 bg-white/80 border border-[#dbeafe]/60 rounded-lg text-[#1d4ed8] font-mono text-xs">
                mdsislammaruf@gmail.com
              </code>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#6b7280] text-xs font-medium">Password:</span>
              <code className="px-2.5 py-1 bg-white/80 border border-[#dbeafe]/60 rounded-lg text-[#1d4ed8] font-mono text-xs">
                12345678
              </code>
            </div>
          </div>
          <p className="text-xs text-[#6b7280] mt-2.5 text-center">
            Use these credentials to explore the dashboard
          </p>
        </div>

        {/* Footer - Softer */}
        <div className="mt-8">
          <div className="bg-white/50 backdrop-blur-sm rounded-xl border border-[#e2e8f0]/40 p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2 text-[#6b7280]">
                <span className="font-medium text-[#374151]">Demo Project</span>
                <span className="text-[#d1d5db]">|</span>
                <span className="text-[#6b7280]">Next.js + Supabase</span>
              </div>
              <div className="flex items-center gap-5">
                <a
                  href="mailto:mdsislammaruf@gmail.com"
                  className="text-[#6b7280] hover:text-[#2563eb] transition-all duration-200 flex items-center gap-1.5 text-xs font-medium"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  Email
                </a>
                <a
                  href="https://www.linkedin.com/in/sharifulislammaruf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#6b7280] hover:text-[#0077B5] transition-all duration-200 text-xs font-medium"
                >
                  LinkedIn
                </a>
                <a
                  href="https://github.com/sharifulislammaruf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#6b7280] hover:text-[#1a1a2e] transition-all duration-200 text-xs font-medium"
                >
                  GitHub
                </a>
              </div>
            </div>
          </div>
          
          {/* Copyright - Now clearly visible */}
          <p className="text-center text-xs text-[#6b7280] mt-4">
  © {new Date().getFullYear()} RecruitOS. All rights reserved.
</p>
        </div>
      </div>
    </div>
  )
}