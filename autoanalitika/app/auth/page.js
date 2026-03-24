'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase-browser'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

export default function AuthPage() {
  const searchParams = useSearchParams()
  const [mode, setMode] = useState(searchParams.get('mode') || 'login')
  const [role, setRole] = useState(searchParams.get('role') || 'consumer')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const supabase = createClient()
  const router = useRouter()
  const redirect = searchParams.get('redirect') || '/'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error

        // Get profile to determine redirect
        const { data: { user } } = await supabase.auth.getUser()
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()

        if (profile?.role === 'admin') router.push('/admin')
        else if (profile?.role === 'dealer') router.push('/dealer')
        else router.push(redirect)
        router.refresh()
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { role, full_name: fullName }
          }
        })
        if (error) throw error
        setSuccess(true)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Проверете го вашиот email</h2>
          <p className="text-gray-500 mb-6">Испративме линк за потврда на {email}</p>
          <Link href="/" className="text-blue-600 font-semibold hover:underline">← Назад кон AutoAnalitika</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-950 to-gray-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center text-lg font-extrabold text-white">A</div>
            <span className="text-xl font-extrabold text-white">
              Auto<span className="text-blue-400">Analitika</span>
              <span className="text-xs text-gray-500 font-normal ml-1">.mk</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-white font-display">
            {mode === 'login' ? 'Најавете се' : 'Креирајте сметка'}
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            {mode === 'login' ? 'Пристапете до вашиот акаунт' : 'Регистрирајте се бесплатно'}
          </p>
        </div>

        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6">
          {/* Mode toggle */}
          <div className="flex rounded-xl bg-white/5 p-1 mb-6">
            {[
              { key: 'login', label: 'Најава' },
              { key: 'signup', label: 'Регистрација' },
            ].map(m => (
              <button key={m.key} onClick={() => setMode(m.key)}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${mode === m.key ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}>
                {m.label}
              </button>
            ))}
          </div>

          {/* Role selection (signup only) */}
          {mode === 'signup' && (
            <div className="mb-5">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-400 block mb-2">Тип на акаунт</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'consumer', label: 'Купувач', desc: 'Проценка на возила', icon: '🚗' },
                  { key: 'dealer', label: 'Дилер', desc: 'Менаџирај залиха', icon: '🏪' },
                ].map(r => (
                  <button key={r.key} onClick={() => setRole(r.key)}
                    className={`p-3 rounded-xl border text-left transition-all ${role === r.key ? 'border-blue-500 bg-blue-500/10' : 'border-white/10 hover:border-white/20'}`}>
                    <span className="text-xl">{r.icon}</span>
                    <div className="text-sm font-semibold text-white mt-1">{r.label}</div>
                    <div className="text-xs text-gray-400">{r.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-400 block mb-1">Целосно име</label>
                <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} required
                  placeholder="Име Презиме"
                  className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none" />
              </div>
            )}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-400 block mb-1">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                placeholder="your@email.com"
                className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-400 block mb-1">Лозинка</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
                placeholder="••••••••" minLength={6}
                className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none" />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>
            )}

            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-lg bg-gradient-to-r from-blue-600 to-blue-500 text-white font-semibold hover:from-blue-700 hover:to-blue-600 disabled:opacity-50 transition-all">
              {loading ? '...' : mode === 'login' ? 'Најави се' : 'Регистрирај се'}
            </button>
          </form>
        </div>

        <p className="text-center text-gray-500 text-sm mt-6">
          <Link href="/" className="hover:text-white transition-colors">← Назад кон AutoAnalitika.mk</Link>
        </p>
      </div>
    </div>
  )
}
