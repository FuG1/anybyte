import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  Heart,
  GitBranch,
  Sparkles,
  Check,
  Command,
  Layers,
  MoreHorizontal,
  TrendingUp,
  Search,
  BarChart3,
  LayoutGrid,
  MousePointer2,
  Plus,
  Terminal,
  ShieldCheck,
  X,
} from "lucide-react";
import type { Project } from "./types";
import { money, date, languageColors, statusLabels } from "./types";

const brandSymbolUrl = new URL("./assets/anybyte-logo.svg", import.meta.url)
  .href;

export function Brand({ symbolOnly = false }: { symbolOnly?: boolean }) {
  return (
    <span className="brand">
      <img
        className="brand-symbol"
        src={brandSymbolUrl}
        width={564}
        height={376}
        alt=""
        aria-hidden="true"
      />
      {!symbolOnly && (
        <span>
          anybyte<span className="brand-dot">.</span>
        </span>
      )}
    </span>
  );
}
export function Avatar({ name, size = "" }: { name: string; size?: string }) {
  return (
    <span
      className={"avatar " + size}
      style={
        {
          "--avatar-hue": (name.charCodeAt(0) * 17) % 360,
        } as React.CSSProperties
      }
    >
      {name
        .split(" ")
        .map((x) => x[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}
export function Button({
  children,
  variant = "",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string }) {
  return (
    <button className={`button ${variant} ${className}`} {...props}>
      {children}
    </button>
  );
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab") {
        const focusable = ref.current?.querySelectorAll<HTMLElement>(
          'button,a,input,select,textarea,[tabindex="0"]',
        );
        if (!focusable?.length) return;
        const first = focusable[0],
          last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", handler);
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className={"modal " + (wide ? "wide" : "")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <div className="modal-heading">
          <h2>{title}</h2>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Закрыть"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Empty({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Search size={30} />
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {children}
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading">
      <span className="spinner" />
      Загружаем…
    </div>
  );
}
export function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div className="error-box" role="alert">
      {children}
    </div>
  );
}
export function Status({ status }: { status: string }) {
  return (
    <span className={"status status-" + status}>
      <i />
      {statusLabels[status] || status}
    </span>
  );
}
export function LanguageBar({
  languages,
  full = false,
}: {
  languages: Record<string, number>;
  full?: boolean;
}) {
  return (
    <div className={"languages " + (full ? "full" : "")}>
      <div className="language-bar">
        {Object.entries(languages).map(([name, value]) => (
          <span
            key={name}
            title={`${name} — ${value}%`}
            style={{
              width: value + "%",
              background: languageColors[name] || "#8093b5",
            }}
          />
        ))}
      </div>
      <div className="language-legend">
        {Object.entries(languages)
          .slice(0, full ? 20 : 3)
          .map(([name, value]) => (
            <span key={name}>
              <i style={{ background: languageColors[name] || "#8093b5" }} />
              {name} <b>{value}%</b>
            </span>
          ))}
      </div>
    </div>
  );
}
export function ProductArt({
  kind = "orbit",
  large = false,
  title,
}: {
  kind?: string;
  large?: boolean;
  title?: string;
}) {
  if (kind.startsWith("/media/"))
    return (
      <div className={"product-art uploaded " + (large ? "large" : "")}>
        <img src={kind} alt={title || "Скриншот проекта"} loading="lazy" />
      </div>
    );
  return (
    <div
      className={`product-art art-${kind} ${large ? "large" : ""}`}
      aria-label={`Превью ${title || kind}`}
    >
      {kind === "orbit" ? (
        <>
          <div className="art-orbit-ring" />
          <div className="mini-window analytics">
            <div className="mini-nav">
              <span className="mini-brand">
                <Command size={12} /> orbit
              </span>
              <span>
                Overview <MoreHorizontal size={12} />
              </span>
            </div>
            <div className="mini-layout">
              <div className="mini-sidebar">
                <LayoutGrid />
                <BarChart3 />
                <Layers />
              </div>
              <div className="mini-main">
                <div className="mini-title">
                  Your growth, at a glance <span>Last 30 days⌄</span>
                </div>
                <div className="mini-metrics">
                  <div>
                    Visitors
                    <strong>
                      24,892 <em>↗ 18.4%</em>
                    </strong>
                  </div>
                  <div>
                    Page views
                    <strong>
                      86,204 <em>↗ 12.8%</em>
                    </strong>
                  </div>
                </div>
                <div className="mini-chart">
                  <svg viewBox="0 0 300 85" preserveAspectRatio="none">
                    <defs>
                      <linearGradient
                        id={"chart-" + (large ? "lg" : "sm")}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop stopColor="#315bff" stopOpacity=".25" />
                        <stop offset="1" stopColor="#315bff" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 72L20 67 35 71 52 45 70 54 85 40 100 48 118 25 132 34 152 18 170 25 185 16 199 30 220 15 235 21 250 5 265 16 282 9 300 0V85H0Z"
                      fill={`url(#chart-${large ? "lg" : "sm"})`}
                    />
                    <path
                      d="M0 72L20 67 35 71 52 45 70 54 85 40 100 48 118 25 132 34 152 18 170 25 185 16 199 30 220 15 235 21 250 5 265 16 282 9 300 0"
                      stroke="#315bff"
                      strokeWidth="2"
                      fill="none"
                    />
                  </svg>
                </div>
                <div className="mini-axis">
                  <span>01 окт</span>
                  <span>15 окт</span>
                  <span>30 окт</span>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : kind === "formly" ? (
        <>
          <div className="art-grid" />
          <div className="formly-decoration one" />
          <div className="formly-decoration two" />
          <div className="mini-form">
            <span className="mini-eyebrow">
              formly<span>✳</span>
            </span>
            <div className="form-step">01 / 04</div>
            <h4>
              Great things start
              <br />
              with a conversation.
            </h4>
            <p>Как вас зовут?</p>
            <div className="mini-input">
              Александр <span>│</span>
            </div>
            <div className="mini-submit">
              Продолжить <ArrowRight size={10} />
            </div>
            <div className="mini-form-bottom">Made with ♥ and formly</div>
          </div>
          <MousePointer2 className="art-cursor" fill="#f6b657" />
        </>
      ) : kind === "neuro" ? (
        <>
          <div className="neuro-orb" />
          <div className="mini-window neuro-window">
            <div className="neuro-side">
              <Command size={15} />
              <Plus size={12} />
              <Layers size={12} />
              <MoreHorizontal size={12} />
            </div>
            <div className="neuro-body">
              <div className="mini-nav">
                <b>NeuroDesk</b>
                <span>Workspace ⌄</span>
              </div>
              <div className="neuro-star">✳</div>
              <h4>
                A little spark.
                <br />
                Endless possibilities.
              </h4>
              <div className="neuro-options">
                <span>✦ Write something</span>
                <span>↗ Explore an idea</span>
              </div>
              <div className="neuro-input">
                Ask anything…
                <ArrowUpRight size={12} />
              </div>
            </div>
          </div>
        </>
      ) : kind === "flow" ? (
        <>
          <div className="mini-window flow-window">
            <div className="mini-nav">
              <b>◧ flowboard</b>
              <span>My workspace</span>
            </div>
            <h4>Make room for good work.</h4>
            <div className="kanban">
              {["To do", "In progress", "Done"].map((name, i) => (
                <div key={name}>
                  <b>
                    <i /> {name} <small>{3 - i}</small>
                  </b>
                  {Array.from({ length: 3 - i }, (_, j) => (
                    <div className="kanban-item" key={j}>
                      <em
                        style={{
                          background: ["#e5dcfc", "#d9eedc", "#ffe4cf"][i],
                        }}
                      />
                      {["Design system", "Product research", "Landing page"][j]}
                      <span />
                      <span />
                      <small>◉　▣</small>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </>
      ) : kind === "shop" ? (
        <>
          <div className="mini-window shop-window">
            <div className="mini-nav">
              <b>
                shopkit<span>®</span>
              </b>
              <span>Shop　About　 ♧</span>
            </div>
            <div className="shop-banner">
              <span>
                Less, but better.
                <br />
                <b>Everyday essentials.</b>
              </span>
              <div className="shop-object" />
            </div>
            <div className="shop-products">
              <div>
                <i />
                <span>Everyday tote</span>
              </div>
              <div>
                <i />
                <span>Studio mug</span>
              </div>
              <div>
                <i />
                <span>The notebook</span>
              </div>
            </div>
          </div>
        </>
      ) : kind === "commit" ? (
        <>
          <div className="commit-square">
            <Terminal />
            <span>
              commitly<span>_</span>
            </span>
          </div>
          <div className="commit-dots">
            {Array.from({ length: 56 }, (_, i) => (
              <i key={i} style={{ opacity: 0.15 + ((i * 7) % 9) / 10 }} />
            ))}
          </div>
          <span className="commit-caption">small commits. big progress.</span>
        </>
      ) : kind === "pulse" ? (
        <>
          <div className="pulse-brand">
            pulse<span>ui</span>
          </div>
          <div className="pulse-parts">
            <span>
              Make it yours <ArrowUpRight />
            </span>
            <div>
              <span className="pill">Design ✳</span>
              <span className="pill">⌘ K</span>
            </div>
            <div className="pulse-toggle" />
            <div className="pulse-bars">
              <i />
              <i />
              <i />
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="wander-circle" />
          <div className="mini-phone">
            <div className="phone-notch" />
            <p>Hey, explorer ☀</p>
            <h4>Where to next?</h4>
            <div className="phone-landscape">
              <span>
                Италия
                <br />
                <b>Dolomites</b>
              </span>
            </div>
            <span className="phone-label">Your next adventure ↗</span>
            <div className="phone-tabs">⌂　⌕　♡　◉</div>
          </div>
        </>
      )}
    </div>
  );
}
export function ProjectCard({
  project: p,
  favorite,
  onFavorite,
}: {
  project: Project;
  favorite: boolean;
  onFavorite: (p: Project) => void;
}) {
  return (
    <article className="project-card">
      <div className="card-art">
        <Link to={"/projects/" + p.id} tabIndex={-1} aria-hidden="true">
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
        </div>
        <div className="card-title">
          <Link to={"/projects/" + p.id}>{p.title}</Link>
          <ArrowUpRight size={19} />
        </div>
        <p className="card-description">{p.tagline}</p>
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
          <Link to={"/projects/" + p.id} aria-label={"Подробнее о " + p.title}>
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </article>
  );
}
export function HeroArt() {
  const artRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    const animation = art.querySelector<HTMLElement>(".hero-animation");
    if (!animation) return;
    const handlePointerMove = (event: PointerEvent) => {
      const bounds = art.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      animation.style.setProperty(
        "--pointer-x",
        `${Math.max(-1, Math.min(1, x))}`,
      );
      animation.style.setProperty(
        "--pointer-y",
        `${Math.max(-1, Math.min(1, y))}`,
      );
    };
    const resetPointer = () => {
      animation.style.setProperty("--pointer-x", "0");
      animation.style.setProperty("--pointer-y", "0");
    };
    art.addEventListener("pointermove", handlePointerMove);
    art.addEventListener("pointerleave", resetPointer);
    return () => {
      art.removeEventListener("pointermove", handlePointerMove);
      art.removeEventListener("pointerleave", resetPointer);
    };
  }, []);
  return (
    <div className="hero-art" ref={artRef} aria-hidden="true">
      <div className="hero-animation">
        <div className="anybyte-hero-stage">
          <div className="anybyte-hero-ab-wrap">
            <svg viewBox="0 0 430 310" aria-hidden="true">
              <path className="ab-glyph-a" pathLength="1000" d="M144 252 L58 252 L58 132 L178 132 L178 270" />
              <path className="ab-glyph-b" pathLength="1000" d="M230 42 L230 252 L350 252 L350 132 L248 132" />
              <g className="ab-lime-spark">
                <line x1="332" y1="26" x2="332" y2="82" />
                <line x1="304" y1="54" x2="360" y2="54" />
                <line x1="312" y1="34" x2="352" y2="74" />
                <line x1="352" y1="34" x2="312" y2="74" />
              </g>
            </svg>
          </div>
          <div className="anybyte-code-card">
            <div className="code-card-header">
              <span className="code-dots"><i /> <i /> <i /></span>
              <span>next-chapter.ts</span>
              <span>&gt;_</span>
            </div>
            <div><b>const</b> project = {"{"}</div>
            <div className="code-indent">idea: <em>'something great'</em>,</div>
            <div className="code-indent">status: <em>'ready for you'</em>,</div>
            <div className="code-indent">nextChapter: <strong>true</strong></div>
            <div>{"};"}</div>
            <div className="code-comment">// Всё только начинается.</div>
          </div>
          <div className="anybyte-next-badge">
            <div className="next-badge-check">✓</div>
            <div>
              <small>Хорошим идеям нужен следующий шаг.</small>
              <b>Новая глава — за вами <span>↗</span></b>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
