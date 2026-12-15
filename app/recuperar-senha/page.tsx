"use client";

import { useState, FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import "./recuperar-senha.css";

const MENSAGEM_GENERICA =
  "Se o e-mail informado estiver cadastrado, enviaremos as instruções de recuperação.";

export default function RecuperarSenhaPage() {
  const [email, setEmail] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState("");

  async function handleSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setMensagem("");
    setCarregando(true);

    // O resultado é ignorado de propósito: e-mail existente, inexistente
    // ou erro geram exatamente a mesma resposta para o usuário.
    await supabase.auth
      .resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/redefinir-senha`,
      })
      .catch(() => {});

    setMensagem(MENSAGEM_GENERICA);
    setCarregando(false);
  }

  return (
    <div className="container-login">
      <div className="lado-esquerdo">
        <Image
          src="/imagens/logo.png"
          alt="Logo TRSS"
          width={190}
          height={190}
          priority
        />
        <h1>Seja bem vindo ao TRSS!</h1>
      </div>

      <div className="caixa-login">
        <h2>Recupere sua senha</h2>

        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email</label>
          <div className="email-container">
            <input
              type="email"
              id="email"
              placeholder="Digite seu email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="acessar" disabled={carregando}>
            {carregando ? "Enviando..." : "Enviar instruções"}
          </button>
        </form>

        <p id="mensagem" className="sucesso">
          {mensagem}
        </p>

        <p className="cadastro">
          <Link href="/login">Voltar para o login</Link>
        </p>
      </div>
    </div>
  );
}
