import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  SlidersHorizontal,
  Sparkles,
  Check,
  ChevronRight,
  ChevronLeft,
  Code2,
  Layers,
  ShieldCheck,
  GitBranch,
  MessageSquare,
  Upload,
  Heart,
  Plus,
  X,
} from "lucide-react";
import { api } from "./api";
import { useApp, Protected } from "./App";
import type { Project } from "./types";
import { categories, stages } from "./types";
import {
  Button,
  Empty,
  ErrorBox,
  HeroArt,
  Loading,
  ProjectCard,
} from "./components";
type Result = {
  items: Project[];
  total: number;
  page: number;
  pageSize: number;
  stats: { projects: number; developers: number; audited: number };
};

export function Home() {
  const { favorites, toggleFavorite, version } = useApp();
  const [result, setResult] = useState<Result>(),
    [featured, setFeatured] = useState<Project[]>([]),
    [error, setError] = useState(""),
    [search, setSearch] = useState(""),
    [category, setCategory] = useState(""),
    [sort, setSort] = useState("popular");
  const nav = useNavigate();
  useEffect(() => {
    let alive = true;
    setError("");
    api<Result>(
      "/projects?size=6&sort=" +
        sort +
        "&category=" +
        encodeURIComponent(category),
    )
      .then((d) => {
        if (alive) setResult(d);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [category, sort, version]);
  useEffect(() => {
    api<Result>("/projects?featured=true&size=3")
      .then((d) => setFeatured(d.items))
      .catch(() => {});
  }, [version]);
  const searchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    nav("/catalog?q=" + encodeURIComponent(search));
  };
  return (
    <>
      <div className="container">
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">
              <i />
              ДЛЯ ИДЕЙ, КОТОРЫЕ ЗАСЛУЖИВАЮТ ПРОДОЛЖЕНИЯ
            </span>
            <h1>
              У хорошего кода
              <br />
              есть{" "}
              <span>
                продолжение<span className="headline-period">.</span>
              </span>
            </h1>
            <p>
              Найдите проект с потенциалом. Или передайте свой
              <br className="desktop-break" /> тому, кто сделает следующий шаг.
            </p>
            <div className="hero-buttons">
              <Link to="/catalog" className="button">
                Найти свой проект <ArrowUpRight size={18} />
              </Link>
              <Link to="/projects/new" className="hero-secondary">
                Продать свой <ArrowRight size={17} />
              </Link>
            </div>
            <div className="hero-proof">
              <span className="proof-avatars">
                <span>АМ</span>
                <span>НC</span>
                <span>МВ</span>
              </span>
              <div>
                <strong>От разработчиков — разработчикам</strong>
                <span>Рабочий код. Новые возможности.</span>
              </div>
            </div>
          </div>
          <HeroArt />
        </section>
        <div className="discovery-bar">
          <form onSubmit={searchSubmit}>
            <Search size={21} />
            <input
              aria-label="Поиск проектов"
              placeholder="Каким будет ваш следующий проект?"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="search-shortcut">↵</span>
            <Button type="submit">
              Найти проект <ArrowRight size={16} />
            </Button>
          </form>
          <Link to="/catalog" className="filters-link">
            <SlidersHorizontal size={18} />
            Фильтры
          </Link>
        </div>
        <div className="category-chips">
          <button
            className={!category ? "active" : ""}
            onClick={() => setCategory("")}
          >
            <Layers size={15} />
            Все проекты
          </button>
          {categories.map((c) => (
            <button
              className={category === c ? "active" : ""}
              key={c}
              onClick={() => setCategory(category === c ? "" : c)}
            >
              {c}
            </button>
          ))}
        </div>
        {!category && featured.length > 0 && (
          <section className="section featured-section">
            <div className="section-heading">
              <div>
                <span className="section-kicker">
                  <Sparkles size={15} /> СТОИТ ПРИСМОТРЕТЬСЯ
                </span>
                <h2>Хороший код. Большие возможности.</h2>
              </div>
              <Link className="text-link" to="/catalog?featured=true">
                Все избранные <ArrowUpRight size={17} />
              </Link>
            </div>
            <div className="project-grid">
              {featured.map((p) => (
                <ProjectCard
                  key={p.id}
                  project={p}
                  favorite={favorites.includes(p.id)}
                  onFavorite={toggleFavorite}
                />
              ))}
            </div>
          </section>
        )}
        <section className="section feed-section">
          <div className="section-heading">
            <div>
              <h2>
                {category || "Проекты с новой главой"}{" "}
                <span className="count-label">{result?.total ?? "…"}</span>
              </h2>
              <p>Не начинайте с нуля. Начните с хорошей основы.</p>
            </div>
            <label className="sort-label">
              Сначала{" "}
              <select
                aria-label="Сортировка"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="popular">Популярные</option>
                <option value="new">Новые</option>
                <option value="price-asc">Недорогие</option>
                <option value="price-desc">Дорогие</option>
                <option value="audit">С высоким аудитом</option>
              </select>
            </label>
          </div>
          {error ? (
            <ErrorBox>{error}</ErrorBox>
          ) : !result ? (
            <Loading />
          ) : result.items.length ? (
            <div className="project-grid">
              {result.items.map((p) => (
                <ProjectCard
                  key={p.id}
                  project={p}
                  favorite={favorites.includes(p.id)}
                  onFavorite={toggleFavorite}
                />
              ))}
            </div>
          ) : (
            <Empty
              title="Проекты скоро появятся"
              description="Попробуйте выбрать другую категорию."
            />
          )}
          <div className="section-bottom">
            <Link
              className="button secondary"
              to={
                "/catalog" +
                (category ? "?category=" + encodeURIComponent(category) : "")
              }
            >
              Больше проектов <ArrowRight size={17} />
            </Link>
            <span>Ваш следующий большой проект где-то здесь.</span>
          </div>
        </section>
        <section className="seller-banner">
          <div>
            <span className="eyebrow">ВАШ КОД МОЖЕТ БОЛЬШЕ</span>
            <h2>
              Поставили проект на паузу?
              <br />
              Дайте ему новый старт.
            </h2>
            <p>
              Для вас — завершённая история.
              <br />
              Для кого-то — начало большого дела.
            </p>
            <Link className="button lime" to="/projects/new">
              Выставить проект <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="seller-banner-art" aria-hidden="true">
            <Code2 />
            <span>
              next
              <br />
              chapter<span>↗</span>
            </span>
          </div>
        </section>
        <section className="trust-row">
          <div>
            <ShieldCheck />
            <span>
              <strong>Больше прозрачности</strong>
              <small>Аудит, стек и состав активов</small>
            </span>
          </div>
          <div>
            <GitBranch />
            <span>
              <strong>Код остаётся приватным</strong>
              <small>Публикация не открывает исходники</small>
            </span>
          </div>
          <div>
            <MessageSquare />
            <span>
              <strong>Общение напрямую</strong>
              <small>Обсудите детали с автором</small>
            </span>
          </div>
        </section>
      </div>
    </>
  );
}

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
    [query, setQuery] = useState(params.get("q") || "");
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
  useEffect(() => {
    setQuery(params.get("q") || "");
  }, [params.get("q")]);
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
    <div className="container catalog-page">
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
          placeholder="Название, идея или описание проекта"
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
          <div className="filter-group">
            <h4>Категория</h4>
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
          <div className="filter-group">
            <h4>Стоимость, ₽</h4>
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
          <div className="filter-group">
            <h4>Технологический стек</h4>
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
          <div className="filter-group">
            <h4>Языки программирования</h4>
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
          <div className="filter-group">
            <h4>Стадия готовности</h4>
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
          <div className="filter-group">
            <h4>
              <Sparkles size={14} />
              Оценка аудита
            </h4>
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
            <select
              aria-label="Сортировка каталога"
              value={params.get("sort") || "popular"}
              onChange={(e) => update("sort", e.target.value)}
            >
              <option value="popular">По популярности</option>
              <option value="new">Сначала новые</option>
              <option value="price-asc">Сначала дешевле</option>
              <option value="price-desc">Сначала дороже</option>
              <option value="audit">По оценке аудита</option>
            </select>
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
              <div className="project-grid catalog-grid">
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
export function HowItWorks() {
  return (
    <div className="container how-page">
      <div className="page-heading">
        <div>
          <span className="section-kicker">НОВАЯ ЖИЗНЬ ВАШЕГО КОДА</span>
          <h1>
            От паузы — к возможностям<span className="blue-dot">.</span>
          </h1>
          <p>
            Соединяем тех, кто создал хорошую основу, с теми, кто видит её
            будущее.
          </p>
        </div>
      </div>
      <div className="steps-grid">
        {[
          [
            <Upload />,
            "01",
            "Поделитесь проектом",
            "Привяжите GitHub, выберите репозиторий или загрузите ZIP. Укажите цену, описание и активы.",
          ],
          [
            <ShieldCheck />,
            "02",
            "Добавьте прозрачности",
            "Запустите проверку или ИИ-ревью кода. После ручной модерации объявление появится в каталоге.",
          ],
          [
            <MessageSquare />,
            "03",
            "Найдите общий язык",
            "Обсудите проект, предложите цену и согласуйте детали во внутреннем чате.",
          ],
        ].map(([icon, num, title, text]) => (
          <div className="step-card" key={String(num)}>
            <span className="step-number">{num}</span>
            <div className="step-icon">{icon}</div>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <section id="ai" className="audit-explainer">
        <span className="section-kicker">
          <Sparkles size={16} /> ВЗГЛЯД НА КОД СО СТОРОНЫ
        </span>
        <h2>Понимать, во что вы вкладываетесь.</h2>
        <p>
          Аудит собирает наблюдаемые факты: языки, зависимости, документацию и
          признаки тестов. При настроенном провайдере и отдельном согласии
          автора модель в Selectel Token Factory анализирует фрагменты
          исходников, ищет проблемы и предлагает исправления с указанием файлов
          и строк. Код не выполняется; покрытие анализа указано в приватном
          отчёте.
        </p>
        <div className="explainer-columns">
          <div>
            <h3>
              <Check size={18} />
              Что вы увидите
            </h3>
            <ul>
              <li>Стек и распределение языков</li>
              <li>Наличие README, тестов и lock-файлов</li>
              <li>Риски, ограничения и рекомендации</li>
              <li>В ИИ-отчёте автора — цитаты кода и приоритеты исправлений</li>
              <li>Дата, тип анализа и уровень уверенности</li>
            </ul>
          </div>
          <div>
            <h3>
              <ShieldCheck size={18} />
              Границы анализа
            </h3>
            <ul>
              <li>Наличие тестов не означает, что они проходят</li>
              <li>Известные уязвимости требуют отдельной проверки</li>
              <li>Без финансовых данных рентабельность неизвестна</li>
              <li>Любой ценовой ориентир — гипотеза, а не гарантия</li>
            </ul>
          </div>
        </div>
      </section>
      <div className="info-panel">
        <Layers size={24} />
        <div>
          <h3>Что входит в MVP</h3>
          <p>
            Публикация, поиск, аудит, модерация и согласование цены в чате.
            Встроенные платежи, эскроу, автоматическая передача репозитория и
            прав появятся на следующем этапе. Пока договор, расчёты и передача
            активов проходят вне платформы.
          </p>
        </div>
      </div>
      <div className="section-bottom">
        <Link className="button" to="/catalog">
          Посмотреть проекты <ArrowUpRight size={17} />
        </Link>
        <Link className="text-link" to="/projects/new">
          Добавить свой <Plus size={16} />
        </Link>
      </div>
    </div>
  );
}
