'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function NovoEntregadorPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    vehicle_plate: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const supabase = createClient()

    // Get current user's tenant_id
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Sessão expirada.'); setLoading(false); return }

    const { data: currentProfile } = await supabase
      .from('profiles')
      .select('tenant_id')
      .eq('id', user.id)
      .returns<{ tenant_id: string }[]>()
      .limit(1)

    const tenantId = currentProfile?.[0]?.tenant_id
    if (!tenantId) { setError('Perfil não encontrado.'); setLoading(false); return }

    // Create auth user for entregador via API route
    const res = await fetch('/api/entregadores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: form.email,
        password: form.password,
        full_name: form.full_name,
        phone: form.phone,
        vehicle_plate: form.vehicle_plate,
        tenant_id: tenantId,
      }),
    })

    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Erro ao cadastrar entregador.')
      setLoading(false)
      return
    }

    router.push('/dashboard/entregadores')
  }

  return (
    <div className="max-w-lg space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/entregadores" className="p-1.5 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Novo entregador</h1>
          <p className="text-gray-500 text-sm mt-0.5">Cadastre um novo membro da equipe</p>
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { name: 'full_name', label: 'Nome completo', type: 'text', placeholder: 'João Silva', required: true },
            { name: 'email', label: 'Email', type: 'email', placeholder: 'joao@email.com', required: true },
            { name: 'password', label: 'Senha de acesso', type: 'password', placeholder: 'Mínimo 6 caracteres', required: true },
            { name: 'phone', label: 'Telefone', type: 'tel', placeholder: '(11) 99999-9999', required: false },
            { name: 'vehicle_plate', label: 'Placa do veículo', type: 'text', placeholder: 'ABC-1234', required: false },
          ].map(({ name, label, type, placeholder, required }) => (
            <div key={name}>
              <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
              </label>
              <input
                id={name}
                name={name}
                type={type}
                required={required}
                minLength={name === 'password' ? 6 : undefined}
                value={form[name as keyof typeof form]}
                onChange={handleChange}
                placeholder={placeholder}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          ))}

          {error && (
            <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
          )}

          <div className="flex gap-3 pt-2">
            <Link
              href="/dashboard/entregadores"
              className="flex-1 py-2.5 text-center border border-gray-300 text-gray-700 font-medium rounded-lg text-sm hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold rounded-lg text-sm transition-colors"
            >
              {loading ? 'Cadastrando...' : 'Cadastrar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
