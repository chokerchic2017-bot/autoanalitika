'use client'
import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase-browser'
import { BRANDS, YEARS, FUELS, ORIGINS, CITIES, SOURCES } from '@/lib/car-data'
import Navbar from '@/components/Navbar'

export default function AdminPortal() {
  const [tab, setTab] = useState(0)
  const [data, setData] = useState([])
  const [dealers, setDealers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterSource, setFilterSource] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [modal, setModal] = useState(null)
  const supabase = createClient()

  const empty = { make: '', model: '', year: '', mileage: '', fuel: '', origin: '', city: 'Скопје', list_price: '', sale_price: '', source: 'manual', status: 'listed', date_added: new Date().toISOString().split('T')[0] }
  const [form, setForm] = useState({ ...empty })
  const [editForm, setEditForm] = useState({})

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    setLoading(true)
    const [{ data: cars }, { data: ds }] = await Promise.all([
      supabase.from('cars').select('*').order('created_at', { ascending: false }),
      supabase.from('dealerships').select('*, profiles(full_name, role)'),
    ])
    setData(cars || [])
    setDealers(ds || [])
    setLoading(false)
  }

  const stats = useMemo(() => {
    const total = data.length, sold = data.filter(d => d.status === 'sold').length
    const bySource = src => data.filter(d => d.source === src).length
    const brands = [...new Set(data.map(d => d.make))].length
    const cities = [...new Set(data.map(d => d.city).filter(Boolean))].length
    const avgPrice = total ? Math.round(data.reduce((s, d) => s + (d.list_price || 0), 0) / total) : 0
    return { total, sold, listed: total - sold, bySource, brands, cities, avgPrice, dealers: dealers.length }
  }, [data, dealers])

  const filtered = useMemo(() => data.filter(d => {
    const q = search.toLowerCase()
    return (!q || `${d.make} ${d.model} ${d.year} ${d.city}`.toLowerCase().includes(q))
      && (!filterSource || d.source === filterSource)
      && (!filterStatus || d.status === filterStatus)
  }), [data, search, filterSource, filterStatus])

  async function addEntry(e) {
    e.preventDefault()
    if (!form.make || !form.model || !form.year || !form.list_price) return
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('cars').insert({
      added_by: user.id, make: form.make, model: form.model, year: parseInt(form.year),
      mileage: parseInt(form.mileage) || 0, fuel: form.fuel, origin: form.origin, city: form.city,
      list_price: parseInt(form.list_price), sale_price: form.sale_price ? parseInt(form.sale_price) : null,
      source: form.source, status: form.status, date_added: form.date_added,
    })
    setForm({ ...empty }); setTab(2); loadAll()
  }

  async function saveEdit() {
    await supabase.from('cars').update({
      make: editForm.make, model: editForm.model, year: parseInt(editForm.year),
      mileage: parseInt(editForm.mileage) || 0, fuel: editForm.fuel, origin: editForm.origin,
      city: editForm.city, list_price: parseInt(editForm.list_price),
      sale_price: editForm.sale_price ? parseInt(editForm.sale_price) : null,
      source: editForm.source, status: editForm.status,
    }).eq('id', modal.id)
    setModal(null); loadAll()
  }

  async function deleteEntry(id) {
    await supabase.from('cars').delete().eq('id', id); loadAll()
  }

  async function duplicateEntry(item) {
    const { data: { user } } = await supabase.auth.getUser()
    const { id, created_at, updated_at, ...rest } = item
    await supabase.from('cars').insert({ ...rest, added_by: user.id, date_added: new Date().toISOString().split('T')[0] })
    loadAll()
  }

  const tabs = ['📊 Dashboard', '➕ Додај', '🗄️ Податоци', '🏪 Дилери']
  const models = form.make ? BRANDS[form.make] || [] : []
  const editModels = editForm.make ? BRANDS[editForm.make] || [] : []

  if (loading) return <div className="min-h-screen bg-[#080e18] flex items-center justify-center text-red-400">Loading...</div>

  return (
    <div className="min-h-screen bg-[#080e18] text-gray-300" style={{fontFamily:"'IBM Plex Sans', 'DM Sans', sans-serif"}}>
      <Navbar variant="admin" />
      <div className="flex min-h-[calc(100vh-56px)]">
        {/* Sidebar */}
        <nav className="w-48 bg-[#0a1220] border-r border-[#1a2a40] p-3 shrink-0">
          <div className="text-[9px] font-bold tracking-widest text-[#3b5068] uppercase px-2 mb-2">Control panel</div>
          {tabs.map((t, i) => (
            <button key={i} onClick={() => setTab(i)}
              className={`w-full text-left px-3 py-2 rounded-md text-sm mb-0.5 ${tab === i ? 'bg-red-500/10 text-red-400 font-semibold' : 'text-[#5a7a9a] hover:text-gray-300'}`}>
              {t}
            </button>
          ))}
          <div className="mt-5 p-3 bg-[#0f1a2a] rounded-lg border border-[#1a2a40] text-[10px]">
            <div className="text-red-400 font-bold mb-1">DATA SOURCES</div>
            {[
              { l: 'Dealer feed', v: stats.bySource('dealer'), c: 'text-green-400' },
              { l: 'Manual', v: stats.bySource('manual'), c: 'text-blue-400' },
              { l: 'Consumer', v: stats.bySource('consumer'), c: 'text-yellow-400' },
            ].map((s,i) => (
              <div key={i} className="flex justify-between mb-0.5">
                <span className="text-[#5a7a9a]">{s.l}</span>
                <span className={`font-bold ${s.c}`}>{s.v}</span>
              </div>
            ))}
          </div>
        </nav>

        <main className="flex-1 p-5 overflow-auto">
          {/* DASHBOARD */}
          {tab === 0 && (
            <div>
              <h2 className="text-lg font-bold text-white mb-4" style={{fontFamily:"'IBM Plex Mono', monospace"}}>
                Data overview <span className="text-[#4b6584] font-normal text-sm">// real-time</span>
              </h2>
              <div className="grid grid-cols-4 gap-3 mb-5">
                {[
                  { l: 'ВКУПНО ЗАПИСИ', v: stats.total, c: 'text-white', a: 'border-l-red-500' },
                  { l: 'ПРОДАДЕНИ', v: stats.sold, c: 'text-green-400', a: 'border-l-green-500' },
                  { l: 'АКТИВНИ', v: stats.listed, c: 'text-blue-400', a: 'border-l-blue-500' },
                  { l: 'ПРОСЕК ЦЕНА', v: `€${stats.avgPrice.toLocaleString()}`, c: 'text-yellow-400', a: 'border-l-yellow-500' },
                ].map((s, i) => (
                  <div key={i} className={`bg-[#0f1a2a] rounded-lg p-4 border border-[#1a2a40] border-l-[3px] ${s.a}`}>
                    <div className="text-[9px] font-bold tracking-wider text-[#4b6584]" style={{fontFamily:"'IBM Plex Mono', monospace"}}>{s.l}</div>
                    <div className={`text-2xl font-bold mt-1 ${s.c}`} style={{fontFamily:"'IBM Plex Mono', monospace"}}>{s.v}</div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3 mb-5">
                {[
                  { l: 'МАРКИ', v: stats.brands, c: 'text-purple-400' },
                  { l: 'ГРАДОВИ', v: stats.cities, c: 'text-orange-400' },
                  { l: 'ДИЛЕРИ', v: stats.dealers, c: 'text-cyan-400' },
                ].map((s,i) => (
                  <div key={i} className="bg-[#0f1a2a] rounded-lg p-3 border border-[#1a2a40]">
                    <div className="text-[9px] font-bold tracking-wider text-[#4b6584]" style={{fontFamily:"'IBM Plex Mono', monospace"}}>{s.l}</div>
                    <div className={`text-xl font-bold mt-1 ${s.c}`} style={{fontFamily:"'IBM Plex Mono', monospace"}}>{s.v}</div>
                  </div>
                ))}
              </div>

              {/* Brand breakdown */}
              <div className="bg-[#0f1a2a] rounded-lg p-4 border border-[#1a2a40]">
                <div className="text-[9px] font-bold tracking-wider text-red-400 mb-3" style={{fontFamily:"'IBM Plex Mono', monospace"}}>RECORDS BY BRAND</div>
                {Object.entries(data.reduce((a,d)=>{a[d.make]=(a[d.make]||0)+1;return a},{})).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([m,ct]) => (
                  <div key={m} className="flex items-center gap-2 mb-1.5">
                    <span className="w-24 text-xs text-[#8b9dc3]">{m}</span>
                    <div className="flex-1 h-1 bg-[#1a2a40] rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-red-500 to-orange-500 rounded-full" style={{width:`${(ct/data.length)*100}%`}} />
                    </div>
                    <span className="text-xs font-bold text-white w-5 text-right" style={{fontFamily:"'IBM Plex Mono', monospace"}}>{ct}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ADD DATA */}
          {tab === 1 && (
            <div>
              <h2 className="text-lg font-bold text-white mb-4" style={{fontFamily:"'IBM Plex Mono', monospace"}}>
                Додај нов запис <span className="text-[#4b6584] font-normal text-sm">// manual entry</span>
              </h2>
              <form onSubmit={addEntry} className="bg-[#0f1a2a] rounded-xl p-5 border border-[#1a2a40] max-w-2xl space-y-4">
                <div className="grid grid-cols-4 gap-3">
                  <DSel label="Извор" value={form.source} onChange={v => setForm({...form, source: v})} options={SOURCES} />
                  <DSel label="Статус" value={form.status} onChange={v => setForm({...form, status: v})} options={['listed','sold']} />
                  <DInput label="Датум" type="date" value={form.date_added} onChange={v => setForm({...form, date_added: v})} />
                  <DSel label="Град" value={form.city} onChange={v => setForm({...form, city: v})} options={CITIES} />
                </div>
                <div className="h-px bg-[#1a2a40]" />
                <div className="grid grid-cols-3 gap-3">
                  <DSel label="Марка" value={form.make} onChange={v => setForm({...form, make: v, model: ''})} options={Object.keys(BRANDS)} />
                  <DSel label="Модел" value={form.model} onChange={v => setForm({...form, model: v})} options={models} disabled={!form.make} />
                  <DSel label="Година" value={form.year} onChange={v => setForm({...form, year: v})} options={YEARS.map(String)} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <DInput label="КМ" value={form.mileage} onChange={v => setForm({...form, mileage: v})} num />
                  <DSel label="Гориво" value={form.fuel} onChange={v => setForm({...form, fuel: v})} options={FUELS.mk} />
                  <DSel label="Увоз" value={form.origin} onChange={v => setForm({...form, origin: v})} options={ORIGINS.mk} />
                </div>
                <div className="h-px bg-[#1a2a40]" />
                <div className="grid grid-cols-2 gap-3">
                  <DInput label="Цена оглас (€)" value={form.list_price} onChange={v => setForm({...form, list_price: v})} num />
                  <DInput label="Продажна (€)" value={form.sale_price} onChange={v => setForm({...form, sale_price: v})} num />
                </div>
                <button type="submit" disabled={!form.make||!form.model||!form.year||!form.list_price}
                  className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-red-600 to-red-500 text-white font-bold text-sm disabled:opacity-30">
                  + Додај запис
                </button>
              </form>
            </div>
          )}

          {/* ALL DATA */}
          {tab === 2 && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-white" style={{fontFamily:"'IBM Plex Mono', monospace"}}>
                  Сите податоци <span className="text-[#4b6584] font-normal text-sm">// {filtered.length} records</span>
                </h2>
                <button onClick={() => setTab(1)} className="px-3 py-1.5 rounded-md border border-red-500 text-red-400 text-xs font-bold hover:bg-red-500/10">+ ADD</button>
              </div>
              <div className="flex gap-2 mb-3">
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Пребарај..."
                  className="flex-1 px-3 py-2 rounded-md border border-[#2a3650] bg-[#0f1a2a] text-sm text-gray-200 focus:border-blue-500 focus:outline-none" />
                <select value={filterSource} onChange={e => setFilterSource(e.target.value)}
                  className="px-3 py-2 rounded-md border border-[#2a3650] bg-[#0f1a2a] text-sm text-gray-200 focus:outline-none appearance-none w-28">
                  <option value="">Сите</option>{SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                  className="px-3 py-2 rounded-md border border-[#2a3650] bg-[#0f1a2a] text-sm text-gray-200 focus:outline-none appearance-none w-24">
                  <option value="">Сите</option><option value="listed">Listed</option><option value="sold">Sold</option>
                </select>
              </div>
              <div className="bg-[#0a1220] rounded-lg border border-[#1a2a40] overflow-hidden">
                <table className="w-full text-xs">
                  <thead><tr className="bg-[#0f1a2a] border-b border-[#1a2a40]">
                    {['Возило','Год.','КМ','Оглас €','Прод. €','Извор','Статус','Град',''].map(h => (
                      <th key={h} className="px-2.5 py-2 text-left text-[9px] font-bold tracking-wider text-[#3b5068]" style={{fontFamily:"'IBM Plex Mono', monospace"}}>{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {filtered.map(d => (
                      <tr key={d.id} className="border-b border-[#111d2e] hover:bg-[#0f1a2a] transition-colors">
                        <td className="px-2.5 py-2 font-semibold text-gray-200">{d.make} {d.model}</td>
                        <td className="px-2.5 py-2 text-[#5a7a9a]">{d.year}</td>
                        <td className="px-2.5 py-2 text-[#5a7a9a]" style={{fontFamily:"'IBM Plex Mono', monospace"}}>{(d.mileage||0).toLocaleString()}</td>
                        <td className="px-2.5 py-2 font-bold text-white" style={{fontFamily:"'IBM Plex Mono', monospace"}}>{(d.list_price||0).toLocaleString()}</td>
                        <td className={`px-2.5 py-2 ${d.sale_price ? 'text-green-400' : 'text-[#2a3650]'}`} style={{fontFamily:"'IBM Plex Mono', monospace"}}>{d.sale_price ? (d.sale_price).toLocaleString() : '—'}</td>
                        <td className="px-2.5 py-2"><SrcBadge src={d.source} /></td>
                        <td className="px-2.5 py-2"><span className={`px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide ${d.status==='sold'?'bg-green-500/10 text-green-400':'bg-blue-500/10 text-blue-400'}`}>{d.status?.toUpperCase()}</span></td>
                        <td className="px-2.5 py-2 text-[#5a7a9a]">{d.city}</td>
                        <td className="px-2.5 py-2">
                          <div className="flex gap-1">
                            <MiniBtn icon="✏️" onClick={() => { setEditForm({...d, mileage: String(d.mileage||''), list_price: String(d.list_price||''), sale_price: String(d.sale_price||''), year: String(d.year)}); setModal(d) }} />
                            <MiniBtn icon="📋" onClick={() => duplicateEntry(d)} />
                            <MiniBtn icon="🗑️" onClick={() => deleteEntry(d.id)} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filtered.length === 0 && <div className="p-8 text-center text-[#3b5068]">Нема резултати</div>}
              </div>
            </div>
          )}

          {/* DEALERS */}
          {tab === 3 && (
            <div>
              <h2 className="text-lg font-bold text-white mb-4" style={{fontFamily:"'IBM Plex Mono', monospace"}}>
                Дилери <span className="text-[#4b6584] font-normal text-sm">// {dealers.length} registered</span>
              </h2>
              <div className="bg-[#0a1220] rounded-lg border border-[#1a2a40] overflow-hidden">
                <table className="w-full text-xs">
                  <thead><tr className="bg-[#0f1a2a] border-b border-[#1a2a40]">
                    {['Салон','Град','Контакт','План','Возила','Датум'].map(h => (
                      <th key={h} className="px-3 py-2 text-left text-[9px] font-bold tracking-wider text-[#3b5068]">{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {dealers.map(d => (
                      <tr key={d.id} className="border-b border-[#111d2e]">
                        <td className="px-3 py-2 font-semibold text-gray-200">{d.name}</td>
                        <td className="px-3 py-2 text-[#5a7a9a]">{d.city}</td>
                        <td className="px-3 py-2 text-[#5a7a9a]">{d.profiles?.full_name || '—'}</td>
                        <td className="px-3 py-2"><span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-yellow-500/10 text-yellow-400">{d.plan?.toUpperCase()}</span></td>
                        <td className="px-3 py-2 text-white font-bold">{d.car_count}</td>
                        <td className="px-3 py-2 text-[#3b5068]">{d.created_at?.split('T')[0]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Edit Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setModal(null)}>
          <div className="bg-[#111d2e] rounded-xl p-5 w-[420px] border border-[#2a3650] shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-white mb-4">Edit: {editForm.make} {editForm.model}</h3>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <DSel label="Марка" value={editForm.make} onChange={v => setEditForm({...editForm, make: v})} options={Object.keys(BRANDS)} />
              <DSel label="Модел" value={editForm.model} onChange={v => setEditForm({...editForm, model: v})} options={editModels} />
            </div>
            <div className="grid grid-cols-3 gap-3 mb-3">
              <DSel label="Година" value={editForm.year} onChange={v => setEditForm({...editForm, year: v})} options={YEARS.map(String)} />
              <DInput label="КМ" value={editForm.mileage} onChange={v => setEditForm({...editForm, mileage: v})} num />
              <DSel label="Статус" value={editForm.status} onChange={v => setEditForm({...editForm, status: v})} options={['listed','sold']} />
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <DInput label="Оглас €" value={editForm.list_price} onChange={v => setEditForm({...editForm, list_price: v})} num />
              <DInput label="Продажна €" value={editForm.sale_price} onChange={v => setEditForm({...editForm, sale_price: v})} num />
            </div>
            <div className="flex gap-2">
              <button onClick={saveEdit} className="flex-1 py-2 rounded-md bg-gradient-to-r from-red-600 to-red-500 text-white text-sm font-bold">Зачувај</button>
              <button onClick={() => setModal(null)} className="px-4 py-2 rounded-md border border-[#2a3650] text-[#5a7a9a] text-sm">Откажи</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Dark-themed form helpers
function DInput({ label, value, onChange, num, type }) {
  return (
    <div>
      <label className="text-[9px] font-bold tracking-wider text-[#4b6584] uppercase block mb-1">{label}</label>
      <input type={type || 'text'} inputMode={num ? 'numeric' : undefined} value={value || ''}
        onChange={e => onChange(num ? e.target.value.replace(/[^\d]/g, '') : e.target.value)}
        className="w-full px-2.5 py-2 rounded-md border border-[#2a3650] bg-[#0c1524] text-sm text-gray-200 focus:border-blue-500 focus:outline-none" />
    </div>
  )
}
function DSel({ label, value, onChange, options, disabled }) {
  return (
    <div>
      <label className="text-[9px] font-bold tracking-wider text-[#4b6584] uppercase block mb-1">{label}</label>
      <select value={value || ''} onChange={e => onChange(e.target.value)} disabled={disabled}
        className="w-full px-2.5 py-2 rounded-md border border-[#2a3650] bg-[#0c1524] text-sm text-gray-200 focus:outline-none appearance-none disabled:opacity-40">
        <option value="">—</option>{(options||[]).map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}
function SrcBadge({ src }) {
  const m = { manual: 'bg-blue-500/10 text-blue-400', dealer: 'bg-green-500/10 text-green-400', consumer: 'bg-yellow-500/10 text-yellow-400', scraped: 'bg-purple-500/10 text-purple-400' }
  return <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide ${m[src]||m.manual}`}>{src?.toUpperCase()}</span>
}
function MiniBtn({ icon, onClick }) {
  return <button onClick={onClick} className="w-6 h-6 rounded border border-[#1a2a40] bg-transparent text-[11px] flex items-center justify-center hover:bg-[#1a2a40]">{icon}</button>
}
