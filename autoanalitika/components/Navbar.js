'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase-browser'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function Navbar({ variant = 'consumer' }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [lang, setLang] = useState('mk')
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
      if (user) {
        supabase.from('profiles').select('*').eq('id', user.id).single()
          .then(({ data }) => setProfile(data))
      }
    })
  }, [])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const colors = {
    consumer: { bg: 'bg-white/90', accent: 'text-blue-600', logo: 'from-blue-900 to-blue-600' },
    dealer: { bg: 'bg-[#0d1520]', accent: 'text-yellow-400', logo: 'from-yellow-400 to-yellow-300' },
    admin: { bg: 'bg-[#0a1220]', accent: 'text-red-500', logo: 'from-red-500 to-orange-500' },
  }[variant]

  return (
    <nav className={`${colors.bg} backdrop-blur-md border-b ${variant === 'consumer' ? 'border-gray-200' : 'border-gray-800'} sticky top-0 z-50`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center h-14">
        <Link href="/" className="flex items-center gap-2.5">
          <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${colors.logo} flex items-center justify-center text-sm font-extrabold text-white`}>A</div>
          <span className={`text-lg font-extrabold ${variant === 'consumer' ? 'text-gray-900' : 'text-white'}`}>
            Auto<span className={colors.accent}>Analitika</span>
            <span className={`text-xs font-normal ${variant === 'consumer' ? 'text-gray-400' : 'text-gray-500'} ml-1`}>
              {variant === 'dealer' ? 'Дилер' : variant === 'admin' ? '::admin' : '.mk'}
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-4">
          {/* Language toggle */}
          <div className="flex rounded-md overflow-hidden border border-gray-300 dark:border-gray-700 text-xs font-semibold">
            {['mk', 'sq'].map(l => (
              <button key={l} onClick={() => setLang(l)}
                className={`px-3 py-1 transition-colors ${lang === l
                  ? (variant === 'consumer' ? 'bg-blue-600 text-white' : variant === 'dealer' ? 'bg-yellow-400 text-gray-900' : 'bg-red-500 text-white')
                  : (variant === 'consumer' ? 'bg-white text-gray-500' : 'bg-transparent text-gray-500')}`}>
                {l === 'mk' ? 'МК' : 'SQ'}
              </button>
            ))}
          </div>

          {/* Auth buttons */}
          {user ? (
            <div className="flex items-center gap-3">
              {profile?.role === 'admin' && (
                <Link href="/admin" className={`text-sm font-medium ${colors.accent} hover:opacity-80`}>Admin</Link>
              )}
              {profile?.role === 'dealer' && (
                <Link href="/dealer" className={`text-sm font-medium ${colors.accent} hover:opacity-80`}>Dashboard</Link>
              )}
              <button onClick={handleSignOut}
                className={`text-sm ${variant === 'consumer' ? 'text-gray-500' : 'text-gray-400'} hover:opacity-80`}>
                Одјава
              </button>
              <div className={`w-8 h-8 rounded-full ${variant === 'consumer' ? 'bg-blue-100 text-blue-600' : variant === 'dealer' ? 'bg-yellow-400/20 text-yellow-400' : 'bg-red-500/20 text-red-400'} flex items-center justify-center text-xs font-bold`}>
                {profile?.full_name?.[0] || user.email?.[0]?.toUpperCase() || '?'}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/auth" className={`text-sm font-medium ${variant === 'consumer' ? 'text-gray-600 hover:text-gray-900' : 'text-gray-400 hover:text-white'}`}>
                Најава
              </Link>
              <Link href="/auth?mode=signup"
                className={`text-sm font-semibold px-4 py-1.5 rounded-lg ${variant === 'consumer' ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-yellow-400 text-gray-900 hover:bg-yellow-300'}`}>
                Регистрација
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
