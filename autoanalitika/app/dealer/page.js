'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase-browser'
import { BRANDS, YEARS, FUELS, TRANSMISSIONS, BODIES, ORIGINS, CITIES } from '@/lib/car-data'
import Navbar from '@/components/Navbar'

export default function DealerDashboard() {
  const [tab, setTab] = useState(0)
  const [cars, setCars] = useState([])
  const [dealership, setDealership] = useState(null)
  const [needsOnboard, setNeedsOnboard] = useState(false)
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null) // { type: 'edit'|'sale', car }
  const supabase = createClient()

  // Form states
  const [addForm, setAddForm] = useState({ make: '', model: '', year: '', km: '', fuel: '', transmission: '', body_type: '', origin: '', condition: '', list_price: '', purchase_price: '' })
  const [editForm, setEditForm] = useState({})
  const [saleForm, setSaleForm] = useState({ sale_price: '', date_sold: '' })
  const [onboardForm, setOnboardForm] = useState({ name: '', city: '', phone: '' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: ds } = await supabase.from('dealerships').select('*').eq('owner_id', user.id).single()
    if (!ds) { setNeedsOnboard(true); setLoading(false); return }

    setDealership(ds)
    const { data: carData } = await supabase.from('cars').select('*').eq('dealership_id', ds.id).order('created_at', { ascending: false })
    setCars(carData || [])
    setLoading(false)
  }

  async function handleOnboard(e) {
    e.preventDefault()
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase.from('dealerships').insert({
      owner_id: user.id, name: onboardForm.name, city: onboardForm.city, phone: onboardForm.phone
    }).select().single()
    if (!error) { setDealership(data); setNeedsOnboard(false) }
  }

  async function handleAddCar(e) {
    e.preventDefault()
    if (!addForm.make || !addForm.model || !addForm.year || !addForm.list_price) return
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('cars').insert({
      dealership_id: dealership.id, added_by: user.id,
      make: addForm.make, model: addForm.model, year: parseInt(addForm.year),
      mileage: parseInt(addForm.km) || 0, fuel: addForm.fuel, transmission: addForm.transmission,
      body_type: addForm.body_type, origin: addForm.origin, condition: addForm.condition,
      list_price: parseInt(addForm.list_price), purchase_price: parseInt(addForm.purchase_price) || null,
      city: dealership.city, source: 'dealer', status: 'listed',
    })
    setAddForm({ make: '', model: '', year: '', km: '', fuel: '', transmission: '', body_type: '', origin: '', condition: '', list_price: '', purchase_price: '' })
    setTab(0)
    loadData()
  }

  async function handleSaveEdit() {
    await supabase.from('cars').update({
      mileage: parseInt(editForm.km) || 0,
      list_price: parseInt(editForm.list_price),
      purchase_price: parseInt(editForm.purchase_price) || null,
    }).eq('id', modal.car.id)
    setModal(null); loadData()
  }

  async function handleMarkSold() {
    if (!saleForm.sale_price) return
    await supabase.from('cars').update({
      status: 'sold', sale_price: parseInt(saleForm.sale_price),
      date_sold: saleForm.date_sold || new Date().toISOString().split('T')[0],
    }).eq('id', modal.car.id)
    setModal(null); setSaleForm({ sale_price: '', date_sold: '' }); loadData()
  }

  async function handleDelete(id) {
    await supabase.from('cars').delete().eq('id', id)
    loadData()
  }

  const activeCars = cars.filter(c => c.status === 'listed')
  const soldCars = cars.filter(c => c.status === 'sold')
  const totalProfit = soldCars.reduce((s, c) => s + ((c.sale_price || 0) - (c.purchase_price || 0)), 0)
  const avgDays = activeCars.length ? Math.round(activeCars.reduce((s, c) => s + (c.days_on_lot || 0), 0) / activeCars.length) : 0

  if (loading) return <div className="min-h-screen bg-[#0d1520] flex items-center justify-center text-yellow-400">Loading...</div>

  // Onboarding
  if (needsOnboard) {
    return (
      <div className="min-h-screen bg-[#0d1520] flex items-center justify-center">
        <div className="max-w-md w-full px-6">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-300 flex items-center justify-center text-lg font-black text-gray-900">A</div>
              <span className="text-xl font-extrabold text-white">Auto<span className="text-yellow-400">Analitika</span></span>
            </div>
            <h1 className="text-2xl font-display font-bold text-white">Регистрирај го салонот</h1>
          </div>
          <form onSubmit={handleOnboard} className="bg-[#151f2e] rounded-2xl p-6 border border-[#1e2d42] space-y-4">
            <Input label="Име на салон" value={onboardForm.name} onChange={v => setOnboardForm({...onboardForm, name: v})} dark />
            <div><label className="text-[10px] font-semibold tracking-wider uppercase text-gray-500 block mb-1">Град</label>
              <select value={onboardForm.city} onChange={e => setOnboardForm({...onboardForm, city: e.target.value})}
                className="w-full px-3 py-2.5 rounded-lg border border-[#1e2d42] bg-[#0d1520] text-sm text-gray-200 focus:border-yellow-400 focus:outline-none appearance-none">
                <option value="">Избери</option>{CITIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <Input label="Телефон" value={onboardForm.phone} onChange={v => setOnboardForm({...onboardForm, phone: v})} dark />
            <button type="submit" disabled={!onboardForm.name || !onboardForm.city}
              className="w-full py-3 rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-400 text-gray-900 font-bold disabled:opacity-40">
              Активирај го порталот →
            </button>
          </form>
        </div>
      </div>
    )
  }

  const tabs = ['🚗 Залиха', '➕ Додај', '💰 Продажби', '📊 Аналитика']
  const models = addForm.make ? BRANDS[addForm.make] || [] : []

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar variant="dealer" />
      <div className="flex min-h-[calc(100vh-56px)]">
        {/* Sidebar */}
        <nav className="w-48 bg-[#0d1520] border-r border-[#1e2d42] p-3 shrink-0">
          <div className="text-[9px] font-bold tracking-widest text-gray-600 uppercase px-2 mb-2">Менаџмент</div>
          {tabs.map((t, i) => (
            <button key={i} onClick={() => setTab(i)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm mb-0.5 transition-colors ${tab === i ? 'bg-yellow-400/10 text-yellow-400 font-semibold' : 'text-gray-500 hover:text-gray-300'}`}>
              {t}
            </button>
          ))}
        </nav>

        {/* Content */}
        <main className="flex-1 p-6 overflow-auto">
          {/* INVENTORY */}
          {tab === 0 && (
            <div>
              <div className="flex justify-between items-center mb-5">
                <div>
                  <h2 className="text-xl font-display font-bold text-gray-900">Залиха</h2>
                  <p className="text-sm text-gray-500">{dealership?.name} · {activeCars.length} активни</p>
                </div>
                <button onClick={() => setTab(1)} className="px-4 py-2 rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-400 text-gray-900 text-sm font-bold">+ Додај</button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-4 gap-3 mb-5">
                {[
                  { l: 'На залиха', v: activeCars.length, s: `${cars.length} вкупно` },
                  { l: 'Просечно на лот', v: `${avgDays}д`, s: 'активни' },
                  { l: 'Продадени', v: soldCars.length, s: 'овој месец' },
                  { l: 'Вкупен профит', v: `€${totalProfit.toLocaleString()}`, s: '' },
                ].map((s, i) => (
                  <div key={i} className="bg-white rounded-xl p-4 border border-gray-100">
                    <div className="text-[10px] font-semibold tracking-wider uppercase text-gray-400 mb-1">{s.l}</div>
                    <div className="text-2xl font-display font-bold text-gray-900">{s.v}</div>
                    {s.s && <div className="text-xs text-gray-400 mt-0.5">{s.s}</div>}
                  </div>
                ))}
              </div>

              {/* Table */}
              <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                <table className="w-full text-sm">
                  <thead><tr className="bg-gray-50 border-b border-gray-100">
                    {['Возило', 'Год.', 'КМ', 'Цена', 'Статус', 'Акции'].map(h => (
                      <th key={h} className="px-3 py-2.5 text-left text-[10px] font-bold tracking-wider uppercase text-gray-400">{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {cars.map(c => (
                      <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                        <td className="px-3 py-2.5 font-semibold text-gray-900">{c.make} {c.model}</td>
                        <td className="px-3 py-2.5 text-gray-500">{c.year}</td>
                        <td className="px-3 py-2.5 text-gray-500">{(c.mileage || 0).toLocaleString()}</td>
                        <td className="px-3 py-2.5 font-bold text-gray-900">€{(c.list_price || 0).toLocaleString()}</td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.status === 'listed' ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
                            {c.status === 'listed' ? 'Активно' : `Продадено €${(c.sale_price||0).toLocaleString()}`}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          {c.status === 'listed' && (
                            <div className="flex gap-1">
                              <Btn icon="✏️" onClick={() => { setEditForm({ km: String(c.mileage||''), list_price: String(c.list_price||''), purchase_price: String(c.purchase_price||'') }); setModal({ type: 'edit', car: c }) }} />
                              <Btn icon="💰" onClick={() => { setSaleForm({ sale_price: '', date_sold: '' }); setModal({ type: 'sale', car: c }) }} />
                              <Btn icon="🗑️" onClick={() => handleDelete(c.id)} />
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                    {cars.length === 0 && <tr><td colSpan={6} className="px-3 py-10 text-center text-gray-400">Нема возила. Додај го првото!</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ADD CAR */}
          {tab === 1 && (
            <div>
              <h2 className="text-xl font-display font-bold text-gray-900 mb-1">Додај ново возило</h2>
              <p className="text-sm text-gray-500 mb-5">Внесете ги деталите за возилото.</p>
              <form onSubmit={handleAddCar} className="bg-white rounded-xl p-5 border border-gray-100 max-w-2xl space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <SelField label="Марка" value={addForm.make} onChange={v => setAddForm({...addForm, make: v, model: ''})} options={Object.keys(BRANDS)} />
                  <SelField label="Модел" value={addForm.model} onChange={v => setAddForm({...addForm, model: v})} options={models} disabled={!addForm.make} />
                  <SelField label="Година" value={addForm.year} onChange={v => setAddForm({...addForm, year: v})} options={YEARS.map(String)} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Input label="Километража" value={addForm.km} onChange={v => setAddForm({...addForm, km: v})} num />
                  <SelField label="Гориво" value={addForm.fuel} onChange={v => setAddForm({...addForm, fuel: v})} options={FUELS.mk} />
                  <SelField label="Менувач" value={addForm.transmission} onChange={v => setAddForm({...addForm, transmission: v})} options={TRANSMISSIONS.mk} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Набавна цена" value={addForm.purchase_price} onChange={v => setAddForm({...addForm, purchase_price: v})} num suffix="€" />
                  <Input label="Барана цена" value={addForm.list_price} onChange={v => setAddForm({...addForm, list_price: v})} num suffix="€" />
                </div>
                <button type="submit" disabled={!addForm.make || !addForm.model || !addForm.year || !addForm.list_price}
                  className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-400 text-gray-900 font-bold text-sm disabled:opacity-40">
                  Додај на залиха
                </button>
              </form>
            </div>
          )}

          {/* SALES */}
          {tab === 2 && (
            <div>
              <h2 className="text-xl font-display font-bold text-gray-900 mb-5">Продажби</h2>
              {soldCars.length === 0
                ? <div className="bg-white rounded-xl p-10 text-center border border-gray-100"><div className="text-3xl mb-2">📊</div><div className="text-gray-500">Нема евидентирани продажби</div></div>
                : <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead><tr className="bg-gray-50 border-b border-gray-100">
                        {['Возило', 'Набавна', 'Продажна', 'Профит', 'Датум'].map(h => (
                          <th key={h} className="px-3 py-2.5 text-left text-[10px] font-bold tracking-wider uppercase text-gray-400">{h}</th>
                        ))}
                      </tr></thead>
                      <tbody>
                        {soldCars.map(c => {
                          const p = (c.sale_price||0) - (c.purchase_price||0)
                          return (
                            <tr key={c.id} className="border-b border-gray-50">
                              <td className="px-3 py-2.5 font-semibold">{c.make} {c.model} ({c.year})</td>
                              <td className="px-3 py-2.5 text-gray-500">€{(c.purchase_price||0).toLocaleString()}</td>
                              <td className="px-3 py-2.5 font-bold">€{(c.sale_price||0).toLocaleString()}</td>
                              <td className={`px-3 py-2.5 font-bold ${p>0?'text-green-600':'text-red-500'}`}>€{p.toLocaleString()}</td>
                              <td className="px-3 py-2.5 text-gray-500">{c.date_sold}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
              }
            </div>
          )}

          {/* ANALYTICS */}
          {tab === 3 && (
            <div>
              <h2 className="text-xl font-display font-bold text-gray-900 mb-5">Аналитика</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-xl p-5 border border-gray-100">
                  <div className="text-[10px] font-bold tracking-wider uppercase text-gray-400 mb-3">Залиха по марка</div>
                  {Object.entries(activeCars.reduce((a,c) => { a[c.make]=(a[c.make]||0)+1; return a }, {})).sort((a,b) => b[1]-a[1]).map(([m,ct]) => (
                    <div key={m} className="flex items-center gap-2 mb-2">
                      <span className="w-20 text-xs text-gray-600">{m}</span>
                      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full" style={{width:`${(ct/activeCars.length)*100}%`}} />
                      </div>
                      <span className="text-xs font-bold text-gray-800 w-4 text-right">{ct}</span>
                    </div>
                  ))}
                  {activeCars.length === 0 && <p className="text-sm text-gray-400">Нема активни возила</p>}
                </div>
                <div className="bg-white rounded-xl p-5 border border-gray-100">
                  <div className="text-[10px] font-bold tracking-wider uppercase text-gray-400 mb-3">Клучни метрики</div>
                  {[
                    { l: 'Вкупна вредност', v: `€${activeCars.reduce((s,c)=>s+(c.list_price||0),0).toLocaleString()}` },
                    { l: 'Просечна цена', v: `€${activeCars.length ? Math.round(activeCars.reduce((s,c)=>s+(c.list_price||0),0)/activeCars.length).toLocaleString() : 0}` },
                    { l: 'Вкупен профит', v: `€${totalProfit.toLocaleString()}` },
                  ].map((m,i) => (
                    <div key={i} className="flex justify-between py-2.5 border-b border-gray-50 last:border-0">
                      <span className="text-sm text-gray-500">{m.l}</span>
                      <span className="text-sm font-bold text-gray-800">{m.v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl p-6 w-96 shadow-2xl" onClick={e => e.stopPropagation()}>
            {modal.type === 'edit' && (<>
              <h3 className="text-lg font-bold mb-4">✏️ Измени: {modal.car.make} {modal.car.model}</h3>
              <Input label="Километража" value={editForm.km} onChange={v => setEditForm({...editForm, km: v})} num />
              <Input label="Барана цена" value={editForm.list_price} onChange={v => setEditForm({...editForm, list_price: v})} num suffix="€" />
              <Input label="Набавна цена" value={editForm.purchase_price} onChange={v => setEditForm({...editForm, purchase_price: v})} num suffix="€" />
              <div className="flex gap-2 mt-4">
                <button onClick={handleSaveEdit} className="flex-1 py-2.5 rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-400 text-gray-900 font-bold text-sm">Зачувај</button>
                <button onClick={() => setModal(null)} className="px-4 py-2.5 rounded-lg border border-gray-200 text-gray-500 text-sm">Откажи</button>
              </div>
            </>)}
            {modal.type === 'sale' && (<>
              <h3 className="text-lg font-bold mb-4">💰 Продажба: {modal.car.make} {modal.car.model}</h3>
              <Input label="Продажна цена" value={saleForm.sale_price} onChange={v => setSaleForm({...saleForm, sale_price: v})} num suffix="€" />
              <div className="mt-3">
                <label className="text-[10px] font-semibold tracking-wider uppercase text-gray-400 block mb-1">Датум</label>
                <input type="date" value={saleForm.date_sold} onChange={e => setSaleForm({...saleForm, date_sold: e.target.value})}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:border-yellow-400 focus:outline-none" />
              </div>
              {saleForm.sale_price && modal.car.purchase_price && (
                <div className={`mt-3 p-2 rounded-lg text-center text-sm font-bold ${parseInt(saleForm.sale_price) > modal.car.purchase_price ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
                  Профит: €{(parseInt(saleForm.sale_price) - modal.car.purchase_price).toLocaleString()}
                </div>
              )}
              <button onClick={handleMarkSold} disabled={!saleForm.sale_price}
                className="w-full mt-4 py-2.5 rounded-lg bg-green-600 text-white font-bold text-sm disabled:opacity-40">
                Потврди продажба
              </button>
            </>)}
          </div>
        </div>
      )}
    </div>
  )
}

// Helpers
function Input({ label, value, onChange, num, suffix, dark }) {
  return (
    <div className="mb-3">
      <label className={`text-[10px] font-semibold tracking-wider uppercase ${dark ? 'text-gray-500' : 'text-gray-400'} block mb-1`}>{label}</label>
      <div className="relative">
        <input type="text" inputMode={num ? 'numeric' : 'text'} value={value}
          onChange={e => onChange(num ? e.target.value.replace(/[^\d]/g, '') : e.target.value)}
          className={`w-full px-3 py-2.5 rounded-lg border text-sm focus:outline-none ${dark ? 'border-[#1e2d42] bg-[#0d1520] text-gray-200 focus:border-yellow-400' : 'border-gray-200 bg-white text-gray-800 focus:border-yellow-400'}`} />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">{suffix}</span>}
      </div>
    </div>
  )
}
function SelField({ label, value, onChange, options, disabled }) {
  return (
    <div>
      <label className="text-[10px] font-semibold tracking-wider uppercase text-gray-400 block mb-1">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)} disabled={disabled}
        className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-white text-sm focus:border-yellow-400 focus:outline-none disabled:bg-gray-50 appearance-none">
        <option value="">—</option>{(options||[]).map(o => <option key={o}>{o}</option>)}
      </select>
    </div>
  )
}
function Btn({ icon, onClick }) {
  return <button onClick={onClick} className="w-7 h-7 rounded-md border border-gray-200 bg-white text-xs flex items-center justify-center hover:bg-gray-50">{icon}</button>
}
