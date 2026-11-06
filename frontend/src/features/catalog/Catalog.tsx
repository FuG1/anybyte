import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Code2,
  ChevronDown,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useApp } from "../../app/AppContext";
import { api } from "../../shared/api/client";
import { Button } from "../../shared/ui/Button";
import { Empty, ErrorBox, Loading } from "../../shared/ui/Feedback";
import { Protected } from "../account/Protected";
import { ProjectCard } from "../projects/components/ProjectCard";
import { categories, stages } from "../projects/constants";
import type { Result } from "./types";

export function Catalog({
  favoritesOnly = false,
}: {
  favoritesOnly?: boolean;
}) {
  const { session } = useApp();
  return favoritesOnly && !session.user ? (
    <Protected>
      <div />
    </Protected>
  ) : (
    <CatalogContent favoritesOnly={favoritesOnly} />
  );
}

function CatalogContent({ favoritesOnly }: { favoritesOnly: boolean }) {
  const { favorites, toggleFavorite, version } = useApp();
  const [params, setParams] = useSearchParams(),
    [result, setResult] = useState<Result>(),
    [error, setError] = useState(""),
    [mobileFilters, setMobileFilters] = useState(false),
    [expandedFilters, setExpandedFilters] = useState<Set<string>>(new Set()),
    [sortOpen, setSortOpen] = useState(false),
    [query, setQuery] = useState(params.get("q") || "");
  const sortRef = useRef<HTMLDivElement>(null);
  const sortOptions = [
    ["relevance", "По соответствию запросу"],
    ["popular", "По популярности"],
    ["new", "Сначала новые"],
    ["price-asc", "Сначала дешевле"],
    ["price-desc", "Сначала дороже"],
    ["audit", "По оценке аудита"],
  ] as const;
  const selectedSort =
    params.get("sort") || (params.get("q")?.trim() ? "relevance" : "popular");
  const key = params.toString();
  const update = (name: string, value: string) => {
    const p = new URLSearchParams(params);
    if (value) p.set(name, value);
    else p.delete(name);
    if (name !== "page") p.delete("page");
    setParams(p);
  };
  const toggle = (name: string, value: string) => {
    const values = (params.get(name) || "").split(",").filter(Boolean);
    update(
      name,
      values.includes(value)
        ? values.filter((v) => v !== value).join(",")
        : [...values, value].join(","),
    );
  };
  const toggleFilter = (name: string) =>
    setExpandedFilters((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  useEffect(() => {
    setQuery(params.get("q") || "");
  }, [params.get("q")]);
  useEffect(() => {
    const closeSort = (event: PointerEvent) => {
      if (!sortRef.current?.contains(event.target as Node)) setSortOpen(false);
    };
    document.addEventListener("pointerdown", closeSort);
    return () => document.removeEventListener("pointerdown", closeSort);
  }, []);
  useEffect(() => {
    let alive = true;
    setError("");
    setResult(undefined);
    api<Result>("/projects?" + key + (favoritesOnly ? "&favorites=true" : ""))
      .then((d) => {
        if (alive) setResult(d);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [key, version, favoritesOnly, favorites.join(",")]);
  const active = Array.from(params.entries()).filter(
    ([k]) => !["sort", "page"].includes(k),
  );
  return (
    <div className="container catalog-page catalog-page-enter">
      <div className="breadcrumbs">
        <Link to="/">Главная</Link>
        <ChevronRight size={13} />
        <span>{favoritesOnly ? "Избранное" : "Каталог проектов"}</span>
      </div>
      <div className="page-heading">
        <div>
          <span className="section-kicker">
            {favoritesOnly
              ? "СОХРАНИТЕ СВОЁ ВДОХНОВЕНИЕ"
              : "НАЧНИТЕ С ХОРОШЕЙ ОСНОВЫ"}
          </span>
          <h1>
            {favoritesOnly ? "В вашем избранном" : "Каталог проектов"}
            <span className="blue-dot">.</span>
          </h1>
          <p>
            {favoritesOnly
              ? "Идеи, к которым хочется вернуться."
              : "Готовые решения, смелые идеи и код с потенциалом."}
          </p>
        </div>
        <span className="catalog-counter">
          {result?.total ?? "…"} проектов <Code2 size={25} />
        </span>
      </div>
      <form
        className="catalog-search"
        onSubmit={(e) => {
          e.preventDefault();
          update("q", query);
        }}
      >
        <Search size={20} />
        <input
          aria-label="Название или описание"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Название, описание или технология"
        />
        <Button type="submit">
          Найти <ArrowRight size={16} />
        </Button>
      </form>
      <div className="catalog-layout">
        <aside
          className={"filter-sidebar " + (mobileFilters ? "mobile-open" : "")}
        >
          <div className="filter-heading">
            <h3>
              <SlidersHorizontal size={17} />
              Фильтры
            </h3>
            <button
              className="icon-button mobile-close"
              onClick={() => setMobileFilters(false)}
              aria-label="Закрыть фильтры"
            >
              <X size={20} />
            </button>
            <button className="text-button" onClick={() => setParams({})}>
              Сбросить
            </button>
          </div>
          <div className={"filter-group " + (expandedFilters.has("category") ? "is-expanded" : "")}>
            <button className="filter-group-heading" type="button" onClick={() => toggleFilter("category")} aria-expanded={expandedFilters.has("category")}>
              <span>Категория</span><ChevronDown size={16} />
            </button>
            <div className="filter-group-content">
            <label className="checkbox-label">
              <input
                type="radio"
                name="category"
                checked={!params.get("category")}
                onChange={() => update("category", "")}
              />
              Все категории
            </label>
            {categories.map((c) => (
              <label className="checkbox-label" key={c}>
                <input
                  type="radio"
                  name="category"
                  checked={params.get("category") === c}
                  onChange={() => update("category", c)}
                />
                {c}
              </label>
            ))}
            </div>
          </div>
          <div className={"filter-group " + (expandedFilters.has("price") ? "is-expanded" : "")}>
            <button className="filter-group-heading" type="button" onClick={() => toggleFilter("price")} aria-expanded={expandedFilters.has("price")}>
              <span>Стоимость, ₽</span><ChevronDown size={16} />
            </button>
            <div className="filter-group-content">
            <div className="price-inputs">
              <input
                type="number"
                min="0"
                placeholder="От 0"
                aria-label="Минимальная цена"
                value={params.get("min") || ""}
                onChange={(e) => update("min", e.target.value)}
              />
              <span>—</span>
              <input
                type="number"
                min="0"
                placeholder="До ∞"
                aria-label="Максимальная цена"
                value={params.get("max") || ""}
                onChange={(e) => update("max", e.target.value)}
              />
            </div>
            <div className="price-presets">
              <button
                onClick={() => {
                  const p = new URLSearchParams(params);
                  p.delete("min");
                  p.set("max", "50000");
                  p.delete("page");
                  setParams(p);
                }}
              >
                До 50 000 ₽
              </button>
              <button
                onClick={() => {
                  const p = new URLSearchParams(params);
                  p.delete("min");
                  p.delete("max");
                  setParams(p);
                }}
              >
                Любая
              </button>
            </div>
            </div>
          </div>
          <div className={"filter-group " + (expandedFilters.has("stack") ? "is-expanded" : "")}>
            <button className="filter-group-heading" type="button" onClick={() => toggleFilter("stack")} aria-expanded={expandedFilters.has("stack")}>
              <span>Технологический стек</span><ChevronDown size={16} />
            </button>
            <div className="filter-group-content">
            {[
              "React",
              "Next.js",
              "Vue",
              "Python",
              "FastAPI",
              "Node.js",
              ".NET",
              "PostgreSQL",
              "Supabase",
              "NestJS",
            ].map((s) => (
              <label className="checkbox-label" key={s}>
                <input
                  type="checkbox"
                  checked={(params.get("stack") || "").split(",").includes(s)}
                  onChange={() => toggle("stack", s)}
                />
                {s}
              </label>
            ))}
            </div>
          </div>
          <div className={"filter-group " + (expandedFilters.has("language") ? "is-expanded" : "")}>
            <button className="filter-group-heading" type="button" onClick={() => toggleFilter("language")} aria-expanded={expandedFilters.has("language")}>
              <span>Языки программирования</span><ChevronDown size={16} />
            </button>
            <div className="filter-group-content">
            {[
              "TypeScript",
              "JavaScript",
              "Python",
              "C#",
              "CSS",
              "Vue",
              "SQL",
            ].map((s) => (
              <label className="checkbox-label" key={s}>
                <input
                  type="checkbox"
                  checked={(params.get("language") || "")
                    .split(",")
                    .includes(s)}
                  onChange={() => toggle("language", s)}
                />
                {s}
              </label>
            ))}
            </div>
          </div>
          <div className={"filter-group " + (expandedFilters.has("stage") ? "is-expanded" : "")}>
            <button className="filter-group-heading" type="button" onClick={() => toggleFilter("stage")} aria-expanded={expandedFilters.has("stage")}>
              <span>Стадия готовности</span><ChevronDown size={16} />
            </button>
            <div className="filter-group-content">
            <select
              aria-label="Стадия"
              value={params.get("stage") || ""}
              onChange={(e) => update("stage", e.target.value)}
            >
              <option value="">Любая стадия</option>
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            </div>
          </div>
          <div className={"filter-group " + (expandedFilters.has("audit") ? "is-expanded" : "")}>
            <button className="filter-group-heading" type="button" onClick={() => toggleFilter("audit")} aria-expanded={expandedFilters.has("audit")}>
              <span>
              <Sparkles size={14} />
              Оценка аудита
              </span><ChevronDown size={16} />
            </button>
            <div className="filter-group-content">
            <select
              aria-label="Минимальная оценка аудита"
              value={params.get("audit") || ""}
              onChange={(e) => update("audit", e.target.value)}
            >
              <option value="">Любая оценка</option>
              <option value="90">90+ баллов</option>
              <option value="80">80+ баллов</option>
              <option value="70">70+ баллов</option>
            </select>
            <p className="hint">
              Демо-оценки и статические баллы обозначены в карточках.
            </p>
            </div>
          </div>
          <Button
            className="mobile-filter-apply"
            onClick={() => setMobileFilters(false)}
          >
            Показать проекты
          </Button>
        </aside>
        <div className="catalog-results">
          <div className="results-toolbar">
            <button
              className="button secondary mobile-filter-button"
              onClick={() => setMobileFilters(true)}
            >
              <SlidersHorizontal size={16} />
              Фильтры{active.length > 0 && " · " + active.length}
            </button>
            <span>
              Найдено <b>{result?.total ?? "…"}</b> проектов
            </span>
            <div
              className={"sort-control " + (sortOpen ? "is-open" : "")}
              ref={sortRef}
            >
              <span>Сортировка</span>
              <div className="sort-menu">
                <button
                  type="button"
                  className="sort-select-trigger"
                  aria-label="Сортировка каталога"
                  aria-haspopup="listbox"
                  aria-expanded={sortOpen}
                  onClick={() => setSortOpen((open) => !open)}
                >
                  {sortOptions.find(([value]) => value === selectedSort)?.[1]}
                <ChevronDown size={16} aria-hidden="true" />
                </button>
                {sortOpen && (
                  <div className="sort-options" role="listbox">
                    {sortOptions.map(([value, label]) => (
                      <button
                        type="button"
                        role="option"
                        aria-selected={selectedSort === value}
                        className={selectedSort === value ? "selected" : ""}
                        key={value}
                        onClick={() => {
                          update("sort", value);
                          setSortOpen(false);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          {active.length > 0 && (
            <div className="active-filters">
              {active.map(([k, v]) => (
                <button key={k} onClick={() => update(k, "")}>
                  {(
                    {
                      q: "Поиск",
                      min: "От",
                      max: "До",
                      audit: "Аудит",
                      featured: "Выбор anybyte",
                    } as Record<string, string>
                  )[k] || ""}{" "}
                  {v === "true" ? "" : v}
                  <X size={12} />
                </button>
              ))}
              <button className="clear-all" onClick={() => setParams({})}>
                Сбросить всё
              </button>
            </div>
          )}
          {error ? (
            <ErrorBox>{error}</ErrorBox>
          ) : !result ? (
            <Loading />
          ) : !result.items.length ? (
            <Empty
              title={
                favoritesOnly ? "Пока здесь чистый лист" : "Пока без совпадений"
              }
              description={
                favoritesOnly
                  ? "Нажмите на сердечко в карточке проекта — и он останется здесь."
                  : "Попробуйте другой запрос или снимите часть фильтров."
              }
            >
              {favoritesOnly ? (
                <Link className="button" to="/catalog">
                  Найти проект <ArrowRight size={16} />
                </Link>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setParams({});
                    setQuery("");
                  }}
                >
                  Сбросить фильтры
                </Button>
              )}
            </Empty>
          ) : (
            <>
              {result.typoFallback && (
                <p role="status">
                  Точных совпадений нет. Показываем проекты с похожим написанием
                  названия или технологии.
                </p>
              )}
              <div className="project-grid catalog-grid catalog-results-transition">
                {result.items.map((p) => (
                  <ProjectCard
                    key={p.id}
                    project={p}
                    favorite={favorites.includes(p.id)}
                    onFavorite={toggleFavorite}
                  />
                ))}
              </div>
              {result.total > result.pageSize && (
                <div className="pagination">
                  <button
                    disabled={result.page === 1}
                    onClick={() => update("page", String(result.page - 1))}
                    aria-label="Предыдущая страница"
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <span>
                    Страница {result.page} из{" "}
                    {Math.ceil(result.total / result.pageSize)}
                  </span>
                  <button
                    disabled={result.page * result.pageSize >= result.total}
                    onClick={() => update("page", String(result.page + 1))}
                    aria-label="Следующая страница"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
