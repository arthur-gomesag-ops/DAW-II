// Mensagem única e genérica: não revela qual regra foi violada.
export const ERRO_ENTRADA =
  "Dados inválidos. Verifique os campos e tente novamente.";

export type Campo =
  | "nome"
  | "cpf"
  | "telefone"
  | "email"
  | "tipo"
  | "subtipo"
  | "recurso"
  | "quantidade";

// 1) Lista de permissão: cada campo só aceita o formato esperado.
const PERMITIDO: Record<Campo, RegExp> = {
  nome: /^[A-Za-zÀ-ÖØ-öø-ÿ'. -]{2,100}$/,
  cpf: /^\d{11}$/,
  telefone: /^\d{10,11}$/,
  email: /^[^\s@<>'";]+@[^\s@<>'";]+\.[^\s@<>'";]{2,}$/,
  tipo: /^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ]{2,60}$/,
  subtipo: /^[A-Za-zÀ-ÖØ-öø-ÿ0-9 .,()\/-]{2,80}$/,
  recurso: /^[A-Za-zÀ-ÖØ-öø-ÿ0-9 .,()\/-]{2,80}$/,
  quantidade: /^\d{1,6}(\.\d{1,3})?$/,
};

// 2) Detecção de padrões de SQL e JavaScript (camada complementar).
const PADROES_SUSPEITOS: RegExp[] = [
  /(--|\/\*|\*\/|;)/,
  /\b(select|insert|update|delete|drop|alter|truncate|union|exec|execute|create|grant|revoke|pg_sleep|information_schema|pg_catalog)\b/i,
  /\b(or|and)\b\s+['"\d]*\s*=\s*['"\d]*/i,
  /<\s*\/?\s*(script|iframe|img|svg|object|embed|link|style)/i,
  /javascript\s*:|on\w+\s*=/i,
  /\b(eval|Function|setTimeout|setInterval|require|import|process|constructor)\s*\(/i,
  /\$\{|`/,
];

export function pareceInjecao(valor: string): boolean {
  return PADROES_SUSPEITOS.some((p) => p.test(valor));
}

function normalizar(campo: Campo, valor: string): string {
  const v = valor.normalize("NFC").trim().replace(/\s+/g, " ");
  if (campo === "cpf" || campo === "telefone") return v.replace(/\D/g, "");
  if (campo === "quantidade") return v.replace(",", ".");
  return v;
}

export type Resultado =
  | { ok: true; valor: string }
  | { ok: false; erro: string };

export function validarCampo(campo: Campo, valor: unknown): Resultado {
  if (typeof valor !== "string") return { ok: false, erro: ERRO_ENTRADA };

  const limpo = normalizar(campo, valor);

  // Checa o texto original também, para não mascarar payload em campos numéricos.
  if (
    pareceInjecao(valor) ||
    pareceInjecao(limpo) ||
    !PERMITIDO[campo].test(limpo)
  ) {
    // Só no console do desenvolvedor; o usuário recebe a mensagem genérica.
    console.warn(`[seguranca] entrada recusada no campo "${campo}"`);
    return { ok: false, erro: ERRO_ENTRADA };
  }

  return { ok: true, valor: limpo };
}
