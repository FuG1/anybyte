import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowRight,
  Heart,
  MessageSquare,
  Sparkles,
  GitBranch,
  ShieldCheck,
  Check,
  ChevronRight,
  ExternalLink,
  Flag,
  Package,
  Code2,
  FileText,
  Globe,
  Calendar,
  Eye,
  Github,
  Lock,
  Upload,
  ImagePlus,
  Plus,
  Save,
  Send,
  Layers,
  CheckCircle2,
  X,
  Info,
} from "lucide-react";
import { api, post, put, upload } from "./api";
import { GitHubRepositoryPicker } from "./GitHubRepositoryPicker";
import { githubRepositoryUrl } from "./github";
import { useApp } from "./App";
import type { Project, Audit } from "./types";
import { money, date, categories, stages } from "./types";
import {
  Avatar,
  Button,
  Empty,
  ErrorBox,
  LanguageBar,
  Loading,
  Modal,
  ProductArt,
  Status,
} from "./components";

export function ProjectPage() {
  const { id } = useParams();
  const { session, run, toast, favorites, toggleFavorite } = useApp();
  const [project, setProject] = useState<Project>(),
    [error, setError] = useState(""),
    [tab, setTab] = useState("overview"),
    [image, setImage] = useState(""),
    [report, setReport] = useState(false),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false);
  const nav = useNavigate();
  useEffect(() => {
    setProject(undefined);
    setError("");
    api<Project>("/projects/" + id)
      .then((p) => {
        setProject(p);
        setImage(p.cover);
      })
      .catch((e) => setError(e.message));
  }, [id]);
  const chat = (offer = false) =>
    run(async () => {
      setBusy(true);
      try {
        const chat = await post("/conversations", { projectId: id });
        nav("/messages/" + chat.id + (offer ? "?offer=true" : ""));
      } catch (e) {
        toast((e as Error).message);
      } finally {
        setBusy(false);
      }
    });
  if (error)
    return (
      <div className="container">
        <Empty title={error}>
          <Link className="button" to="/catalog">
            Вернуться в каталог
          </Link>
        </Empty>
      </div>
    );
  if (!project) return <Loading />;
  const p = project;
  const owner = session.user?.id === p.sellerId;
  return (
    <div className="container project-page">
      <div className="breadcrumbs">
        <Link to="/">Главная</Link>
        <ChevronRight size={13} />
        <Link to="/catalog">Каталог</Link>
        <ChevronRight size={13} />
        <span>{p.title}</span>
      </div>
      <div className="detail-heading">
        <div>
          <div className="detail-badges">
            <span className="tag">{p.category}</span>
            <span className="tag">{p.stage}</span>
            {p.source === "demo" && (
              <span className="tag demo-tag">Демо-проект</span>
            )}
            <Status status={p.status} />
          </div>
          <h1>
            {p.title}
            <span className="blue-dot">.</span>
          </h1>
          <p>{p.tagline}</p>
        </div>
        <button
          className={
            "button secondary favorite-detail " +
            (favorites.includes(p.id) ? "favorite-active" : "")
          }
          onClick={() => toggleFavorite(p)}
        >
          <Heart
            size={18}
            fill={favorites.includes(p.id) ? "currentColor" : "none"}
          />
          {favorites.includes(p.id) ? "В избранном" : "В избранное"}
        </button>
      </div>
      <div className="detail-layout">
        <div className="detail-main">
          <div className="detail-preview">
            <ProductArt kind={image} large title={p.title} />
          </div>
          <div className="screenshot-strip">
            {[p.cover, ...p.screenshots].map((cover, i) => (
              <button
                className={image === cover ? "selected" : ""}
                key={cover + i}
                onClick={() => setImage(cover)}
                aria-label={"Скриншот " + (i + 1)}
              >
                <ProductArt kind={cover} title={p.title} />
              </button>
            ))}
            {p.demoUrl && (
              <a href={p.demoUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={20} />
                <span>Открыть демо</span>
              </a>
            )}
          </div>
          <div className="detail-tabs" role="tablist">
            {[
              ["overview", "О проекте"],
              ["tech", "Технологии"],
              ["audit", "Аудит"],
              ["assets", "Активы и права"],
            ].map(([value, label]) => (
              <button
                key={value}
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
                className={tab === value ? "active" : ""}
              >
                {label}
                {value === "audit" && <Sparkles size={13} />}
              </button>
            ))}
          </div>
          <div className="detail-section" role="tabpanel">
            {tab === "overview" ? (
              <>
                <h2>Идея, которая ждёт продолжения</h2>
                <div className="prose">{p.description}</div>
                <div className="detail-facts">
                  <span>
                    <Calendar size={17} />
                    <small>Добавлен</small>
                    <b>{date(p.createdAt)}</b>
                  </span>
                  <span>
                    <GitBranch size={17} />
                    <small>Код обновлён</small>
                    <b>{date(p.codeUpdatedAt)}</b>
                  </span>
                  <span>
                    <Eye size={17} />
                    <small>Просмотры</small>
                    <b>{p.views}</b>
                  </span>
                </div>
              </>
            ) : tab === "tech" ? (
              <>
                <h2>На чём всё построено</h2>
                <p className="muted">
                  Стек определяется по зависимостям и конфигурации отдельно от
                  языков.
                </p>
                <div className="stack-tags large-tags">
                  {p.stack.length ? (
                    p.stack.map((s) => <span key={s}>{s}</span>)
                  ) : (
                    <span>Стек пока не определён</span>
                  )}
                </div>
                <h3>Распределение языков</h3>
                {Object.keys(p.languages).length ? (
                  <LanguageBar languages={p.languages} full />
                ) : (
                  <p className="muted">Нет данных об исходных файлах.</p>
                )}
                <p className="hint">
                  {p.source === "demo"
                    ? "Демонстрационные проценты, репозиторий не анализировался."
                    : p.source === "github"
                      ? "По объёму кода из GitHub Languages API."
                      : "По размерам исходных файлов ZIP, без каталогов зависимостей и сборки."}
                </p>
                <h3>Сторонние зависимости</h3>
                <p className="prose">{p.dependencies}</p>
                {p.repository && (
                  <a
                    className="text-link repository-url"
                    href={githubRepositoryUrl(p.repository)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Github size={17} />
                    {githubRepositoryUrl(p.repository)}
                    <ArrowUpRight size={16} />
                  </a>
                )}
                {p.privateRepository && (
                  <div className="info-panel compact">
                    <Lock size={20} />
                    <p>
                      Репозиторий приватный. Публикация объявления не открывает
                      доступ к исходному коду.
                    </p>
                  </div>
                )}
              </>
            ) : tab === "audit" ? (
              <>
                <div className="audit-detail-heading">
                  <div>
                    <span className="section-kicker">
                      <Sparkles size={15} />
                      {p.source === "demo" ? "ДЕМОНСТРАЦИЯ" : "ОБЗОР ПРОЕКТА"}
                    </span>
                    <h2>Больше контекста. Меньше догадок.</h2>
                  </div>
                  <span className="score-bubble">
                    {p.auditScore ?? "—"}
                    <small>/ 100</small>
                  </span>
                </div>
                <p>{p.auditSummary}</p>
                <p className="hint">
                  Дата аудита: {date(p.auditAt)} · Уверенность:{" "}
                  {p.source === "demo"
                    ? "демонстрация"
                    : "ограниченная; выводы требуют проверки"}
                </p>
                <div className="notice">
                  <Info size={19} />
                  <p>
                    {p.source === "demo"
                      ? "Этот балл и выводы вымышлены и показывают возможности интерфейса. Реального анализа репозитория не было."
                      : "Балл отражает комплектацию: документацию, признаки тестов и конфигурацию. Если выполнено ИИ-ревью кода, его замечания требуют проверки человеком. Полный отчёт с покрытием и цитатами доступен автору аудита."}
                  </p>
                </div>
                <div className="audit-checklist">
                  {[
                    "Структура и состав проекта",
                    "Документация и признаки тестов",
                    "Зависимости и запуск",
                    "Риски и рекомендации",
                  ].map((x) => (
                    <div key={x}>
                      <ShieldCheck size={18} />
                      {x}
                      <span>{p.auditScore ? "В сводке" : "Не проверено"}</span>
                    </div>
                  ))}
                </div>
                <p className="muted">
                  Без данных о выручке, расходах и спросе реальную
                  рентабельность определить невозможно. Цена объявления
                  установлена продавцом.
                </p>
                {owner && (
                  <Link className="button secondary" to="/dashboard?tab=audits">
                    Открыть полные отчёты <ArrowUpRight size={16} />
                  </Link>
                )}
              </>
            ) : (
              <>
                <h2>Что переходит в ваши руки</h2>
                <div className="asset-grid">
                  {p.assets.map((a) => (
                    <div key={a}>
                      <Package size={19} />
                      {a}
                      <Check size={15} />
                    </div>
                  ))}
                </div>
                <h3>Лицензия и передача прав</h3>
                <p className="prose">{p.license}</p>
                <div className="notice">
                  <ShieldCheck size={20} />
                  <p>
                    {p.rightsConfirmed
                      ? "Продавец заявил, что обладает правом продажи. Это заявление не является независимой юридической проверкой."
                      : "Права продавца пока не заявлены."}{" "}
                    Уточните лицензии сторонних компонентов и условия передачи в
                    договоре.
                  </p>
                </div>
                <p className="muted">
                  Встроенная передача прав и оплата пока не поддерживаются.
                  Согласуйте договор, расчёты и передачу активов самостоятельно.
                </p>
              </>
            )}
          </div>
        </div>
        <aside className="purchase-sidebar">
          <div className="purchase-card">
            <span className="section-kicker">ЦЕНА ПРОДАВЦА</span>
            <div className="purchase-price">{money(p.price)}</div>
            <p className="price-note">
              Хорошая основа для вашего следующего шага.
            </p>
            {owner ? (
              <Link
                className="button full-width"
                to={"/projects/" + p.id + "/edit"}
              >
                Управлять проектом <ArrowUpRight size={17} />
              </Link>
            ) : p.status === "selling" ? (
              <>
                <Button
                  className="full-width"
                  disabled={busy}
                  onClick={() => chat()}
                >
                  <MessageSquare size={17} />
                  Написать продавцу
                </Button>
                <Button
                  variant="secondary full-width"
                  disabled={busy}
                  onClick={() => chat(true)}
                >
                  Предложить цену <ArrowUpRight size={17} />
                </Button>
              </>
            ) : (
              <div className="notice">Проект уже не продаётся</div>
            )}
            <div className="purchase-includes">
              <ShieldCheck size={16} />
              <span>
                Сначала обсудите детали.
                <br />
                Расчёты — вне платформы.
              </span>
            </div>
            <div className="purchase-divider" />
            <Link to={"/users/" + p.seller.id} className="seller-profile">
              <Avatar name={p.seller.name} />
              <span>
                <strong>{p.seller.name}</strong>
                <small>
                  Автор проекта <ArrowUpRight size={11} />
                </small>
              </span>
            </Link>
            <p className="seller-bio">{p.seller.bio}</p>
            {p.seller.githubLogin && (
              <span className="seller-github">
                <Github size={14} />
                {p.seller.githubLogin}
                {p.source === "demo" && " · демо"}
              </span>
            )}
          </div>
          <div className="private-note">
            <Lock size={19} />
            <div>
              <strong>Исходники под защитой</strong>
              <p>
                В каталоге — описание и безопасная сводка. Доступ к коду
                обсуждается с автором.
              </p>
            </div>
          </div>
          <button
            className="report-button"
            onClick={() => run(() => setReport(true))}
          >
            <Flag size={14} />
            Пожаловаться на объявление
          </button>
        </aside>
      </div>
      {report && (
        <Modal title="Сообщить о проблеме" onClose={() => setReport(false)}>
          <p className="muted">
            Укажите, что не так с объявлением «{p.title}».
          </p>
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await post("/reports", { projectId: p.id, reason });
                setReport(false);
                toast("Жалоба отправлена модератору");
              } catch (e) {
                toast((e as Error).message);
              }
            }}
          >
            <textarea
              required
              minLength={3}
              maxLength={2000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Причина жалобы"
            />
            <Button type="submit">Отправить жалобу</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}

type ListingForm = {
  title: string;
  tagline: string;
  description: string;
  price: number;
  category: string;
  stage: string;
  assets: string[];
  license: string;
  dependencies: string;
  rightsConfirmed: boolean;
  cover: string;
  screenshots: string[];
  demoUrl: string;
};
const defaults: ListingForm = {
  title: "",
  tagline: "",
  description: "",
  price: 0,
  category: "SaaS",
  stage: "MVP",
  assets: ["Исходный код", "Документация"],
  license: "Передача прав по отдельному договору",
  dependencies: "Укажите сторонние сервисы и лицензии зависимостей",
  rightsConfirmed: false,
  cover: "orbit",
  screenshots: [],
  demoUrl: "",
};
export function Editor() {
  const { id } = useParams();
  const { session, version, toast } = useApp();
  const nav = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedRepository = githubRepositoryUrl(
    searchParams.get("repository"),
  );
  const [p, setP] = useState<Project>(),
    [form, setForm] = useState<ListingForm>(defaults),
    [repo, setRepo] = useState(requestedRepository),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [sourceTab, setSourceTab] = useState("github"),
    [aiConsent, setAiConsent] = useState(false),
    [audit, setAudit] = useState<Audit>(),
    [loading, setLoading] = useState(!!id);
  const change = <K extends keyof ListingForm>(key: K, value: ListingForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const selectRepository = (url: string) => {
    setRepo(url);
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (url) next.set("repository", url);
        else next.delete("repository");
        return next;
      },
      { replace: true },
    );
  };
  useEffect(() => {
    if (id && p?.id !== id) {
      const controller = new AbortController();
      setLoading(true);
      api<Project>("/projects/" + id, { signal: controller.signal })
        .then((project) => {
          if (controller.signal.aborted) return;
          if (project.sellerId !== session.user?.id)
            throw new Error("Редактировать проект может только владелец");
          setP(project);
          setForm({
            title: project.title,
            tagline: project.tagline,
            description: project.description,
            price: project.price,
            category: project.category,
            stage: project.stage,
            assets: project.assets,
            license: project.license,
            dependencies: project.dependencies,
            rightsConfirmed: project.rightsConfirmed,
            cover: project.cover,
            screenshots: project.screenshots,
            demoUrl: project.demoUrl || "",
          });
          setRepo(
            requestedRepository || githubRepositoryUrl(project.repository),
          );
          setSourceTab(project.source === "zip" ? "zip" : "github");
          setLoading(false);
        })
        .catch((e) => {
          if (!controller.signal.aborted) {
            setError(e.message);
            setLoading(false);
          }
        });
      return () => controller.abort();
    }
  }, [id, p?.id, session.user?.id, requestedRepository]);
  useEffect(() => {
    if (p?.id)
      api("/dashboard")
        .then((d) =>
          setAudit(d.audits.find((a: Audit) => a.projectId === p.id)),
        )
        .catch(() => {});
  }, [p?.id, version]);
  async function ensureDraft() {
    if (p) return p;
    const draft = await post<Project>("/projects", {
      ...form,
      title:
        form.title ||
        (sourceTab === "github" && githubRepositoryUrl(repo)
          ? repo.split("/").filter(Boolean).pop()
          : "Новый проект"),
      tagline: form.tagline || "Описание нового программного проекта",
      description:
        form.description ||
        "Черновик объявления. Описание проекта будет заполнено автором перед отправкой на модерацию.",
      price: form.price || 1,
    });
    setP(draft);
    return draft;
  }
  async function action(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  const sourceUpdate = (project: Project) => {
    setP(project);
    setRepo(githubRepositoryUrl(project.repository));
    nav("/projects/" + project.id + "/edit", { replace: true });
    toast("Источник подключён. Языки и стек обновлены.");
  };
  const save = async (submit: boolean) => {
    await action(submit ? "submit" : "save", async () => {
      const project = p
        ? await put<Project>("/projects/" + p.id, form)
        : await post<Project>("/projects", form);
      setP(project);
      if (submit) {
        await post("/projects/" + project.id + "/submit");
        toast("Проект отправлен на ручную модерацию");
        nav("/dashboard");
      } else {
        toast("Черновик сохранён");
        if (!id) nav("/projects/" + project.id + "/edit", { replace: true });
      }
    });
  };
  if (loading) return <Loading />;
  if (!session.user?.githubLinked)
    return (
      <div className="container editor-page">
        <Empty
          title="Свяжем код с его автором"
          description="Чтобы продавать проекты, привяжите GitHub в профиле. Покупателям привязка не нужна."
        >
          <Link className="button" to="/profile">
            <Github size={18} />
            Перейти в профиль
          </Link>
        </Empty>
      </div>
    );
  return (
    <div className="container editor-page">
      <div className="breadcrumbs">
        <Link to="/dashboard">Мои проекты</Link>
        <ChevronRight size={13} />
        <span>{id ? "Редактирование" : "Новый проект"}</span>
      </div>
      <div className="page-heading">
        <div>
          <span className="section-kicker">ДАЙТЕ СВОЕМУ КОДУ НОВЫЙ СТАРТ</span>
          <h1>
            {id ? "История продолжается" : "Расскажите о проекте"}
            <span className="blue-dot">.</span>
          </h1>
          <p>Начните с исходников. Остальное — дело нескольких минут.</p>
        </div>
        {p && <Status status={p.status} />}
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      {p?.status === "sold" && (
        <div className="notice">
          Проект продан. Сервер отклонит его редактирование.
        </div>
      )}
      <div className="editor-layout">
        <form
          id="listing-form"
          className="editor-form"
          onSubmit={(e) => {
            e.preventDefault();
            void save(false);
          }}
        >
          <section className="form-section" id="source">
            <div className="form-section-heading">
              <span>01</span>
              <div>
                <h2>Откуда начинается история</h2>
                <p>Ваш код останется приватным.</p>
              </div>
              <Lock size={20} />
            </div>
            <div className="segmented">
              <button
                type="button"
                className={sourceTab === "github" ? "active" : ""}
                onClick={() => setSourceTab("github")}
              >
                <Github size={16} />
                GitHub-репозиторий
              </button>
              <button
                type="button"
                className={sourceTab === "zip" ? "active" : ""}
                onClick={() => setSourceTab("zip")}
              >
                <Upload size={16} />
                ZIP-архив
              </button>
            </div>
            {sourceTab === "github" ? (
              <>
                <label>
                  Ссылка на репозиторий
                  <div className="input-with-button">
                    <input
                      value={repo}
                      onChange={(e) => setRepo(e.target.value)}
                      onBlur={() => {
                        const url = githubRepositoryUrl(repo);
                        if (url) selectRepository(url);
                      }}
                      placeholder="https://github.com/you/project"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={!!busy || !repo}
                      onClick={() =>
                        void action("repo", async () => {
                          const draft = await ensureDraft();
                          sourceUpdate(
                            await post(
                              "/projects/" + draft.id + "/repository",
                              { repository: repo },
                            ),
                          );
                          if (!form.title)
                            change(
                              "title",
                              repo.split("/").filter(Boolean).pop() || "",
                            );
                        })
                      }
                    >
                      {busy === "repo" ? "Подключаем…" : "Подключить"}
                    </Button>
                  </div>
                </label>
                <p className="hint">
                  Для приватных репозиториев установите GitHub App только на
                  выбранные проекты с read-only доступом к Contents и Metadata.
                </p>
                <GitHubRepositoryPicker
                  value={repo}
                  onChange={selectRepository}
                  disabled={!!busy}
                />
                {session.demo && (
                  <div className="demo-source">
                    <span>
                      <Code2 size={16} />
                      Нет ключей? Попробуйте вымышленный источник.
                    </span>
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() =>
                        void action("demo", async () => {
                          const draft = await ensureDraft();
                          sourceUpdate(
                            await post(
                              "/projects/" + draft.id + "/demo-source",
                            ),
                          );
                        })
                      }
                    >
                      Подключить демо <ArrowRight size={14} />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                <label className="file-drop">
                  <Upload size={28} />
                  <strong>
                    {busy === "archive"
                      ? "Проверяем архив…"
                      : "Выберите ZIP или перетащите сюда"}
                  </strong>
                  <span>До 20 МБ · распакованный объём до 100 МБ</span>
                  <input
                    type="file"
                    accept=".zip"
                    disabled={!!busy}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file)
                        void action("archive", async () => {
                          const draft = await ensureDraft();
                          sourceUpdate(
                            await upload(
                              "/projects/" + draft.id + "/archive",
                              file,
                            ),
                          );
                        });
                    }}
                  />
                </label>
                <div className="notice">
                  <ShieldCheck size={18} />
                  <p>
                    ZIP-объявления проходят ручную проверку модератором. Код не
                    исполняется; исходники не публикуются.
                  </p>
                </div>
              </>
            )}
            {p && p.source !== "none" && (
              <div className="connected-source">
                <CheckCircle2 size={19} />
                <div>
                  <strong>
                    {p.source === "demo" ? (
                      "Демонстрационный источник"
                    ) : p.source === "zip" ? (
                      "ZIP-архив подключён"
                    ) : (
                      <a
                        className="text-link repository-url"
                        href={githubRepositoryUrl(p.repository)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {githubRepositoryUrl(p.repository)}{" "}
                        <ExternalLink size={15} />
                      </a>
                    )}
                  </strong>
                  <span>
                    {p.source === "demo"
                      ? "Стек и языки вымышлены"
                      : p.privateRepository
                        ? "Приватный доступ"
                        : "GitHub API"}
                    {p.commitSha && " · " + p.commitSha.slice(0, 8)}
                  </span>
                </div>
              </div>
            )}
            {p && (
              <>
                <div className="stack-tags">
                  {p.stack.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
                <LanguageBar languages={p.languages} full />
              </>
            )}
          </section>
          <section className="form-section" id="details">
            <div className="form-section-heading">
              <span>02</span>
              <div>
                <h2>Покажите потенциал</h2>
                <p>Что вы создали и для кого это полезно?</p>
              </div>
            </div>
            <label>
              Название проекта
              <input
                required
                minLength={3}
                maxLength={120}
                value={form.title}
                onChange={(e) => change("title", e.target.value)}
                placeholder="Например, Orbit Analytics"
              />
            </label>
            <label>
              Краткое описание
              <textarea
                required
                minLength={10}
                maxLength={300}
                rows={2}
                value={form.tagline}
                onChange={(e) => change("tagline", e.target.value)}
                placeholder="Суть проекта в одном-двух предложениях"
              />
              <small className="char-count">{form.tagline.length}/300</small>
            </label>
            <label>
              История и возможности
              <textarea
                required
                minLength={30}
                maxLength={20000}
                rows={7}
                value={form.description}
                onChange={(e) => change("description", e.target.value)}
                placeholder="Что умеет продукт? Почему продаёте? Что предстоит доработать?"
              />
            </label>
            <div className="form-row">
              <label>
                Категория
                <select
                  value={form.category}
                  onChange={(e) => change("category", e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Стадия готовности
                <select
                  value={form.stage}
                  onChange={(e) => change("stage", e.target.value)}
                >
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="form-row">
              <label>
                Цена, ₽
                <input
                  required
                  type="number"
                  min={1}
                  max={100000000}
                  value={form.price || ""}
                  onChange={(e) => change("price", Number(e.target.value))}
                  placeholder="89 000"
                />
              </label>
              <label>
                Ссылка на демо <span className="optional">необязательно</span>
                <input
                  type="url"
                  pattern="https://.*"
                  value={form.demoUrl}
                  onChange={(e) => change("demoUrl", e.target.value)}
                  placeholder="https://your-project.app"
                />
              </label>
            </div>
          </section>
          <section className="form-section" id="visual">
            <div className="form-section-heading">
              <span>03</span>
              <div>
                <h2>Первое впечатление</h2>
                <p>Обложка и скриншоты помогают увидеть идею.</p>
              </div>
            </div>
            <div className="cover-picker">
              {[
                "orbit",
                "formly",
                "neuro",
                "flow",
                "shop",
                "commit",
                "pulse",
                "wander",
              ].map((kind) => (
                <button
                  type="button"
                  key={kind}
                  className={form.cover === kind ? "selected" : ""}
                  onClick={() => change("cover", kind)}
                  aria-label={"Обложка " + kind}
                >
                  <ProductArt kind={kind} />
                  {form.cover === kind && <Check size={14} />}
                </button>
              ))}
            </div>
            <div className="upload-actions">
              <label className="button secondary">
                <ImagePlus size={17} />
                Загрузить обложку
                <input
                  className="visually-hidden"
                  type="file"
                  accept="image/png,image/jpeg"
                  disabled={!!busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file)
                      void action("image", async () => {
                        const data = await upload("/media", file);
                        change("cover", data.url);
                      });
                  }}
                />
              </label>
              <label className="button secondary">
                <Plus size={17} />
                Добавить скриншот
                <input
                  className="visually-hidden"
                  type="file"
                  accept="image/png,image/jpeg"
                  disabled={!!busy || form.screenshots.length >= 8}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file)
                      void action("image", async () => {
                        const data = await upload("/media", file);
                        change("screenshots", [...form.screenshots, data.url]);
                      });
                  }}
                />
              </label>
            </div>
            <p className="hint">
              PNG или JPEG до 5 МБ. Изображения перекодируются, метаданные
              удаляются. До 8 скриншотов.
            </p>
            {form.cover.startsWith("/media/") && (
              <img
                className="uploaded-preview"
                src={form.cover}
                alt="Ваша обложка"
              />
            )}
            <div className="screenshot-uploads">
              {form.screenshots.map((url) => (
                <div key={url}>
                  <img src={url} alt="Скриншот" />
                  <button
                    type="button"
                    aria-label="Удалить скриншот"
                    onClick={() =>
                      change(
                        "screenshots",
                        form.screenshots.filter((s) => s !== url),
                      )
                    }
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
          <section className="form-section" id="assets">
            <div className="form-section-heading">
              <span>04</span>
              <div>
                <h2>Что вы передаёте</h2>
                <p>Прозрачные условия — основа хорошей сделки.</p>
              </div>
            </div>
            <div className="asset-checkboxes">
              {[
                "Исходный код",
                "Документация",
                "Домен",
                "Дизайн в Figma",
                "Инфраструктура",
                "Помощь с запуском",
                "База пользователей",
                "Бренд и контент",
              ].map((a) => (
                <label className="checkbox-label" key={a}>
                  <input
                    type="checkbox"
                    checked={form.assets.includes(a)}
                    onChange={() =>
                      change(
                        "assets",
                        form.assets.includes(a)
                          ? form.assets.filter((x) => x !== a)
                          : [...form.assets, a],
                      )
                    }
                  />
                  {a}
                </label>
              ))}
            </div>
            <label>
              Лицензия и условия передачи
              <textarea
                required
                maxLength={500}
                value={form.license}
                onChange={(e) => change("license", e.target.value)}
                rows={2}
              />
            </label>
            <label>
              Сторонние сервисы и зависимости
              <textarea
                required
                maxLength={3000}
                value={form.dependencies}
                onChange={(e) => change("dependencies", e.target.value)}
                rows={3}
              />
            </label>
            <label className="checkbox-label rights-check">
              <input
                type="checkbox"
                checked={form.rightsConfirmed}
                onChange={(e) => change("rightsConfirmed", e.target.checked)}
              />
              Я обладаю правом продажи и указал ограничения сторонних
              компонентов.
            </label>
          </section>
          <section className="form-section" id="audit">
            <div className="form-section-heading">
              <span>05</span>
              <div>
                <h2>Добавьте контекста с аудитом</h2>
                <p>Ревью кода с проблемами, строками и рекомендациями.</p>
              </div>
              <Sparkles size={21} />
            </div>
            <p className="muted">
              ИИ изучает содержимое исходников, ищет ошибки логики, риски
              безопасности, проблемы архитектуры и даёт рекомендации с указанием
              файлов и строк. Покрытие зависит от лимитов объёма; оно указано в
              отчёте. Код не выполняется. Без согласия доступна только проверка
              состава файлов.
            </p>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={aiConsent}
                onChange={(e) => setAiConsent(e.target.checked)}
                disabled={!session.aiConfigured}
              />
              Разрешаю передать Selectel Token Factory фрагменты исходного кода
              и пути файлов для этого аудита, в том числе из приватного
              репозитория.
            </label>
            <p className="hint">
              Чувствительные файлы исключаются, обнаруженные секреты
              маскируются. Фильтр не гарантирует удаления всех секретов — перед
              запуском проверьте исходники. Полный отчёт приватен. Запросы к ИИ
              расходуют лимит API платформы.
            </p>
            {!session.aiConfigured && (
              <p className="hint">
                Selectel Token Factory не настроен. Доступен статический анализ;
                демо-источники получают вымышленный демо-отчёт.
              </p>
            )}
            <Button
              type="button"
              variant="secondary"
              disabled={
                !!busy ||
                !p ||
                p.source === "none" ||
                audit?.status === "queued" ||
                audit?.status === "running"
              }
              onClick={() =>
                void action("audit", async () => {
                  const data = await post("/projects/" + p!.id + "/audits", {
                    aiConsent,
                    sourceCodeConsent: aiConsent,
                    aiProvider: "Selectel",
                  });
                  setAudit({
                    id: data.id,
                    projectId: p!.id,
                    status: data.status,
                    createdAt: new Date().toISOString(),
                  });
                  toast("Аудит поставлен в очередь");
                  setAiConsent(false);
                })
              }
            >
              <Sparkles size={17} />
              {audit?.status === "running"
                ? "Анализируем…"
                : audit?.status === "queued"
                  ? "В очереди…"
                  : aiConsent
                    ? "Запустить ИИ-аудит кода"
                    : "Проверить состав файлов"}
            </Button>
            {audit?.status === "completed" && (
              <div className="connected-source">
                <CheckCircle2 size={18} />
                <span>
                  Аудит завершён ·{" "}
                  {audit.result?.mode === "demo"
                    ? "демонстрация"
                    : audit.result?.mode === "ai-code"
                      ? "ИИ-ревью кода"
                      : "статические факты"}
                </span>
                <Link to="/dashboard?tab=audits" className="text-link">
                  Отчёт <ArrowUpRight size={14} />
                </Link>
              </div>
            )}
            {audit?.error && <ErrorBox>{audit.error}</ErrorBox>}
          </section>
          <div className="editor-bottom">
            <Button type="submit" variant="secondary" disabled={!!busy}>
              <Save size={17} />
              {busy === "save" ? "Сохраняем…" : "Сохранить черновик"}
            </Button>
            <Button
              type="button"
              disabled={
                !!busy || !form.rightsConfirmed || !p || p.source === "none"
              }
              onClick={() => {
                const el = document.getElementById(
                  "listing-form",
                ) as HTMLFormElement;
                if (el.reportValidity()) void save(true);
              }}
            >
              <Send size={17} />
              {busy === "submit" ? "Отправляем…" : "На модерацию"}
            </Button>
          </div>
        </form>
        <aside className="editor-guide">
          <div>
            <span className="section-kicker">ВАШЕ ОБЪЯВЛЕНИЕ</span>
            {[
              ["source", "Источник кода"],
              ["details", "О проекте"],
              ["visual", "Обложка и скриншоты"],
              ["assets", "Активы и права"],
              ["audit", "Аудит"],
            ].map(([anchor, label], i) => (
              <a href={"#" + anchor} key={anchor}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {label}
                <ChevronRight size={14} />
              </a>
            ))}
          </div>
          <div className="editor-tip">
            <ShieldCheck />
            <h3>Хорошие сделки начинаются с честности</h3>
            <p>
              Расскажите о недоработках, платных сервисах и ограничениях.
              Покупатель оценит прозрачность.
            </p>
          </div>
          {p && (
            <Link to={"/projects/" + p.id} className="text-link">
              Предпросмотр <ArrowUpRight size={15} />
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}
