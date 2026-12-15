"use client";

import { useEffect, useState, FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { buscarGerentePorEmail } from "@/lib/gerente";
import "../recuperar-senha/recuperar-senha.css";

export default function RedefinirSenhaPage() {
  const [pronto, setPronto] = useState(false);
  const [linkInvalido, setLinkInvalido] = useState(false);
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [sucesso, setSucesso] = useState(false);
  const [ehGerente, setEhGerente] = useState(false);

  useEffect(() => {
    const url = window.location;
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    const query = new URLSearchParams(url.search);

    // Link já usado ou expirado: o Supabase devolve o erro na própria URL
    if (hash.has("error") || query.has("error")) {
      setLinkInvalido(true);
      return;
    }

    const { data } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === "PASSWORD_RECOVERY") setPronto(true);
    });

    // Leitura manual da sessão, caso o Supabase não a detecte sozinho
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");

    if (hash.get("type") === "recovery" && accessToken && refreshToken) {
      supabase.auth
        .setSession({ access_token: accessToken, refresh_token: refreshToken })
        .then(({ error }) => {
          if (error) setLinkInvalido(true);
          else setPronto(true);
        });
    } else {
      supabase.auth.getSession().then(({ data: dados }) => {
        if (dados.session) setPronto(true);
      });
    }

    return () => data.subscription.unsubscribe();
  }, []);

  async function handleSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setMensagem("");
    setSucesso(false);

    if (senha !== confirmarSenha) {
      setMensagem("As senhas não são iguais.");
      return;
    }

    setCarregando(true);

    const { data, error } = await supabase.auth.updateUser({ password: senha });

    if (error) {
      setMensagem(
        "Não foi possível alterar a senha. Use no mínimo 12 caracteres, com letras maiúsculas e minúsculas, números e símbolos.",
      );
    } else {
      // Descobre se a conta é de gerente antes de encerrar a sessão
      let gerente = false;
      const emailUsuario = data.user?.email;

      if (emailUsuario) {
        try {
          gerente = !!(await buscarGerentePorEmail(emailUsuario));
        } catch {
          gerente = false;
        }
      }

      await supabase.auth.signOut();

      setEhGerente(gerente);
      setSucesso(true);
      setMensagem(
        gerente
          ? "Senha alterada com sucesso! Você já pode fazer login."
          : "Senha alterada com sucesso! Volte ao aplicativo e faça login com a nova senha.",
      );
    }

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
        <h2>Defina sua nova senha</h2>

        {!pronto ? (
          <p id="mensagem" className="erro">
            {linkInvalido
              ? "Link inválido ou expirado. Peça um novo link em 'Esqueci minha senha'."
              : "Abra esta página pelo link enviado ao seu e-mail."}
          </p>
        ) : (
          !sucesso && (
            <form onSubmit={handleSubmit}>
              <label htmlFor="senha">Nova senha</label>
              <div className="senha-container">
                <input
                  type="password"
                  id="senha"
                  placeholder="Digite a nova senha"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  required
                />
              </div>

              <label htmlFor="confirmarSenha">Confirmar nova senha</label>
              <div className="senha-container">
                <input
                  type="password"
                  id="confirmarSenha"
                  placeholder="Digite a senha novamente"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="acessar" disabled={carregando}>
                {carregando ? "Salvando..." : "Salvar nova senha"}
              </button>
            </form>
          )
        )}

        {pronto && (
          <p id="mensagem" className={sucesso ? "sucesso" : "erro"}>
            {mensagem}
          </p>
        )}

        {sucesso && ehGerente && (
          <p className="cadastro">
            <Link href="/login">Voltar para o login</Link>
          </p>
        )}
      </div>
    </div>
  );
}
