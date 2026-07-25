'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import {
  User,
  Bell,
  Shield,
  Key,
  Save,
  Lock,
  LogOut,
  Eye,
  EyeOff,
  Settings,
  CheckCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface UserProfile {
  id: string
  user_id: string
  full_name: string
  phone: string
  company: string
  location: string
  timezone: string
  email_notifications: boolean
  application_alerts: boolean
  interview_reminders: boolean
  followup_reminders: boolean
  system_alerts: boolean
}

export default function SettingsPage() {
  const { user, signOut } = useAuth()
  const supabase = createClient()
  
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // 👈 UPDATED: Profile state with default values
  const [profile, setProfile] = useState<UserProfile>({
    id: '',
    user_id: '',
    full_name: user?.user_metadata?.username || user?.email?.split('@')[0] || '',
    phone: '',
    company: '',
    location: '',
    timezone: 'EST (UTC-5)',
    email_notifications: true,
    application_alerts: true,
    interview_reminders: true,
    followup_reminders: true,
    system_alerts: false,
  })

  // Password state
  const [password, setPassword] = useState({
    current: '',
    new: '',
    confirm: '',
  })

  // 👈 UPDATED: Fetch user profile with default values
  useEffect(() => {
    fetchUserProfile()
  }, [user])

  const fetchUserProfile = async () => {
    if (!user) return

    try {
      setLoading(true)
      
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle()

      if (error) throw error

      if (data) {
        // Profile exists - use it
        setProfile({
          ...data,
          full_name: data.full_name || user?.user_metadata?.username || user?.email?.split('@')[0] || 'User',
        })
      } else {
        // 👈 DEFAULT VALUES if no profile exists
        setProfile({
          id: '',
          user_id: user.id || '',
          full_name: user?.user_metadata?.username || user?.email?.split('@')[0] || 'User',
          phone: '',
          company: '',
          location: '',
          timezone: 'EST (UTC-5)',
          email_notifications: true,
          application_alerts: true,
          interview_reminders: true,
          followup_reminders: true,
          system_alerts: false,
        })
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
      setErrorMessage('Failed to load profile data')
    } finally {
      setLoading(false)
    }
  }

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSuccessMessage('')
    setErrorMessage('')

    try {
      // Check if profile exists
      const { data: existing } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('user_id', user?.id)
        .maybeSingle()

      let error

      if (existing) {
        // Update existing profile
        const { error: updateError } = await supabase
          .from('user_profiles')
          .update({
            full_name: profile.full_name,
            phone: profile.phone,
            company: profile.company,
            location: profile.location,
            timezone: profile.timezone,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', user?.id)

        error = updateError
      } else {
        // Insert new profile
        const { error: insertError } = await supabase
          .from('user_profiles')
          .insert({
            user_id: user?.id,
            full_name: profile.full_name,
            phone: profile.phone,
            company: profile.company,
            location: profile.location,
            timezone: profile.timezone,
            email_notifications: profile.email_notifications,
            application_alerts: profile.application_alerts,
            interview_reminders: profile.interview_reminders,
            followup_reminders: profile.followup_reminders,
            system_alerts: profile.system_alerts,
          })

        error = insertError
      }

      if (error) throw error

      setSuccessMessage('Profile updated successfully!')
      setTimeout(() => setSuccessMessage(''), 3000)
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSuccessMessage('')
    setErrorMessage('')

    if (password.new !== password.confirm) {
      setErrorMessage('New passwords do not match!')
      setSaving(false)
      return
    }

    if (password.new.length < 6) {
      setErrorMessage('Password must be at least 6 characters!')
      setSaving(false)
      return
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: password.new
      })

      if (error) throw error

      setSuccessMessage('Password updated successfully!')
      setTimeout(() => setSuccessMessage(''), 3000)
      setPassword({ current: '', new: '', confirm: '' })
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to update password')
    } finally {
      setSaving(false)
    }
  }

  const handleNotificationUpdate = async () => {
    setSaving(true)
    setSuccessMessage('')
    setErrorMessage('')

    try {
      // Check if profile exists
      const { data: existing } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('user_id', user?.id)
        .maybeSingle()

      let error

      if (existing) {
        const { error: updateError } = await supabase
          .from('user_profiles')
          .update({
            email_notifications: profile.email_notifications,
            application_alerts: profile.application_alerts,
            interview_reminders: profile.interview_reminders,
            followup_reminders: profile.followup_reminders,
            system_alerts: profile.system_alerts,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', user?.id)

        error = updateError
      } else {
        const { error: insertError } = await supabase
          .from('user_profiles')
          .insert({
            user_id: user?.id,
            full_name: profile.full_name,
            phone: profile.phone,
            company: profile.company,
            location: profile.location,
            timezone: profile.timezone,
            email_notifications: profile.email_notifications,
            application_alerts: profile.application_alerts,
            interview_reminders: profile.interview_reminders,
            followup_reminders: profile.followup_reminders,
            system_alerts: profile.system_alerts,
          })

        error = insertError
      }

      if (error) throw error

      setSuccessMessage('Notification preferences updated!')
      setTimeout(() => setSuccessMessage(''), 3000)
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to update notifications')
    } finally {
      setSaving(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
  }

  const timezones = [
    'EST (UTC-5)',
    'CST (UTC-6)',
    'MST (UTC-7)',
    'PST (UTC-8)',
    'GMT (UTC+0)',
    'CET (UTC+1)',
    'IST (UTC+5:30)',
    'AEST (UTC+10)',
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#2563eb] border-t-transparent"></div>
          <p className="text-sm text-gray-500">Loading settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Settings className="h-6 w-6 text-[#2563eb]" />
            Settings
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Manage your account and preferences
          </p>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle className="h-4 w-4" />
          {successMessage}
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Section - Takes 2/3 */}
        <div className="lg:col-span-2 space-y-6">
          {/* Profile Settings */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-4">
              <User className="h-5 w-5 text-[#2563eb]" />
              Profile Information
            </h3>
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profile.full_name}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all bg-gray-50/50 text-gray-900"
                    placeholder="Your full name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
                    disabled
                  />
                  <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all bg-gray-50/50 text-gray-900"
                    placeholder="+1 234 567 890"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Company
                  </label>
                  <input
                    type="text"
                    value={profile.company}
                    onChange={(e) => setProfile({ ...profile, company: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all bg-gray-50/50 text-gray-900"
                    placeholder="Your company name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={profile.location}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all bg-gray-50/50 text-gray-900"
                    placeholder="City, State"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Timezone
                  </label>
                  <select
                    value={profile.timezone}
                    onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all bg-gray-50/50 text-gray-900"
                  >
                    {timezones.map((tz) => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </div>
              </div>
              <Button type="submit" disabled={saving} className="flex items-center gap-2">
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          </div>

          {/* Password Settings */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-4">
              <Lock className="h-5 w-5 text-[#2563eb]" />
              Change Password
            </h3>
            <form onSubmit={handlePasswordUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={password.current}
                    onChange={(e) => setPassword({ ...password, current: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all bg-gray-50/50 text-gray-900 pr-10"
                    placeholder="Enter current password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={password.new}
                    onChange={(e) => setPassword({ ...password, new: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all bg-gray-50/50 text-gray-900 pr-10"
                    placeholder="Enter new password"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={password.confirm}
                    onChange={(e) => setPassword({ ...password, confirm: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all bg-gray-50/50 text-gray-900 pr-10"
                    placeholder="Confirm new password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button type="submit" disabled={saving} className="flex items-center gap-2">
                <Key className="h-4 w-4" />
                {saving ? 'Updating...' : 'Update Password'}
              </Button>
            </form>
          </div>
        </div>

        {/* Right Sidebar - 1/3 */}
        <div className="space-y-6">
          {/* Account Summary */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="text-center">
              <div className="h-20 w-20 rounded-full bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] flex items-center justify-center mx-auto">
                <span className="text-3xl font-bold text-white">
                  {profile.full_name?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mt-3">{profile.full_name || 'User'}</h3>
              <p className="text-sm text-gray-500">{user?.email}</p>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Account Status</span>
                <span className="text-green-600 font-medium">Active</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Timezone</span>
                <span className="text-gray-700">{profile.timezone}</span>
              </div>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4">
              <Bell className="h-4 w-4 text-[#2563eb]" />
              Notifications
            </h3>
            <div className="space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm text-gray-700">Email Notifications</span>
                <input
                  type="checkbox"
                  checked={profile.email_notifications}
                  onChange={() => setProfile({ ...profile, email_notifications: !profile.email_notifications })}
                  className="w-4 h-4 text-[#2563eb] border-gray-300 rounded focus:ring-[#2563eb]"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm text-gray-700">Application Alerts</span>
                <input
                  type="checkbox"
                  checked={profile.application_alerts}
                  onChange={() => setProfile({ ...profile, application_alerts: !profile.application_alerts })}
                  className="w-4 h-4 text-[#2563eb] border-gray-300 rounded focus:ring-[#2563eb]"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm text-gray-700">Interview Reminders</span>
                <input
                  type="checkbox"
                  checked={profile.interview_reminders}
                  onChange={() => setProfile({ ...profile, interview_reminders: !profile.interview_reminders })}
                  className="w-4 h-4 text-[#2563eb] border-gray-300 rounded focus:ring-[#2563eb]"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm text-gray-700">Follow-up Reminders</span>
                <input
                  type="checkbox"
                  checked={profile.followup_reminders}
                  onChange={() => setProfile({ ...profile, followup_reminders: !profile.followup_reminders })}
                  className="w-4 h-4 text-[#2563eb] border-gray-300 rounded focus:ring-[#2563eb]"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm text-gray-700">System Alerts</span>
                <input
                  type="checkbox"
                  checked={profile.system_alerts}
                  onChange={() => setProfile({ ...profile, system_alerts: !profile.system_alerts })}
                  className="w-4 h-4 text-[#2563eb] border-gray-300 rounded focus:ring-[#2563eb]"
                />
              </label>
            </div>
            <button
              onClick={handleNotificationUpdate}
              disabled={saving}
              className="w-full mt-4 px-4 py-2 bg-[#2563eb] text-white rounded-lg hover:bg-[#1d4ed8] transition-colors text-sm font-medium disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>

          {/* Danger Zone */}
          <div className="bg-white rounded-xl border border-red-200 p-6">
            <h3 className="text-sm font-semibold text-red-600 flex items-center gap-2 mb-4">
              <Shield className="h-4 w-4" />
              Danger Zone
            </h3>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors border border-red-200 text-sm font-medium"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Footer - Updated without tech stack */}
      <div className="text-center text-xs text-gray-400 mt-8">
        <p>© {new Date().getFullYear()} Healthcare Staffing. All rights reserved.</p>
        <p className="mt-1">Version 1.0.0</p>
      </div>
    </div>
  )
}