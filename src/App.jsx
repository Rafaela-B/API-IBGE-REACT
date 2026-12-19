import { useEffect, useMemo, useState } from "react";

const API = "https://servicodados.ibge.gov.br/api/v1/localidades";

const semAcento = (texto) =>
  texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function useIbge(url) {
  const [dados, setDados] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!url) {
      setDados([]);
      setErro(null);
      setCarregando(false);
      return;
    }
    const controller = new AbortController();
    setCarregando(true);
    setErro(null);
    setDados([]);

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`O servidor do IBGE respondeu com status ${res.status}.`);
        return res.json();
      })
      .then((json) => {
        setDados(json);
        setCarregando(false);
      })
      .catch((e) => {
        if (e.name === "AbortError") return;
        setErro(e.message === "Failed to fetch" ? "Sem conexão com o serviço do IBGE." : e.message);
        setCarregando(false);
      });

    return () => controller.abort();
  }, [url, tentativa]);

  return { dados, carregando, erro, recarregar: () => setTentativa((n) => n + 1) };
}

function Cabecalho({ estado }) {
  return (
    <header className="bg-cyan-950 text-stone-50">
      <div className="mx-auto flex max-w-6xl items-end justify-between gap-6 px-5 pb-10 pt-12 sm:px-8">
        <div className="flex max-w-xl flex-col gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-400">
            Localidades · IBGE
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl text-balance">
            Estados e Municípios do Brasil
          </h1>
          <p className="leading-relaxed text-cyan-100/80 text-pretty">
            Consulte a divisão territorial oficial: escolha um estado e explore cada município com
            seu código e regiões geográficas.
          </p>
        </div>
        <span
          aria-hidden="true"
          className="hidden select-none font-mono text-8xl font-bold leading-none text-cyan-800 sm:block"
        >
          {estado?.sigla ?? "BR"}
        </span>
      </div>
    </header>
  );
}

function BarraFiltros({ estados, uf, onUf, busca, onBusca, carregandoEstados, desabilitarBusca }) {
  return (
    <div className="grid gap-4 rounded-2xl border border-stone-200 bg-stone-50 p-4 shadow-lg shadow-cyan-950/5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:p-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="uf" className="text-xs font-medium uppercase tracking-wider text-stone-500">
          Estado
        </label>
        <select
          id="uf"
          value={uf}
          onChange={(e) => onUf(e.target.value)}
          disabled={carregandoEstados || estados.length === 0}
          className="h-12 w-full rounded-xl border border-stone-200 bg-white px-3 text-stone-900 outline-none transition focus:border-cyan-800 focus:ring-4 focus:ring-cyan-800/10 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value="">{carregandoEstados ? "Carregando estados..." : "Selecione um estado"}</option>
          {estados.map((e) => (
            <option key={e.id} value={e.sigla}>
              {e.nome} — {e.sigla}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="busca" className="text-xs font-medium uppercase tracking-wider text-stone-500">
          Buscar município
        </label>
        <div className="relative">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            id="busca"
            type="search"
            value={busca}
            onChange={(e) => onBusca(e.target.value)}
            disabled={desabilitarBusca}
            placeholder={desabilitarBusca ? "Escolha um estado primeiro" : "Ex.: Campinas"}
            autoComplete="off"
            className="h-12 w-full rounded-xl border border-stone-200 bg-white pl-11 pr-3 text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-cyan-800 focus:ring-4 focus:ring-cyan-800/10 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
      </div>
    </div>
  );
}

function Carregando({ texto }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <p className="text-sm text-stone-500">{texto}</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
        {Array.from({ length: 6 }).map((_, i) => (
          <li key={i} className="flex animate-pulse flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-5">
            <div className="h-5 w-2/3 rounded bg-stone-200" />
            <div className="h-3 w-1/3 rounded bg-stone-100" />
            <div className="h-px bg-stone-100" />
            <div className="h-3 w-3/4 rounded bg-stone-100" />
            <div className="h-3 w-1/2 rounded bg-stone-100" />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Erro({ titulo, mensagem, onTentar }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-col gap-1">
        <p className="font-semibold text-red-900">{titulo}</p>
        <p className="text-sm leading-relaxed text-red-800">{mensagem}</p>
      </div>
      <button
        type="button"
        onClick={onTentar}
        className="h-10 shrink-0 rounded-xl bg-red-700 px-4 text-sm font-medium text-white transition hover:bg-red-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/30"
      >
        Tentar novamente
      </button>
    </div>
  );
}

function Vazio({ titulo, texto }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-stone-300 px-6 py-16 text-center">
      <p className="font-medium text-stone-800">{titulo}</p>
      <p className="max-w-sm text-sm leading-relaxed text-stone-500 text-pretty">{texto}</p>
    </div>
  );
}

function CardMunicipio({ municipio }) {
  const micro = municipio.microrregiao;
  const meso = micro?.mesorregiao;

  return (
    <li className="group flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-cyan-800/40 hover:shadow-lg hover:shadow-cyan-950/5">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold leading-snug text-stone-900 text-balance">{municipio.nome}</h3>
        <p className="font-mono text-xs text-stone-500">
          <span className="sr-only">Código IBGE: </span>
          <span aria-hidden="true" className="text-amber-600">#</span>
          {municipio.id}
        </p>
      </div>
      <dl className="flex flex-col gap-3 border-t border-stone-100 pt-4 text-sm">
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs uppercase tracking-wider text-stone-400">Microrregião</dt>
          <dd className="text-stone-700">{micro?.nome ?? "Não informada"}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs uppercase tracking-wider text-stone-400">Mesorregião</dt>
          <dd className="text-stone-700">{meso?.nome ?? "Não informada"}</dd>
        </div>
      </dl>
    </li>
  );
}

export default function App() {
  const [uf, setUf] = useState("");
  const [busca, setBusca] = useState("");

  const estados = useIbge(`${API}/estados?orderBy=nome`);
  const municipios = useIbge(uf ? `${API}/estados/${uf}/municipios` : null);

  const estadoAtual = estados.dados.find((e) => e.sigla === uf);

  const filtrados = useMemo(() => {
    const termo = semAcento(busca.trim());
    const lista = [...municipios.dados].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    return termo ? lista.filter((m) => semAcento(m.nome).includes(termo)) : lista;
  }, [municipios.dados, busca]);

  const trocarEstado = (sigla) => {
    setUf(sigla);
    setBusca("");
  };

  const prontoParaListar = uf && !municipios.carregando && !municipios.erro;

  return (
    <div className="min-h-screen bg-stone-100 font-sans text-stone-900">
      <Cabecalho estado={estadoAtual} />

      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-5 pb-16 sm:px-8">
        <div className="-mt-6">
          <BarraFiltros
            estados={estados.dados}
            uf={uf}
            onUf={trocarEstado}
            busca={busca}
            onBusca={setBusca}
            carregandoEstados={estados.carregando}
            desabilitarBusca={!prontoParaListar || municipios.dados.length === 0}
          />
        </div>

        {estados.erro && (
          <Erro
            titulo="Não foi possível carregar os estados"
            mensagem={estados.erro}
            onTentar={estados.recarregar}
          />
        )}

        {!uf && !estados.erro && (
          <Vazio
            titulo="Nenhum estado selecionado"
            texto="Escolha um estado no seletor acima para listar todos os seus municípios."
          />
        )}

        {uf && (
          <section aria-labelledby="titulo-lista" className="flex flex-col gap-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="titulo-lista" className="text-xl font-semibold tracking-tight">
                {estadoAtual?.nome ?? uf}
              </h2>
              {prontoParaListar && (
                <p aria-live="polite" className="text-sm text-stone-500">
                  <span className="font-mono font-semibold text-cyan-900">{filtrados.length}</span>{" "}
                  {filtrados.length === 1 ? "município encontrado" : "municípios encontrados"}
                  {busca.trim() && ` de ${municipios.dados.length}`}
                </p>
              )}
            </div>

            {municipios.carregando && <Carregando texto={`Buscando municípios de ${estadoAtual?.nome ?? uf}...`} />}

            {municipios.erro && (
              <Erro
                titulo="Não foi possível carregar os municípios"
                mensagem={municipios.erro}
                onTentar={municipios.recarregar}
              />
            )}

            {prontoParaListar && filtrados.length === 0 && (
              <Vazio
                titulo="Nenhum município encontrado"
                texto={`Nenhum resultado para “${busca.trim()}”. Verifique a grafia ou tente outro nome.`}
              />
            )}

            {prontoParaListar && filtrados.length > 0 && (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtrados.map((m) => (
                  <CardMunicipio key={m.id} municipio={m} />
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      <footer className="border-t border-stone-200">
        <p className="mx-auto max-w-6xl px-5 py-6 text-xs text-stone-500 sm:px-8">
          Fonte: API de Localidades do IBGE (servicodados.ibge.gov.br)
        </p>
      </footer>
    </div>
  );
}
