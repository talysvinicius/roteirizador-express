'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Upload, FileSpreadsheet, X, CheckCircle2 } from 'lucide-react'
import * as XLSX from 'xlsx'
import { createClient } from '@/lib/supabase/client'

type ParsedDelivery = {
  sequence_number: number
  recipient_name: string
  recipient_phone: string
  address: string
  city: string
  state: string
  zip_code: string
  notes: string
}

const EXPECTED_COLUMNS = [
  'sequencia', 'nome', 'telefone', 'endereco', 'cidade', 'estado', 'cep', 'observacoes'
]

function normalizeKey(key: string) {
  return key
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

const columnMap: Record<string, keyof ParsedDelivery> = {
  sequencia: 'sequence_number',
  seq: 'sequence_number',
  numero: 'sequence_number',
  nome: 'recipient_name',
  destinatario: 'recipient_name',
  cliente: 'recipient_name',
  telefone: 'recipient_phone',
  fone: 'recipient_phone',
  celular: 'recipient_phone',
  endereco: 'address',
  logradouro: 'address',
  rua: 'address',
  cidade: 'city',
  municipio: 'city',
  estado: 'state',
  uf: 'state',
  cep: 'zip_code',
  observacoes: 'notes',
  obs: 'notes',
  observacao: 'notes',
}

function parseSheet(data: Record<string, unknown>[]): ParsedDelivery[] {
  return data.map((row, idx) => {
    const delivery: Partial<ParsedDelivery> = { sequence_number: idx + 1 }
    for (const [rawKey, value] of Object.entries(row)) {
      const normalized = normalizeKey(rawKey)
      const field = columnMap[normalized]
      if (field) {
        (delivery as Record<string, unknown>)[field] = value ?? ''
      }
    }
    return {
      sequence_number: Number(delivery.sequence_number) || idx + 1,
      recipient_name: String(delivery.recipient_name || ''),
      recipient_phone: String(delivery.recipient_phone || ''),
      address: String(delivery.address || ''),
      city: String(delivery.city || ''),
      state: String(delivery.state || ''),
      zip_code: String(delivery.zip_code || ''),
      notes: String(delivery.notes || ''),
    }
  }).filter((d) => d.recipient_name && d.address)
}

export default function NovaRotaPage() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({ name: '', delivery_date: '' })
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<ParsedDelivery[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setError('')

    const reader = new FileReader()
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer)
        const wb = XLSX.read(data, { type: 'array' })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)
        const parsed = parseSheet(json)
        if (parsed.length === 0) {
          setError('Nenhuma entrega válida encontrada na planilha. Verifique os cabeçalhos.')
          setPreview([])
        } else {
          setPreview(parsed)
        }
      } catch {
        setError('Erro ao ler o arquivo. Verifique se é um Excel ou CSV válido.')
      }
    }
    reader.readAsArrayBuffer(f)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (preview.length === 0) { setError('Importe um arquivo com entregas válidas.'); return }
    if (!form.name || !form.delivery_date) { setError('Preencha o nome e a data da rota.'); return }

    setLoading(true)
    setError('')

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Sessão expirada.'); setLoading(false); return }

    const { data: profileRows } = await supabase
      .from('profiles')
      .select('tenant_id')
      .eq('id', user.id)
      .returns<{ tenant_id: string }[]>()
      .limit(1)

    const tenantId = profileRows?.[0]?.tenant_id
    if (!tenantId) { setError('Perfil não encontrado.'); setLoading(false); return }

    // Create route via API to avoid type inference issues on client
    const routeRes = await fetch('/api/routes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tenant_id: tenantId,
        name: form.name,
        delivery_date: form.delivery_date,
        created_by: user.id,
      }),
    })
    const routeData = await routeRes.json()
    if (!routeRes.ok) { setError(routeData.error ?? 'Erro ao criar rota.'); setLoading(false); return }
    const route = routeData as { id: string }

    // Insert deliveries via API
    const deliveries = preview.map((d) => ({
      ...d,
      tenant_id: tenantId,
      route_id: route.id,
    }))

    const deliveriesRes = await fetch('/api/deliveries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deliveries }),
    })
    if (!deliveriesRes.ok) {
      const d = await deliveriesRes.json()
      setError(d.error ?? 'Erro ao salvar entregas.')
      setLoading(false)
      return
    }

    router.push(`/dashboard/rotas/${route.id}`)
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/rotas" className="p-1.5 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Importar rota</h1>
          <p className="text-gray-500 text-sm mt-0.5">Upload de planilha Excel ou CSV</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Route info */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-4">
          <h2 className="font-semibold text-gray-900">Informações da rota</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Nome da rota <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Ex: Rota Centro"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label htmlFor="delivery_date" className="block text-sm font-medium text-gray-700 mb-1">
                Data de entrega <span className="text-red-500">*</span>
              </label>
              <input
                id="delivery_date"
                type="date"
                required
                value={form.delivery_date}
                onChange={(e) => setForm((p) => ({ ...p, delivery_date: e.target.value }))}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* File upload */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-4">
          <h2 className="font-semibold text-gray-900">Planilha de entregas</h2>

          <div
            className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleFileChange}
            />
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <FileSpreadsheet className="h-8 w-8 text-green-600" />
                <div className="text-left">
                  <p className="font-medium text-gray-900">{file.name}</p>
                  <p className="text-sm text-gray-500">{preview.length} entregas encontradas</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setFile(null); setPreview([]); if (fileRef.current) fileRef.current.value = '' }}
                  className="ml-2 p-1 text-gray-400 hover:text-red-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-3" />
                <p className="font-medium text-gray-700">Clique para selecionar o arquivo</p>
                <p className="text-sm text-gray-500 mt-1">.xlsx, .xls ou .csv</p>
              </>
            )}
          </div>

          {/* Column guide */}
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs font-medium text-gray-600 mb-2">Colunas reconhecidas na planilha:</p>
            <div className="flex flex-wrap gap-1.5">
              {EXPECTED_COLUMNS.map((col) => (
                <span key={col} className="px-2 py-0.5 bg-white border border-gray-200 rounded text-xs text-gray-600 font-mono">
                  {col}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Preview */}
        {preview.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <span className="font-medium text-sm text-gray-900">
                Prévia — {preview.length} entregas
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-50">
                    {['#', 'Destinatário', 'Endereço', 'Cidade'].map((h) => (
                      <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {preview.slice(0, 10).map((d, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-2.5 text-gray-500">{d.sequence_number}</td>
                      <td className="px-4 py-2.5 font-medium text-gray-900">{d.recipient_name}</td>
                      <td className="px-4 py-2.5 text-gray-600">{d.address}</td>
                      <td className="px-4 py-2.5 text-gray-600">{d.city}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.length > 10 && (
                <p className="text-xs text-gray-500 px-4 py-2 bg-gray-50 text-center">
                  +{preview.length - 10} entregas não exibidas
                </p>
              )}
            </div>
          </div>
        )}

        {error && (
          <p className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-lg">{error}</p>
        )}

        <div className="flex gap-3">
          <Link
            href="/dashboard/rotas"
            className="flex-1 py-2.5 text-center border border-gray-300 text-gray-700 font-medium rounded-lg text-sm hover:bg-gray-50 transition-colors"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={loading || preview.length === 0}
            className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold rounded-lg text-sm transition-colors"
          >
            {loading ? 'Importando...' : `Importar ${preview.length} entregas`}
          </button>
        </div>
      </form>
    </div>
  )
}
