"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "../lib/api";

export type ExercicioDoTreino = {
  idSet: number;
  idTreino: number;
  nome: string;
  series: number;
  repeticoes: number;
};
export type Treino = { id: string; nome: string; exercicios: ExercicioDoTreino[] };


export type Assinatura = { dataFinal: string; ativa: boolean } | null; //null = sem assinatura
export type Atividade = { id: number; treino: string; data: string; hora: string };
export type Aluno = {
  id: number;
  nome: string;
  matricula: string;
  treinos: Treino[];
  assinatura: Assinatura;
  historico: Atividade[];
};

const formatarData = (dia: string) => {
  const [a, m, d] = dia.split("-");
  return `${d}/${m}/${a}`;
};

export default function BoxTreino({
  aluno,
  onRenovar,
  renovando = false,
  onExcluir,
}: {
  aluno: Aluno | null;
  onRenovar?: (meses: number) => void;
  renovando?: boolean;
  onExcluir?: () => void;
}) {
  const [aberto, setAberto] = useState<string | null>(null);

  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState({ name: "", cpf: "", telefone: "", address: "" });
  const [erroEdit, setErroEdit] = useState("");
  const [salvando, setSalvando] = useState(false);

  const pega = (o: Record<string, unknown>, nome: string) => {
    const k = Object.keys(o).find((x) => x.toLowerCase() === nome);
    return k ? String(o[k] ?? "") : "";
  };

  async function abrirEdicao() {
    if (!aluno) return;
    setErroEdit("");
    setEditando(true);
    const res = await apiFetch(`/api/clientes/${aluno.id}`);
    if (!res.ok) {
      setErroEdit("Não foi possível carregar os dados do aluno");
      return;
    }
    const d: Record<string, unknown> = await res.json();
    setForm({
      name: pega(d, "nome"),
      cpf: pega(d, "cpf"),
      telefone: pega(d, "telefone"),
      address: pega(d, "endereco"),
    });
  }

  async function salvarDados(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!aluno) return;
    const cpf = form.cpf.replace(/\D/g, "");
    if (!form.name.trim() || cpf.length !== 11) {
      setErroEdit("Informe o nome e um CPF com 11 dígitos");
      return;
    }
    setSalvando(true);
    setErroEdit("");
    const res = await apiFetch(`/api/clientes/${aluno.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, name: form.name.trim(), cpf }),
    });
    setSalvando(false);
    if (res.status === 409) {
      setErroEdit("Já existe um aluno com esse CPF");
      return;
    }
    if (!res.ok) {
      setErroEdit("Não foi possível salvar");
      return;
    }
    window.location.reload();
  }

  if (!aluno) {
    return (
      <section className="flex h-[32rem] items-center justify-center rounded-lg border border-black bg-white text-gray-500">
        Selecione um aluno
      </section>
    );
  }

  return (
    <section className="flex h-[32rem] flex-col rounded-lg border border-black bg-white">
      <div className="flex items-center justify-between border-b border-black p-3">
        <h2 className="text-lg font-bold">{aluno.nome}</h2>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={abrirEdicao}
            className="border border-black px-3 text-xs font-bold hover:bg-gray-100"
          >
            Editar dados
          </button>
          <button
            type="button"
            onClick={onExcluir}
            className="border border-black px-3 text-xs font-bold hover:bg-red-100"
          >
            Excluir aluno
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        
        {editando && (
          <form onSubmit={salvarDados} className="space-y-1 border border-black bg-yellow-50 p-2">
            <h3 className="font-bold">Editar dados</h3>
            {(
              [
                ["name", "Nome"],
                ["cpf", "CPF"],
                ["telefone", "Telefone"],
                ["address", "Endereço"],
              ] as const
            ).map(([campo, rotulo]) => (
              <input
                key={campo}
                value={form[campo]}
                onChange={(e) => setForm({ ...form, [campo]: e.target.value })}
                placeholder={rotulo}
                className="w-full border border-black px-2 py-1 text-sm"
              />
            ))}
            {erroEdit && <p className="text-xs font-bold text-red-600">{erroEdit}</p>}
            <div className="flex gap-1">
              <button
                type="submit"
                disabled={salvando}
                className="border border-black bg-blue-300 px-3 text-xs font-bold hover:bg-blue-400 disabled:opacity-50"
              >
                {salvando ? "Salvando…" : "Salvar"}
              </button>
              <button
                type="button"
                onClick={() => setEditando(false)}
                className="border border-black px-3 text-xs font-bold hover:bg-gray-100"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {/* treino */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <h3 className="font-bold">Treino</h3>
            <Link href={`/addwo/${aluno.id}`} className="border border-black px-3 text-xs font-bold">
              Editar
            </Link>
          </div>

          <div className="space-y-1">
            {aluno.treinos.map((t) => {
              const isOpen = aberto === t.id;
              return (
                <div key={t.id} className="border border-black">
                  <button
                    type="button"
                    onClick={() => setAberto(isOpen ? null : t.id)}
                    className="flex w-full items-center justify-between bg-blue-100 px-3 py-1 font-bold"
                  >
                    <span>{t.nome}</span>
                    <span className="text-xs">{isOpen ? "^" : "v"}</span>
                  </button>

                  {isOpen && (
                    <div className="bg-white p-2">
                      <ul className="pl-10">
                        {t.exercicios.map((ex) => (
                          <li key={ex.idSet}>
                            {ex.nome}
                            <span className="ml-2 text-xs text-gray-600">
                              {ex.series}x {ex.repeticoes}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* assinatura */}
        <div className="border-t border-black pt-2">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="font-bold">Assinatura</h3>
            <button
              type="button"
              disabled={renovando}
              onClick={() => onRenovar?.(1)}
              className="border border-black px-3 text-xs font-bold hover:bg-gray-100 disabled:opacity-50"
            >
              {aluno.assinatura ? "Renovar +1 mês" : "Ativar 1 mês"}
            </button>
          </div>

          {aluno.assinatura ? (
            <p
              className={`border border-black px-3 py-1 text-xs font-bold ${aluno.assinatura.ativa ? "bg-green-100" : "bg-red-200"
                }`}
            >
              {aluno.assinatura.ativa ? "ATIVA" : "VENCIDA"} · válida até{" "}
              {formatarData(aluno.assinatura.dataFinal)}
            </p>
          ) : (
            <p className="border border-black bg-yellow-100 px-3 py-1 text-xs font-bold">
              SEM ASSINATURA
            </p>
          )}
          <div className="border-b border-black pb-2" />
        </div>

        {/* historico de atv */}
        <div>
          <h3 className="mb-1 font-bold">Histórico de atividades</h3>
          <ul className="space-y-1">
            {aluno.historico.map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between border border-black bg-blue-100 px-3 py-1 text-xs font-bold"
              >
                <span>{h.treino}</span>
                <span>
                  {h.data} <span className="text-[10px] font-normal">{h.hora}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}