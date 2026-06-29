import Link from 'next/link'
import { Package, MapPin, BarChart3, Users, Zap, Shield } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-900 text-white">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <Package className="h-7 w-7 text-blue-300" />
          <span className="text-xl font-bold">Roteirizador Express</span>
        </div>
        <div className="flex gap-3">
          <Link
            href="/login"
            className="px-4 py-2 text-sm font-medium text-blue-200 hover:text-white transition-colors"
          >
            Entrar
          </Link>
          <Link
            href="/cadastro"
            className="px-4 py-2 text-sm font-medium bg-blue-500 hover:bg-blue-400 rounded-lg transition-colors"
          >
            Começar grátis
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="max-w-7xl mx-auto px-6 pt-20 pb-32 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-800/50 rounded-full text-blue-300 text-sm mb-6 border border-blue-700">
          <Zap className="h-3.5 w-3.5" />
          Roteirização inteligente em tempo real
        </div>
        <h1 className="text-5xl font-extrabold tracking-tight mb-6 leading-tight">
          Gerencie suas entregas
          <br />
          <span className="text-blue-400">sem complicação</span>
        </h1>
        <p className="text-lg text-blue-200 max-w-2xl mx-auto mb-10">
          Importe sua planilha, distribua rotas para entregadores e acompanhe cada entrega
          em tempo real. Tudo num único lugar.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/cadastro"
            className="px-6 py-3 bg-blue-500 hover:bg-blue-400 text-white font-semibold rounded-xl transition-colors text-base"
          >
            Criar conta grátis
          </Link>
          <Link
            href="/login"
            className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl transition-colors text-base border border-white/20"
          >
            Já tenho conta
          </Link>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-24 text-left">
          {[
            {
              icon: MapPin,
              title: 'Rotas inteligentes',
              desc: 'Importe Excel/CSV e distribua automaticamente entre entregadores.',
            },
            {
              icon: BarChart3,
              title: 'BI em tempo real',
              desc: 'Acompanhe ranking, progresso e histórico de cada entregador.',
            },
            {
              icon: Shield,
              title: 'Multi-tenant seguro',
              desc: 'Cada empresa com dados completamente isolados e protegidos.',
            },
            {
              icon: Users,
              title: 'Gestão de entregadores',
              desc: 'Cadastre entregadores com nome, telefone e placa do veículo.',
            },
            {
              icon: Zap,
              title: 'App do entregador',
              desc: 'Entregadores veem suas rotas, marcam entregas e abrem Maps/Waze.',
            },
            {
              icon: Package,
              title: 'Histórico completo',
              desc: 'Consulte o histórico de entregas por dia, rota ou entregador.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="p-6 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-colors"
            >
              <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center mb-4">
                <Icon className="h-5 w-5 text-blue-400" />
              </div>
              <h3 className="font-semibold text-white mb-2">{title}</h3>
              <p className="text-blue-300 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
