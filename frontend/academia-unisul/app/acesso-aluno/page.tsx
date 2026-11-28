"use client";

import { useState, type SyntheticEvent } from "react";
import type { Treino } from "../components/BoxTreino";
import { apiFetch } from "../lib/api";

type TreinoApi = {
  exercicios: {
    id_treino: number;
    id_set: number;
    nome: string;
    sets: { sets: number; repeticoes: number };
  }[];
};
type AlunoView = { id: number; treinos: Treino[] };

export default function AlunoPage() {
  const [entrada, setEntrada] = useState("");
  const [aluno, setAluno] = useState<AlunoView | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [buscando, setBuscando] = useState(false);

  async function buscar(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    setAluno(null);
    setAberto(null);

    const digitos = entrada.replace(/\D/g, "");
    if (!digitos) {
      setErro("Informe o seu ID");
      return;
    }
    if (digitos.length > 9) {
      setErro("Informe o seu ID (número de matrícula), não o CPF");
      return;
    }

    setBuscando(true);
    try {
      const rt = await apiFetch(`/api/treinos/${digitos}`);
      if (rt.status === 404) {
        setErro("Aluno não encontrado");
        return;
      }
      if (!rt.ok) throw new Error();
      const { treinos }: { treinos: TreinoApi[] } = await rt.json();

      setAluno({
        id: Number(digitos),
        treinos: treinos.map((t, i) => ({
          id: "ABC"[i],
          nome: `Treino ${"ABC"[i]}`,
          exercicios: t.exercicios.map((ex) => ({
            idSet: ex.id_set,
            idTreino: ex.id_treino,
            nome: ex.nome,
            series: ex.sets.sets,
            repeticoes: ex.sets.repeticoes,
          })),
        })),
      });
    } catch {
      setErro("Não foi possível buscar. Tente de novo");
    } finally {
      setBuscando(false);
    }
  }

  async function imprimir(t: Treino) {
    if (!aluno) return;

    const idTreino = t.exercicios[0]?.idTreino;
    if (idTreino === undefined) return;

    try {
      await apiFetch("/api/historico-treinos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_membro: aluno.id, id_treino: idTreino }),
      });
    } catch {
      
    }

    
    window.addEventListener("afterprint", () => window.location.reload(), { once: true });
    window.print();
  }

  const treinoAberto = aluno?.treinos.find((t) => t.id === aberto) ?? null;

  return (
    <main style={{ margin: "10vh auto" }}>
    
      <div className="print:hidden">
        <header className="main-header">
          <h1>ACADEMIA UNISUL</h1>
          <p>Imprimir treino</p>
        </header>

        <div className="mx-auto mt-10 w-full max-w-sm px-4">
          <form onSubmit={buscar} className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
              placeholder="Informe seu ID"
              className="w-full border border-black px-2 py-1"
            />
            <button
              type="submit"
              disabled={buscando}
              aria-label="Buscar"
              className="h-8 w-8 shrink-0 rounded-full border border-black bg-blue-300 font-bold hover:bg-blue-400 disabled:opacity-50"
            >
              {buscando ? "…" : "→"}
            </button>
          </form>

          {erro && (
            <p className="mt-3 text-center text-sm font-bold text-red-600">{erro}</p>
          )}

          {aluno && (
            <>
              <p className="mt-6 text-center font-bold">Aluno nº {aluno.id}</p>

              <div className="mt-3 space-y-1">
                {aluno.treinos.map((t) => {
                  const isOpen = aberto === t.id;
                  return (
                    <div key={t.id} className="border border-black">
                      <button
                        type="button"
                        onClick={() => setAberto(isOpen ? null : t.id)}
                        className="flex w-full items-center justify-between bg-blue-100 px-3 py-1 text-sm font-bold"
                      >
                        <span>{t.nome}</span>
                        <span className="text-xs">{isOpen ? "^" : "v"}</span>
                      </button>

                      {isOpen && (
                        <div className="bg-white p-2">
                          {t.exercicios.length === 0 ? (
                            <p className="text-center text-sm text-gray-500">
                              Nenhum exercício neste treino ainda
                            </p>
                          ) : (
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
                          )}
                          <button
                            type="button"
                            onClick={() => imprimir(t)}
                            disabled={t.exercicios.length === 0}
                            className="mx-auto mt-2 block text-sm font-bold hover:underline disabled:opacity-40"
                          >
                            Imprimir Treino
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {aluno && treinoAberto && (
        <section className="hidden print:block">
          <h1 className="text-2xl font-bold">ACADEMIA UNISUL</h1>
          <p className="mt-2">Aluno nº {aluno.id}</p>
          <h2 className="mt-4 text-xl font-bold">{treinoAberto.nome}</h2>
          <ul className="mt-2 space-y-1">
            {treinoAberto.exercicios.map((ex) => (
              <li key={ex.idSet}>
                {ex.nome} — {ex.series} séries x {ex.repeticoes} repetições
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}