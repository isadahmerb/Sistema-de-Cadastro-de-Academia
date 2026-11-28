"use client";

import { useEffect, useState } from "react";
import ListCard, { type ListItem } from "../components/ListCard";
import BoxTreino, { type Aluno, type Assinatura, type Atividade, type Treino } from "../components/BoxTreino";
import { apiFetch } from "../lib/api";

type Membro = { id: number; nome: string; fichas: (number | null)[] };
type HistoricoApi = { id: number; id_membro: number; id_treino: number; dia: string };
type Detalhe = { id: number; treinos: Treino[]; historico: Atividade[]; assinatura: Assinatura };

type TreinoApi = {
    exercicios: {
        id_treino: number;
        id_set: number;
        nome: string;
        sets: { sets: number; repeticoes: number };
    }[];
};


const campo = (o: Record<string, unknown>, nome: string) =>
    o[Object.keys(o).find((k) => k.toLowerCase() === nome) ?? ""];

const idOuNull = (v: unknown) => (v == null ? null : Number(v));


const formatarData = (dia: string) => {
    const [a, m, d] = dia.split("-");
    return `${d}/${m}/${a}`;
};
const parseDia = (s: string) => {
    const [a, m, d] = s.split("-").map(Number);
    return new Date(a, m - 1, d);
};

const paraISO = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const somarMeses = (d: Date, n: number) => {
    const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
    const ultimo = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
    r.setDate(Math.min(d.getDate(), ultimo));
    return r;
};

export default function HomePage() {
    const [membros, setMembros] = useState<Membro[]>([]);
    const [alunoId, setAlunoId] = useState<number | null>(null);
    const [detalhe, setDetalhe] = useState<Detalhe | null>(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [renovando, setRenovando] = useState(false);

    // lista de alunos
    useEffect(() => {
        apiFetch("/api/clientes")
            .then((r) => {
                if (!r.ok) throw new Error();
                return r.json();
            })
            .then((lista: Record<string, unknown>[]) =>
                setMembros(
                    lista.map((m) => ({
                        id: Number(campo(m, "id")),
                        nome: String(campo(m, "nome")),
                        fichas: ["id_treino_a", "id_treino_b", "id_treino_c"].map((k) =>
                            idOuNull(campo(m, k))
                        ),
                    }))
                )
            )
            .catch(() => setErro("Não foi possível carregar os alunos."))
            .finally(() => setCarregando(false));
    }, []);

    // treinos e histórico do aluno selecionado
    useEffect(() => {
        if (alunoId === null) return;
        const id = alunoId;
        let cancelado = false;
        const fichas = membros.find((m) => m.id === id)?.fichas ?? [];

        async function carregar() {
            const [rt, rh, ra] = await Promise.all([
                apiFetch(`/api/treinos/${id}`),
                apiFetch(`/api/historico-treinos?id_membro=${id}`),
                apiFetch(`/api/assinaturas/${id}`),
            ]);
            if (!rt.ok) throw new Error();
            const { treinos }: { treinos: TreinoApi[] } = await rt.json();


            let historico: Atividade[] = [];
            if (rh.ok) {
                const regs: HistoricoApi[] = await rh.json();
                historico = regs.slice(0, 20).map((h) => {
                    const i = fichas.indexOf(h.id_treino);
                    return {
                        id: h.id,
                        treino: i >= 0 ? `Treino ${"ABC"[i]}` : "Treino",
                        data: formatarData(h.dia),
                        hora: "",
                    };
                });
            }

            let assinatura: Assinatura = null;
            if (ra.ok) {
                const a = await ra.json();
                assinatura = { dataFinal: String(a.data_final), ativa: Boolean(a.ativa) };
            }

            if (cancelado) return;
            setDetalhe({
                id,
                historico,
                assinatura,
                treinos: treinos.map((t, i) => ({
                    id: "ABC"[i],
                    nome: `Treino ${"ABC"[i]}`,
                    exercicios: t.exercicios.map((e) => ({
                        idSet: e.id_set,
                        idTreino: e.id_treino,
                        nome: e.nome,
                        series: e.sets.sets,
                        repeticoes: e.sets.repeticoes,
                    })),
                })),
            });
        }

        carregar().catch(() => !cancelado && setDetalhe({ id, treinos: [], historico: [], assinatura: null }));



        return () => {
            cancelado = true;
        };
    }, [alunoId, membros]);

    async function renovar(meses: number) {
        if (alunoId === null || !detalhe || detalhe.id !== alunoId) return;
        setRenovando(true);
        try {
            const atual = detalhe.assinatura;
            const hoje = new Date();
            hoje.setHours(0, 0, 0, 0);

            // renova a partir da data final, se ainda valer; senão, a partir de hoje
            let base = hoje;
            if (atual) {
                const fim = parseDia(atual.dataFinal);
                if (fim > hoje) base = fim;
            }
            const novaData = paraISO(somarMeses(base, meses));

            const res = atual
                ? await apiFetch(`/api/assinaturas/${alunoId}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ data_final: novaData }),
                })
                : await apiFetch("/api/assinaturas", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id_membro: alunoId, data_final: novaData }),
                });
            if (!res.ok) throw new Error();

            setDetalhe((d) =>
                d && d.id === alunoId ? { ...d, assinatura: { dataFinal: novaData, ativa: true } } : d
            );
        } catch {
            window.alert("Não foi possível atualizar a assinatura");
        } finally {
            setRenovando(false);
        }
    }

    async function excluir() {
        if (!alunoId) return;
        if (!window.confirm("Excluir este aluno e todo o treino e histórico dele?")) return;

        const res = await apiFetch(`/api/clientes/${alunoId}`, { method: "DELETE" });
        if (!res.ok) {
            setErro("Não foi possível excluir o aluno");
            return;
        }
        window.location.reload();
    }

    const itens: ListItem[] = membros.map((m) => ({
        id: m.id,
        titulo: m.nome,
        detalhe: String(m.id),
    }));

    const membro = membros.find((m) => m.id === alunoId);
    const aluno: Aluno | null = membro
        ? {
            id: membro.id,
            nome: membro.nome,
            matricula: String(membro.id),
            treinos: detalhe?.id === membro.id ? detalhe.treinos : [],
            assinatura: detalhe?.id === membro.id ? detalhe.assinatura : null,
            historico: detalhe?.id === membro.id ? detalhe.historico : [],
        }
        : null;

    return (
        <main style={{ margin: "10vh auto" }}>
            <header className="main-header">
                <h1>ACADEMIA UNISUL</h1>
                <p>Perfil ADM</p>
            </header>

            {erro && <p className="mt-6 text-center font-bold text-red-600">{erro}</p>}
            {carregando && <p className="mt-6 text-center">Carregando...</p>}

            {!carregando && !erro && (
                <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2">
                    <ListCard
                        title="Lista de alunos"
                        items={itens}
                        actionLabel="Cadastrar aluno"
                        actionHref="/register"
                        onSelect={(item) => setAlunoId(Number(item.id))}
                    />
                    <BoxTreino aluno={aluno} onRenovar={renovar} renovando={renovando} onExcluir={excluir} />
                </div>
            )}
        </main>
    );
}