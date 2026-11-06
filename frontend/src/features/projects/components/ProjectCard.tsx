import { Archive, ExternalLink, GitBranch, Github, Heart, Sparkles } from "lucide-react";
import type { KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { date, money } from "../../../shared/lib/format";
import type { Project } from "../types";
import { LanguageBar } from "./LanguageBar";
import { ProductArt } from "./ProductArt";
import { ProjectSourceTag } from "./ProjectSourceTag";
import { githubRepositoryUrl } from "../../github/github";

export function ProjectCard({
  project: p,
  favorite,
  onFavorite,
}: {
  project: Project;
  favorite: boolean;
  onFavorite: (p: Project) => void;
}) {
  const navigate = useNavigate();
  const projectPath = "/projects/" + p.id;
  const openProject = () => navigate(projectPath);
  const handleCardKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openProject();
    }
  };

  return (
    <article
      className="project-card"
      tabIndex={0}
      role="link"
      aria-label={"Открыть проект " + p.title}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a, button")) return;
        openProject();
      }}
      onKeyDown={handleCardKeyDown}
    >
      <div className="card-art">
        <Link to={projectPath} tabIndex={-1} aria-hidden="true">
          <ProductArt kind={p.cover} title={p.title} />
        </Link>
        <button
          className={"favorite-button " + (favorite ? "active" : "")}
          onClick={() => onFavorite(p)}
          aria-label={favorite ? "Убрать из избранного" : "В избранное"}
          aria-pressed={favorite}
        >
          <Heart size={18} fill={favorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="card-content">
        <div className="card-meta">
          <span>{p.category}</span>
          <span className="stage-dot">{p.stage}</span>
          <ProjectSourceTag source={p.source} />
        </div>
        <div className="card-title">
          <Link to={projectPath}>{p.title}</Link>
        </div>
        <p className="card-description">{p.tagline}</p>
        <div className="card-source">
          {p.source === "github" && p.repository ? (
            <a
              href={githubRepositoryUrl(p.repository)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => event.stopPropagation()}
            >
              <Github size={14} />
              <span>Исходники на GitHub</span>
              <ExternalLink size={12} />
            </a>
          ) : p.source === "zip" ? (
            <span>
              <Archive size={14} />
              Исходники в ZIP-архиве
            </span>
          ) : (
            <span>
              <Archive size={14} />
              Демонстрационный проект
            </span>
          )}
        </div>
        <div className="stack-tags">
          {p.stack.slice(0, 3).map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <LanguageBar languages={p.languages} />
        <div className="card-audit">
          <span>
            <Sparkles size={13} />
            <b>{p.auditScore ?? "—"}</b>
            <span>/100</span>
          </span>
          <span>
            {p.source === "demo"
              ? "Демо-аудит"
              : p.auditScore
                ? "Комплектация"
                : "Без аудита"}
          </span>
          <span title={"Обновление кода: " + date(p.codeUpdatedAt)}>
            <GitBranch size={12} />
            {new Date(p.codeUpdatedAt).toLocaleDateString("ru-RU", {
              day: "numeric",
              month: "short",
            })}
          </span>
        </div>
        <div className="card-footer">
          <strong>{money(p.price)}</strong>
        </div>
      </div>
    </article>
  );
}
