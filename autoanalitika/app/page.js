'use client'
import { useState, useRef } from 'react'
import { createClient } from '@/lib/supabase-browser'
import { BRANDS, YEARS, FUELS, TRANSMISSIONS, BODIES, ORIGINS } from '@/lib/car-data'
import { formulaEstimate, dataEstimate } from '@/lib/pricing-engine'
import Navbar from '@/components/Navbar'
import Link from 'next/link'

export default function HomePage() {
  const [lang, setLang] = useState('mk')
  const [form, setForm] = useState({ make: '', model: '', year: '', mileage: '', fuel: '', transmission: '', body: '', origin: '' })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const resultRef = useRef(null)
  const supabase = createClient()

  const update = (key, val) => {
    const next = { ...form, [key]: val }
    if (key === 'make') next.model = ''
    setForm(next)
    setResult(null)
  }

  const models = form.make ? BRANDS[form.make] || [] : []
  const canEstimate = form.make && form.model && form.year && form.mileage && form.fuel

  const handleEstimate = async () => {
    setLoading(true)
    try {
      // Try to get real data from Supabase
      const year = parseInt(form.year)
      const { data: stats } = await supabase.rpc('get_price_stats', {
        p_make: form.make, p_model: form.model,
        p_year_min: year - 1, p_year_max: year + 1,
      })

      const estimate = dataEstimate(stats, [
        form.make, form.year, form.mileage,
        'diesel', 'manual', 'sedan', 'de' // simplified fallback keys
      ])
      setResult(estimate)
    } catch {
      // Fallback to formula if Supabase unavailable
      setResult(formulaEstimate(form.make, form.year, form.mileage, 'diesel', 'manual', 'sedan', 'de'))
    }
    setLoading(false)
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar variant="consumer" />

      {/* Hero */}
      <div className="bg-gradient-to-br from-gray-900 via-blue-950 to-blue-900 px-6 py-16 text-center relative overflow-hidden">
        <div className="absolute top-[-100px] right-[-100px] w-72 h-72 rounded-full bg-blue-600/10" />
        <div className="absolute bottom-[-80px] left-[-80px] w-56 h-56 rounded-full bg-blue-400/5" />
        <div className="relative z-10">
          <div className="inline-block px-4 py-1.5 rounded-full bg-blue-600/15 border border-blue-500/30 text-blue-300 text-xs font-semibold tracking-wide uppercase mb-5">
            🇲🇰 {lang === 'mk' ? 'Прва платформа за авто аналитика во Македонија' : 'Platforma e parë për analitikë auto në Maqedoni'}
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-black text-white leading-tight mb-4">
            {lang === 'mk' ? 'Дознај ја вистинската' : 'Zbulo vlerën e vërtetë'}<br />
            <span className="bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">
              {lang === 'mk' ? 'вредност на твојот автомобил' : 'të automjetit tënd'}
            </span>
          </h1>
          <p className="text-blue-200/70 text-lg max-w-lg mx-auto">
            {lang === 'mk'
              ? 'Проценка базирана на реални пазарни податоци од целата земја. Бесплатно, брзо и точно.'
              : 'Vlerësim i bazuar në të dhëna reale të tregut nga i gjithë vendi. Falas, shpejt dhe saktë.'}
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-2xl mx-auto -mt-8 px-4 relative z-10">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 mb-5">
            <span className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-sm">🚗</span>
            {lang === 'mk' ? 'Внеси информации за возилото' : 'Vendos informatat e automjetit'}
          </div>

          <div className="grid grid-cols-3 gap-3 mb-3">
            <Sel label={lang === 'mk' ? 'Марка' : 'Marka'} value={form.make} onChange={v => update('make', v)} options={Object.keys(BRANDS)} />
            <Sel label={lang === 'mk' ? 'Модел' : 'Modeli'} value={form.model} onChange={v => update('model', v)} options={models} disabled={!form.make} />
            <Sel label={lang === 'mk' ? 'Година' : 'Viti'} value={form.year} onChange={v => update('year', v)} options={YEARS.map(String)} />
          </div>
          <div className="grid grid-cols-3 gap-3 mb-3">
            <NumField label={lang === 'mk' ? 'Километража' : 'Kilometrazhi'} value={form.mileage} onChange={v => update('mileage', v)} suffix="км" />
            <Sel label={lang === 'mk' ? 'Гориво' : 'Karburanti'} value={form.fuel} onChange={v => update('fuel', v)} options={FUELS[lang]} />
            <Sel label={lang === 'mk' ? 'Менувач' : 'Marshet'} value={form.transmission} onChange={v => update('transmission', v)} options={TRANSMISSIONS[lang]} />
          </div>
          <div className="grid grid-cols-2 gap-3 mb-6">
            <Sel label={lang === 'mk' ? 'Каросерија' : 'Karoseria'} value={form.body} onChange={v => update('body', v)} options={BODIES[lang]} />
            <Sel label={lang === 'mk' ? 'Увоз од' : 'Import nga'} value={form.origin} onChange={v => update('origin', v)} options={ORIGINS[lang]} />
          </div>

          <button onClick={handleEstimate} disabled={!canEstimate || loading}
            className={`w-full py-4 rounded-xl font-bold text-base transition-all ${canEstimate ? 'bg-gradient-to-r from-blue-900 to-blue-600 text-white shadow-lg shadow-blue-600/30 hover:-translate-y-0.5' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}>
            {loading ? '...' : canEstimate
              ? (lang === 'mk' ? 'Процени ја вредноста →' : 'Vlerëso automjetin →')
              : (lang === 'mk' ? 'Пополни ги задолжителните полиња' : 'Plotëso fushat e detyrueshme')}
          </button>
        </div>

        {/* Results */}
        <div ref={resultRef} className="mt-5 mb-10">
          {result && (
            <div className="bg-gradient-to-br from-gray-900 to-blue-950 rounded-2xl p-8 text-white animate-in">
              <div className="text-center mb-6">
                <div className="text-xs font-semibold tracking-widest uppercase text-blue-400 mb-2">
                  {lang === 'mk' ? 'Проценета Вредност' : 'Vlera e Vlerësuar'}
                </div>
                <div className="text-5xl font-display font-black bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                  €{result.estimated.toLocaleString()}
                </div>
                {result.method === 'data' && (
                  <div className="text-xs text-blue-400 mt-2">
                    Базирано на {result.dataPoints} реални податоци
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: lang === 'mk' ? 'Под Пазарна' : 'Nën Treg', value: `€${result.low.toLocaleString()}`, color: 'text-green-400', desc: lang === 'mk' ? 'Добра цена' : 'Çmim i mirë' },
                  { label: lang === 'mk' ? 'Пазарна Цена' : 'Çmimi i Tregut', value: `€${result.estimated.toLocaleString()}`, color: 'text-blue-400', desc: lang === 'mk' ? 'Фер вредност' : 'Vlerë e drejtë' },
                  { label: lang === 'mk' ? 'Над Пазарна' : 'Mbi Treg', value: `€${result.high.toLocaleString()}`, color: 'text-red-400', desc: lang === 'mk' ? 'Преценето' : 'E shtrenjtë' },
                ].map((c, i) => (
                  <div key={i} className="bg-white/5 rounded-xl p-3 text-center border border-white/5">
                    <div className={`text-[10px] font-semibold tracking-wider uppercase ${c.color} mb-1`}>{c.label}</div>
                    <div className="text-lg font-bold">{c.value}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{c.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CTA for Dealers */}
      <div className="bg-gradient-to-r from-gray-900 to-blue-950 py-14 text-center">
        <h2 className="text-2xl font-display font-bold text-white mb-3">
          {lang === 'mk' ? 'Имаш автосалон?' : 'Ke autosalon?'}
        </h2>
        <p className="text-blue-200/60 mb-6 max-w-md mx-auto text-sm">
          {lang === 'mk'
            ? 'Пристапи до професионални алатки за вреднување, аналитика и пазарни трендови.'
            : 'Qasu mjeteve profesionale për vlerësim, analitikë dhe trende të tregut.'}
        </p>
        <Link href="/auth?mode=signup&role=dealer"
          className="inline-block px-8 py-3 rounded-xl border-2 border-blue-500 text-blue-300 font-bold hover:bg-blue-600 hover:text-white transition-all">
          {lang === 'mk' ? 'Регистрирај го твојот салон →' : 'Regjistro salonin tënd →'}
        </Link>
      </div>

      {/* Footer */}
      <footer className="py-8 text-center text-sm text-gray-400 border-t border-gray-100 bg-white">
        <div className="font-bold text-gray-800 mb-1">Auto<span className="text-blue-600">Analitika</span>.mk</div>
        © 2025 AutoAnalitika.mk
      </footer>
    </div>
  )
}

// ─── Helper components ───
function Sel({ label, value, onChange, options, disabled }) {
  return (
    <div>
      <label className="text-[10px] font-semibold tracking-wider uppercase text-gray-400 block mb-1">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)} disabled={disabled}
        className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-white text-sm text-gray-800 focus:border-blue-500 focus:outline-none disabled:bg-gray-50 disabled:cursor-not-allowed appearance-none">
        <option value="">—</option>
        {(options || []).map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}

function NumField({ label, value, onChange, suffix }) {
  return (
    <div>
      <label className="text-[10px] font-semibold tracking-wider uppercase text-gray-400 block mb-1">{label}</label>
      <div className="relative">
        <input type="text" inputMode="numeric" value={value}
          onChange={e => onChange(e.target.value.replace(/[^\d]/g, ''))} placeholder="0"
          className="w-full px-3 py-2.5 pr-10 rounded-lg border border-gray-200 bg-white text-sm text-gray-800 focus:border-blue-500 focus:outline-none" />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">{suffix}</span>}
      </div>
    </div>
  )
}
