import React, { useState } from 'react';
import { Lock, ShieldCheck, AlertCircle, Mail } from 'lucide-react';
import { PerfilUsuario } from '../types/personaliza';

interface LoginScreenProps {
  onLoginGoogle: () => Promise<void>;
  onLoginEmailSenha: (email: string, senha: string) => Promise<void>;
  onEntrarModoDemo?: (perfil: PerfilUsuario) => void;
  erroAuth: string | null;
  carregando: boolean;
}

export function LoginScreen({
  onLoginGoogle,
  onLoginEmailSenha,
  erroAuth,
  carregando,
}: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarEmailSenha, setMostrarEmailSenha] = useState(false);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !senha) return;
    await onLoginEmailSenha(email, senha);
  }

  return (
    <div className="min-h-screen bg-[#F6F3EE] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 bg-white rounded-2xl border border-[#E5DDD5] shadow-sm overflow-hidden">
        {/* Painel esquerdo */}
        <div className="bg-[#3E2723] text-white p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full text-xs font-medium tracking-wide mb-6">
              <ShieldCheck className="w-4 h-4 text-[#D7CCC8]" />
              ACESSO RESTRITO — CONTAS AUTORIZADAS
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Personaliza</h1>
            <p className="text-xs uppercase tracking-[0.2em] text-[#D7CCC8] mt-1">
              Central de Pedidos e Produção
            </p>
            <p className="text-sm text-[#EFE9E1]/85 mt-6 leading-relaxed">
              Gestão completa do ciclo de vida dos pedidos personalizados: venda, análise técnica,
              produção, expedição, entrega, Lead Time Interno e indicador OTIF.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-white/15 space-y-2 text-xs text-[#D7CCC8]">
            <p className="font-semibold text-white">Segurança de acesso:</p>
            <p>• Somente o Gmail do Administrador e os 5 acessos cadastrados podem entrar.</p>
            <p>• Permissões validadas diretamente no Firebase.</p>
          </div>
        </div>

        {/* Painel direito — Somente Login Real */}
        <div className="p-8 flex flex-col justify-center space-y-6">
          <div>
            <h2 className="text-xl font-bold text-[#3E2723]">Entrar no sistema</h2>
            <p className="text-sm text-[#795548] mt-1">
              Faça login com seu Gmail autorizado ou e-mail e senha cadastrados.
            </p>
          </div>

          {erroAuth && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{erroAuth}</span>
            </div>
          )}

          <div className="space-y-4">
            <button
              type="button"
              disabled={carregando}
              onClick={onLoginGoogle}
              className="w-full flex items-center justify-center gap-3 bg-[#4E342E] hover:bg-[#3E2723] text-white font-medium py-3 px-4 rounded-xl transition disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              {carregando ? 'Verificando acesso...' : 'Entrar com conta Google (Gmail)'}
            </button>

            <button
              type="button"
              onClick={() => setMostrarEmailSenha((v) => !v)}
              className="w-full text-xs text-[#6D4C41] hover:underline flex items-center justify-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              {mostrarEmailSenha ? 'Ocultar login por e-mail e senha' : 'Entrar com e-mail e senha'}
            </button>

            {mostrarEmailSenha && (
              <form onSubmit={handleEmailSubmit} className="space-y-3 pt-2 border-t border-[#EFE9E1]">
                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">E-mail</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu.email@gmail.com"
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm focus:outline-none focus:border-[#4E342E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">Senha</label>
                  <input
                    type="password"
                    required
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm focus:outline-none focus:border-[#4E342E]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={carregando}
                  className="w-full bg-[#6D4C41] hover:bg-[#4E342E] text-white text-sm font-medium py-2.5 rounded-lg transition disabled:opacity-50"
                >
                  Entrar
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}