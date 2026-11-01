import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  GitBranch,
  Layers,
  MessageSquare,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../../app/AppContext";
import { api } from "../../shared/api/client";
import { Button } from "../../shared/ui/Button";
import { Empty, ErrorBox, Loading } from "../../shared/ui/Feedback";
import { ProjectCard } from "../projects/components/ProjectCard";
import { categories } from "../projects/constants";
import type { Project } from "../projects/types";
import { HeroArt } from "./HeroArt";
import type { Result } from "./types";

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
