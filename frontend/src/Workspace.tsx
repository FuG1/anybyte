import { useEffect, useState, useRef } from "react";
import { CodeAuditDetails } from "./CodeAuditDetails";
import { banDate } from "./BanScreen";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  Plus,
  Eye,
  Heart,
  MessageSquare,
  Sparkles,
  LayoutDashboard,
  Bell,
  MoreHorizontal,
  Edit3,
  EyeOff,
  Check,
  CheckCircle2,
  Clock,
  Send,
  Search,
  Shield,
  Flag,
  Ban,
  HelpCircle,
  Github,
  Lock,
  Save,
  UserRound,
  ChevronRight,
  Code2,
  Download,
  FileText,
  AlertTriangle,
  X,
  Package,
  Filter,
  LogOut,
  Inbox,
  Archive,
  Trash2,
} from "lucide-react";
import { api, post, put } from "./api";
import { GitHubConnection } from "./GitHubConnection";
import { useApp } from "./App";
import type {
  Project,
  Audit,
  Report,
  Notification,
  User,
  Chat,
  Message,
} from "./types";
import { money, date, statusLabels } from "./types";
import {
  Avatar,
  Button,
  Empty,
  ErrorBox,
  Loading,
  Modal,
  ProductArt,
  Status,
  ProjectCard,
} from "./components";

export function Dashboard() {
  const { session, version, toast } = useApp();
  const [data, setData] = useState<{
      projects: Project[];
      audits: Audit[];
      notifications: Notification[];
    }>(),
    [error, setError] = useState(""),
    [params, setParams] = useSearchParams(),
    [report, setReport] = useState<Audit>();
  const tab = params.get("tab") || "projects";
  const load = () =>
    api("/dashboard")
      .then(setData)
      .catch((e) => setError(e.message));
  useEffect(() => {
    void load();
  }, [version, session.user?.id]);
  const state = async (p: Project, action: string) => {
    try {
      await post("/projects/" + p.id + "/state/" + action);
      await load();
      toast(
        action === "sold"
          ? "Проект отмечен проданным"
          : action === "hide"
            ? "Проект скрыт"
            : "Проект возвращён в каталог",
      );
    } catch (e) {
      toast((e as Error).message);
    }
  };
  return (
    <div className="container dashboard-page">
      <div className="page-heading">
        <div>
          <span className="section-kicker">ВАШЕ ПРОСТРАНСТВО</span>
          <h1>
            Хорошо, что вы здесь<span className="blue-dot">.</span>
          </h1>
          <p>{session.user?.name.split(" ")[0]}, у ваших идей всё впереди.</p>
        </div>
        <Link className="button" to="/projects/new">
          <Plus size={18} />
          Добавить проект
        </Link>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      <div className="dashboard-stats">
        <div>
          <span>
            Мои проекты
            <Code2 size={18} />
          </span>
          <strong>{data?.projects.length ?? "—"}</strong>
          <small>Каждая идея чего-то стоит</small>
        </div>
        <div>
          <span>
            В продаже
            <Package size={18} />
          </span>
          <strong>
            {data?.projects.filter((p) => p.status === "selling").length ?? "—"}
          </strong>
          <small>Открыты новым возможностям</small>
        </div>
        <div>
          <span>
            Просмотры
            <Eye size={18} />
          </span>
          <strong>
            {data?.projects
              .reduce((sum, p) => sum + p.views, 0)
              .toLocaleString("ru-RU") ?? "—"}
          </strong>
          <small>Интерес к вашим проектам</small>
        </div>
        <div>
          <span>
            Аудиты
            <Sparkles size={18} />
          </span>
          <strong>
            {data?.audits.filter((a) => a.status === "completed").length ?? "—"}
          </strong>
          <small>Больше ясности о вашем коде</small>
        </div>
      </div>
      <div className="workspace-tabs">
        {[
          ["projects", "Мои проекты", <LayoutDashboard size={16} />],
          ["audits", "История аудитов", <Sparkles size={16} />],
          ["notifications", "Уведомления", <Bell size={16} />],
        ].map(([value, label, icon]) => (
          <button
            key={String(value)}
            className={tab === value ? "active" : ""}
            onClick={() => setParams({ tab: String(value) })}
          >
            {icon}
            {label}
            {value === "notifications" &&
              data?.notifications.some((n) => !n.read) && (
                <i className="unread-dot" />
              )}
          </button>
        ))}
        <Link to="/messages">
          <MessageSquare size={16} />
          Сообщения <ArrowUpRight size={14} />
        </Link>
      </div>
      {!data ? (
        <Loading />
      ) : tab === "projects" ? (
        <div className="workspace-panel">
          {data.projects.length ? (
            <>
              <div className="panel-heading">
                <h2>
                  Мои проекты <span>{data.projects.length}</span>
                </h2>
                <Link className="text-link" to="/profile">
                  Настройки профиля <ArrowUpRight size={14} />
                </Link>
              </div>
              <div className="project-table">
                {data.projects.map((p) => (
                  <div className="project-table-row" key={p.id}>
                    <Link
                      className="project-table-info"
                      to={"/projects/" + p.id}
                    >
                      <div className="table-cover">
                        <ProductArt kind={p.cover} />
                      </div>
                      <div>
                        <h3>{p.title}</h3>
                        <span>
                          {p.category} · {p.stage}
                        </span>
                        {p.reviewReason && (
                          <small className="review-reason">
                            Модерация: {p.reviewReason}
                          </small>
                        )}
                      </div>
                    </Link>
                    <div className="table-project-price">
                      {money(p.price)}
                      <small>
                        <Eye size={12} />
                        {p.views}
                      </small>
                    </div>
                    <Status status={p.status} />
                    <div className="table-actions">
                      {p.status !== "sold" && (
                        <Link
                          to={"/projects/" + p.id + "/edit"}
                          className="icon-button"
                          aria-label={"Редактировать " + p.title}
                        >
                          <Edit3 size={17} />
                        </Link>
                      )}
                      {p.status === "selling" && (
                        <button
                          className="icon-button"
                          title="Скрыть"
                          aria-label={"Скрыть " + p.title}
                          onClick={() => void state(p, "hide")}
                        >
                          <EyeOff size={17} />
                        </button>
                      )}
                      {p.status === "hidden" && (
                        <button
                          className="icon-button"
                          title="Вернуть в продажу"
                          aria-label={"Вернуть " + p.title}
                          onClick={() => void state(p, "resume")}
                        >
                          <Eye size={17} />
                        </button>
                      )}
                      {["selling", "hidden"].includes(p.status) && (
                        <button
                          className="button small secondary"
                          onClick={() => void state(p, "sold")}
                        >
                          <Check size={14} />
                          Продан
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <Empty
              title="Самое время дать коду продолжение"
              description="Добавьте первый проект. Начать можно с черновика."
            >
              <Link className="button" to="/projects/new">
                <Plus size={16} />
                Добавить проект
              </Link>
            </Empty>
          )}
        </div>
      ) : tab === "audits" ? (
        <div className="workspace-panel">
          <div className="panel-heading">
            <h2>История аудитов</h2>
            <span className="hint">Полные отчёты доступны только вам</span>
          </div>
          {data.audits.length ? (
            <div className="audit-history">
              {data.audits.map((a) => (
                <div key={a.id}>
                  <span className={"audit-run-icon " + a.status}>
                    <Sparkles size={20} />
                  </span>
                  <div>
                    <h3>
                      {data.projects.find((p) => p.id === a.projectId)?.title ||
                        "Проект"}
                    </h3>
                    <p>
                      {date(a.createdAt)} ·{" "}
                      {a.result?.mode === "demo"
                        ? "Демонстрационный отчёт"
                        : a.result?.mode === "ai-code"
                          ? "ИИ-аудит кода"
                          : a.result?.mode === "ai-assisted"
                            ? "Статические факты + ИИ"
                            : "Статический анализ"}
                    </p>
                    {a.error && (
                      <small className="review-reason">{a.error}</small>
                    )}
                  </div>
                  <span className="audit-run-status">
                    {
                      {
                        queued: "В очереди",
                        running: "Выполняется",
                        completed: "Готов",
                        failed: "Ошибка",
                      }[a.status]
                    }
                  </span>
                  {a.result && (
                    <Button
                      variant="secondary small"
                      onClick={() => setReport(a)}
                    >
                      Открыть <ArrowUpRight size={14} />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="Пока без аудитов"
              description="Запустите проверку в редакторе проекта — и отчёт появится здесь."
            />
          )}
        </div>
      ) : (
        <div className="workspace-panel">
          <div className="panel-heading">
            <h2>Уведомления</h2>
            <button
              className="text-button"
              onClick={() => void post("/notifications/read").then(load)}
            >
              Прочитать все
            </button>
          </div>
          {data.notifications.length ? (
            <div className="notification-list">
              {data.notifications.map((n) => (
                <Link to={n.link} key={n.id}>
                  <span className={!n.read ? "new" : ""}>
                    <Bell size={18} />
                  </span>
                  <div>
                    <strong>{n.text}</strong>
                    <small>{date(n.createdAt)}</small>
                  </div>
                  <ArrowUpRight size={16} />
                </Link>
              ))}
            </div>
          ) : (
            <Empty
              title="Пока всё спокойно"
              description="Здесь появятся результаты модерации, аудитов и новые сообщения."
            />
          )}
        </div>
      )}
      {report?.result && (
        <Modal
          title="Отчёт по проекту"
          wide
          onClose={() => setReport(undefined)}
        >
          <AuditReport report={report.result} />
        </Modal>
      )}
    </div>
  );
}
function AuditReport({ report: r }: { report: Report }) {
  return (
    <div className="audit-report">
      <div className="audit-report-banner">
        <Sparkles size={23} />
        <div>
          <h3>
            {r.mode === "demo"
              ? "Демонстрационный отчёт"
              : r.mode === "ai-code"
                ? "ИИ-аудит исходного кода"
                : r.mode === "ai-assisted"
                  ? "Статические факты с объяснением ИИ"
                  : "Статический отчёт"}
          </h3>
          <p>{r.coverage}</p>
        </div>
        <span>
          {r.score}
          <small>/100</small>
          <small>комплектация</small>
        </span>
      </div>
      <div className="report-meta">
        <span>
          Дата: <b>{date(r.date)}</b>
        </span>
        <span>
          Уверенность: <b>{r.confidence}</b>
        </span>
        {r.commitSha && (
          <span>
            Commit: <code>{r.commitSha}</code>
          </span>
        )}
      </div>
      {r.ai?.status && <CodeAuditDetails ai={r.ai} />}
      {[
        ["Наблюдаемые факты", r.facts, "facts"],
        ["Сильные стороны", r.strengths, "strengths"],
        ["Риски и ограничения", r.risks, "risks"],
        ["Рекомендации", r.recommendations, "recommendations"],
        ["Сценарии монетизации · гипотезы", r.monetization, "monetization"],
      ].map(([title, items, kind]) => (
        <section key={String(kind)} className={"report-section " + kind}>
          <h3>
            {kind === "risks" ? (
              <AlertTriangle size={18} />
            ) : kind === "strengths" ? (
              <CheckCircle2 size={18} />
            ) : (
              <FileText size={18} />
            )}{" "}
            {String(title)}
          </h3>
          <ul>
            {(items as string[]).map((text, i) => (
              <li key={i}>{text}</li>
            ))}
          </ul>
        </section>
      ))}
      <section className="report-section">
        <h3>Объём доработок</h3>
        <p>{r.effort}</p>
      </section>
      <section className="report-section valuation">
        <h3>Ориентир стоимости</h3>
        {r.valuation.low != null && r.valuation.high != null ? (
          <strong>
            {money(r.valuation.low)} — {money(r.valuation.high)}
          </strong>
        ) : (
          <strong>Недостаточно данных</strong>
        )}
        <p>{r.valuation.explanation}</p>
        <p>{r.profitability}</p>
      </section>
      {r.ai && !r.ai.status && (
        <section className="report-section">
          <h3>
            <Sparkles size={18} />
            Объяснение ИИ · гипотезы
          </h3>
          <p>{r.ai.summary || r.ai.error}</p>
          {r.ai.recommendations?.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
          {r.ai.assumptions?.map((text, i) => (
            <p className="muted" key={i}>
              Предположение: {text}
            </p>
          ))}
        </section>
      )}
      <p className="hint">
        Код не выполнялся. Аудит не подтверждает юридическую чистоту, отсутствие
        уязвимостей и будущие доходы.
      </p>
    </div>
  );
}

export function ProfilePage() {
  const { session, refresh, toast } = useApp();
  const u = session.user!;
  const [name, setName] = useState(u.name),
    [bio, setBio] = useState(u.bio),
    [contacts, setContacts] = useState(u.contacts),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div className="container profile-page">
      <div className="page-heading">
        <div>
          <span className="section-kicker">ПОЗНАКОМИМСЯ ПОБЛИЖЕ</span>
          <h1>
            Ваш профиль<span className="blue-dot">.</span>
          </h1>
          <p>За хорошим кодом всегда стоят люди.</p>
        </div>
      </div>
      <div className="profile-layout">
        <aside className="profile-summary">
          <Avatar name={u.name} size="large" />
          <h2>{u.name}</h2>
          <p>{u.email}</p>
          <span className="tag">
            {u.role === "Owner"
              ? "Владелец платформы"
              : u.role === "Admin"
                ? "Администратор"
                : u.role === "Moderator"
                  ? "Модератор"
                  : "Участник платформы"}
          </span>
          <Link to={"/users/" + u.id} className="text-link">
            Открыть публичный профиль <ArrowUpRight size={14} />
          </Link>
          <div className="profile-quick-links">
            <Link to="/dashboard">
              <LayoutDashboard size={16} />
              Мои проекты
              <ChevronRight size={14} />
            </Link>
            <Link to="/favorites">
              <Heart size={16} />
              Избранное
              <ChevronRight size={14} />
            </Link>
            <Link to="/dashboard?tab=audits">
              <Sparkles size={16} />
              Мои аудиты
              <ChevronRight size={14} />
            </Link>
            <Link to="/messages">
              <MessageSquare size={16} />
              Сообщения
              <ChevronRight size={14} />
            </Link>
          </div>
        </aside>
        <div>
          <section className="form-section">
            <h2>Немного о вас</h2>
            <p className="muted">
              Имя, описание и контакты будут видны в публичном профиле.
            </p>
            {error && <ErrorBox>{error}</ErrorBox>}
            <form
              className="form-stack"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                try {
                  await put("/profile", { name, bio, contacts });
                  await refresh();
                  toast("Профиль обновлён");
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <label>
                Имя
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                О себе
                <textarea
                  maxLength={2000}
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Что вы создаёте? Какой проект хотите найти?"
                />
              </label>
              <label>
                Публичные контакты
                <input
                  maxLength={500}
                  value={contacts}
                  onChange={(e) => setContacts(e.target.value)}
                  placeholder="Telegram, сайт или рабочий email"
                />
              </label>
              <Button type="submit" disabled={busy}>
                <Save size={16} />
                {busy ? "Сохраняем…" : "Сохранить изменения"}
              </Button>
            </form>
          </section>
          <GitHubConnection />
        </div>
      </div>
    </div>
  );
}
export function PublicProfile() {
  const { id } = useParams();
  const { favorites, toggleFavorite } = useApp();
  const [user, setUser] = useState<User>(),
    [projects, setProjects] = useState<Project[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    Promise.all([api<User>("/users/" + id), api("/projects?seller=" + id)])
      .then(([u, p]) => {
        setUser(u);
        setProjects(p.items);
      })
      .catch((e) => setError(e.message));
  }, [id]);
  return (
    <div className="container public-profile">
      {error ? (
        <ErrorBox>{error}</ErrorBox>
      ) : !user ? (
        <Loading />
      ) : (
        <>
          <div className="public-profile-heading">
            <Avatar name={user.name} size="large" />
            <div>
              <span className="section-kicker">АВТОР ПРОЕКТОВ</span>
              <h1>{user.name}</h1>
              <p>{user.bio}</p>
              <div className="public-profile-meta">
                {user.githubLogin && (
                  <span>
                    <Github size={16} />
                    {user.githubLogin}
                  </span>
                )}
                {user.contacts && <span>{user.contacts}</span>}
                <span>На платформе с {date(user.createdAt)}</span>
              </div>
            </div>
          </div>
          <div className="section-heading">
            <h2>
              Проекты автора{" "}
              <span className="count-label">{projects.length}</span>
            </h2>
          </div>
          {projects.length ? (
            <div className="project-grid">
              {projects.map((p) => (
                <ProjectCard
                  key={p.id}
                  project={p}
                  favorite={favorites.includes(p.id)}
                  onFavorite={toggleFavorite}
                />
              ))}
            </div>
          ) : (
            <Empty title="Пока без активных проектов" />
          )}
        </>
      )}
    </div>
  );
}

export function Messages() {
  const { id } = useParams();
  const nav = useNavigate();
  const { session, version, toast } = useApp();
  const [params] = useSearchParams();
  const [chats, setChats] = useState<Chat[]>([]),
    [selected, setSelected] = useState<Chat>(),
    [messages, setMessages] = useState<Message[]>([]),
    [text, setText] = useState(""),
    [offerOpen, setOfferOpen] = useState(params.get("offer") === "true"),
    [offer, setOffer] = useState(""),
    [search, setSearch] = useState(""),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [reported, setReported] = useState<Message>(),
    [reason, setReason] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const load = async () => {
    try {
      const all = await api<Chat[]>("/conversations");
      setChats(all);
      let chat = all.find((c) => c.id === id);
      if (id && !chat) chat = await api<Chat>("/conversations/" + id);
      setSelected(chat);
      if (id) {
        setMessages(await api<Message[]>("/conversations/" + id + "/messages"));
      }
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    setOfferOpen(params.get("offer") === "true");
    setText("");
    setOffer("");
    setMessages([]);
  }, [id]);
  useEffect(() => {
    void load();
  }, [id, version, session.user?.id]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length, id]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setBusy(true);
    try {
      await post("/conversations/" + id + "/messages", {
        text: offerOpen ? text || "Предлагаю свою цену за проект" : text,
        offer: offerOpen ? Number(offer) : null,
      });
      setText("");
      setOffer("");
      setOfferOpen(false);
      await load();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const block = async () => {
    if (!selected) return;
    try {
      await post("/users/" + selected.other.id + "/block");
      await load();
      toast(
        selected.blocked
          ? "Пользователь разблокирован"
          : "Пользователь заблокирован для переписки",
      );
    } catch (e) {
      toast((e as Error).message);
    }
  };
  const support = async () => {
    try {
      const chat = await post("/conversations", {
        subject: "Вопрос по платформе",
      });
      nav("/messages/" + chat.id);
    } catch (e) {
      toast((e as Error).message);
    }
  };
  return (
    <div className="container messages-page">
      <div className="page-heading">
        <div>
          <span className="section-kicker">
            БОЛЬШИЕ ИДЕИ НАЧИНАЮТСЯ С РАЗГОВОРА
          </span>
          <h1>
            На связи<span className="blue-dot">.</span>
          </h1>
        </div>
        <Button variant="secondary" onClick={() => void support()}>
          <HelpCircle size={17} />
          Поддержка
        </Button>
      </div>
      <div className={"messenger " + (id ? "chat-selected" : "")}>
        <aside className="chat-list">
          <div className="chat-list-header">
            <h2>
              Сообщения <span>{chats.length}</span>
            </h2>
            <div className="chat-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Найти диалог"
                aria-label="Поиск диалогов"
              />
            </div>
          </div>
          {loading ? (
            <Loading />
          ) : chats.length === 0 ? (
            <Empty
              title="Всё начинается с «привет»"
              description="Напишите автору проекта или в поддержку."
            />
          ) : (
            <div className="chat-list-scroll">
              {chats
                .filter((c) =>
                  (c.subject + " " + c.other?.name)
                    .toLowerCase()
                    .includes(search.toLowerCase()),
                )
                .map((c) => (
                  <Link
                    className={
                      "chat-list-item " + (c.id === id ? "selected" : "")
                    }
                    key={c.id}
                    to={"/messages/" + c.id}
                  >
                    <Avatar
                      name={c.support ? "Поддержка" : c.other?.name || "Автор"}
                    />
                    <div>
                      <span>
                        <strong>
                          {c.support ? "Поддержка Anybyte" : c.other?.name}
                        </strong>
                        <small>
                          {new Date(c.updatedAt).toLocaleDateString("ru-RU", {
                            day: "numeric",
                            month: "short",
                          })}
                        </small>
                      </span>
                      <b>{c.subject}</b>
                      <p>{c.last || "Начните разговор"}</p>
                    </div>
                    {c.unread > 0 && <em>{c.unread}</em>}
                  </Link>
                ))}
            </div>
          )}
        </aside>
        <div className="chat-pane">
          {error && <ErrorBox>{error}</ErrorBox>}
          {!selected ? (
            <Empty
              title="У каждого проекта есть история"
              description="Выберите диалог и познакомьтесь с ней."
            >
              <MessageSquare size={38} />
            </Empty>
          ) : (
            <>
              <div className="chat-heading">
                <button
                  className="icon-button back-to-chats"
                  onClick={() => nav("/messages")}
                  aria-label="Назад к диалогам"
                >
                  <ArrowLeftIcon />
                </button>
                <Avatar name={selected.other?.name || "Поддержка"} />
                <div>
                  <strong>
                    {selected.support
                      ? "Поддержка Anybyte"
                      : selected.other?.name}
                  </strong>
                  <span>
                    {selected.support
                      ? "Обращение · " +
                        (selected.status === "closed" ? "закрыто" : "открыто")
                      : "Переписка по проекту"}
                  </span>
                </div>
                {!selected.support && (
                  <button
                    className={
                      "icon-button " + (selected.blocked ? "danger" : "")
                    }
                    onClick={() => void block()}
                    title={
                      selected.blocked
                        ? "Разблокировать"
                        : "Заблокировать пользователя"
                    }
                    aria-label={
                      selected.blocked
                        ? "Разблокировать пользователя"
                        : "Заблокировать пользователя"
                    }
                  >
                    <Ban size={18} />
                  </button>
                )}
              </div>
              {selected.project && (
                <Link
                  className="chat-project"
                  to={"/projects/" + selected.project.id}
                >
                  <div className="chat-project-cover">
                    <ProductArt kind={selected.project.cover} />
                  </div>
                  <div>
                    <small>Обсуждаете проект</small>
                    <strong>{selected.project.title}</strong>
                  </div>
                  <b>{money(selected.project.price)}</b>
                  <ArrowUpRight size={15} />
                </Link>
              )}
              <div className="chat-messages">
                <div className="chat-privacy">
                  <Lock size={12} />
                  {selected.support
                    ? "Это обращение доступно сотрудникам поддержки."
                    : "Переписка доступна участникам. При жалобе модератор увидит только выбранное сообщение."}
                </div>
                {messages.map((m, i) => (
                  <div
                    className={
                      "message-row " +
                      (m.senderId === session.user!.id ? "mine" : "")
                    }
                    key={m.id}
                  >
                    {(i === 0 ||
                      new Date(messages[i - 1].createdAt).toDateString() !==
                        new Date(m.createdAt).toDateString()) && (
                      <div className="message-date">{date(m.createdAt)}</div>
                    )}
                    <div className="message-bubble">
                      {m.offer != null && (
                        <div className="offer-card">
                          <span>
                            <Package size={16} />
                            Предложение цены
                          </span>
                          <strong>{money(m.offer)}</strong>
                          {m.accepted ? (
                            <span className="offer-accepted">
                              <CheckCircle2 size={14} />
                              Цена согласована
                            </span>
                          ) : (
                            selected.sellerId === session.user!.id &&
                            m.senderId !== session.user!.id &&
                            !selected.support && (
                              <button
                                onClick={async () => {
                                  try {
                                    await post("/messages/" + m.id + "/accept");
                                    await load();
                                    toast(
                                      "Цена согласована. Обсудите договор и передачу активов.",
                                    );
                                  } catch (e) {
                                    toast((e as Error).message);
                                  }
                                }}
                              >
                                Принять предложение <Check size={14} />
                              </button>
                            )
                          )}
                        </div>
                      )}
                      <p>{m.text}</p>
                      <div className="message-time">
                        <span>
                          {new Date(m.createdAt).toLocaleTimeString("ru-RU", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {m.senderId === session.user!.id ? (
                          <Check size={12} />
                        ) : (
                          <button
                            onClick={() => {
                              setReported(m);
                              setReason("");
                            }}
                            aria-label="Пожаловаться на сообщение"
                          >
                            <Flag size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={bottom} />
              </div>
              <form className="chat-compose" onSubmit={send}>
                {selected.blocked || selected.status === "closed" ? (
                  <p className="muted">
                    {selected.blocked
                      ? "Переписка заблокирована. Снимите блокировку, чтобы продолжить."
                      : "Обращение закрыто."}
                  </p>
                ) : (
                  <>
                    {offerOpen && (
                      <div className="offer-input">
                        <span>Предложить цену</span>
                        <input
                          type="number"
                          required
                          min={1}
                          max={100000000}
                          value={offer}
                          onChange={(e) => setOffer(e.target.value)}
                          placeholder="Сумма, ₽"
                          aria-label="Предложенная цена"
                        />
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => setOfferOpen(false)}
                          aria-label="Отменить предложение"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    )}
                    <div className="compose-row">
                      <textarea
                        maxLength={4000}
                        required={!offerOpen}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Напишите что-нибудь хорошее…"
                        rows={1}
                        aria-label="Текст сообщения"
                        onKeyDown={(e) => {
                          if (
                            e.key === "Enter" &&
                            !e.shiftKey &&
                            !e.nativeEvent.isComposing
                          ) {
                            e.preventDefault();
                            e.currentTarget.form?.requestSubmit();
                          }
                        }}
                      />
                      <Button
                        type="submit"
                        disabled={busy || (!text.trim() && !offerOpen)}
                        aria-label="Отправить сообщение"
                      >
                        <Send size={18} />
                      </Button>
                    </div>
                    <div className="compose-footer">
                      {!selected.support &&
                        selected.project &&
                        selected.buyerId === session.user!.id && (
                          <button
                            type="button"
                            onClick={() => setOfferOpen(!offerOpen)}
                          >
                            <Package size={13} />
                            Предложить цену
                          </button>
                        )}
                      <span>
                        Enter — отправить · Shift + Enter — новая строка
                      </span>
                    </div>
                  </>
                )}
              </form>
            </>
          )}
        </div>
      </div>
      {reported && (
        <Modal
          title="Пожаловаться на сообщение"
          onClose={() => setReported(undefined)}
        >
          <div className="reported-message">{reported.text}</div>
          <p className="hint">
            Модератор получит это сообщение и причину жалобы. Остальная личная
            переписка ему недоступна.
          </p>
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await post("/reports", { messageId: reported.id, reason });
                setReported(undefined);
                toast("Жалоба отправлена");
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
            <Button type="submit">Отправить</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
function ArrowLeftIcon() {
  return <ArrowRight style={{ transform: "rotate(180deg)" }} size={18} />;
}

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  blocked: boolean;
  ban?: import("./types").Ban;
  githubLogin?: string;
  createdAt: string;
};
type AdminReport = {
  id: string;
  reporterId: string;
  projectId?: string;
  messageId?: string;
  reason: string;
  status: string;
  resolution?: string;
  createdAt: string;
  reportedMessage?: string;
};
type Support = {
  id: string;
  buyerId: string;
  subject: string;
  status: string;
  updatedAt: string;
};
type Log = {
  id: number;
  actorId: string;
  action: string;
  target: string;
  reason: string;
  createdAt: string;
};
type AdminData = {
  projects: Project[];
  users: AdminUser[];
  reports: AdminReport[];
  support: Support[];
  logs: Log[];
};
const adminRoleLabels: Record<string, string> = {
  Owner: "Владелец платформы",
  User: "Участник",
  Moderator: "Модератор",
  Admin: "Администратор",
};
const adminLogLabels: Record<string, string> = {
  block: "Аккаунт заблокирован",
  unblock: "Блокировка снята",
  "expire-ban": "Срок блокировки истёк",
  "grant-moderator": "Назначен модератор",
  "revoke-moderator": "Снята роль модератора",
  "grant-admin": "Назначен администратор",
  "revoke-admin": "Снята роль администратора",
  "grant-owner": "Назначен владелец платформы",
  "revoke-owner": "Снята роль владельца",
  "bootstrap-owner": "Назначен первый владелец",
};
export function AdminPage() {
  const { session, version, toast, refresh } = useApp();
  const [data, setData] = useState<AdminData>(),
    [error, setError] = useState(""),
    [tab, setTab] = useState("pending"),
    [search, setSearch] = useState(""),
    [action, setAction] = useState<{
      type: string;
      id: string;
      action: string;
      label: string;
      expectedRole?: string;
      userName?: string;
      userBlocked?: boolean;
    }>(),
    [reason, setReason] = useState(""),
    [banDuration, setBanDuration] = useState("10080"),
    [customBanMinutes, setCustomBanMinutes] = useState("120"),
    [busy, setBusy] = useState(false);
  const load = () =>
    api<AdminData>("/admin")
      .then(setData)
      .catch((e) => setError(e.message));
  useEffect(() => {
    if (["Owner", "Admin", "Moderator"].includes(session.user?.role || ""))
      void load();
  }, [version, session.user?.id]);
  if (!["Owner", "Admin", "Moderator"].includes(session.user?.role || ""))
    return (
      <div className="container">
        <Empty
          title="Эта часть платформы для команды"
          description="Сервер проверяет права модератора или администратора."
        />
      </div>
    );
  const open = (type: string, id: string, value: string, label: string) => {
    setReason("");
    setBanDuration("10080");
    setCustomBanMinutes("120");
    const targetUser =
      type === "role" || type === "platformRole" || type === "user"
        ? data?.users.find((user) => user.id === id)
        : undefined;
    setAction({
      type,
      id,
      action: value,
      label,
      expectedRole: targetUser?.role,
      userBlocked: targetUser?.blocked,
      userName: targetUser
        ? `${targetUser.name} (${targetUser.email})`
        : undefined,
    });
  };
  const moderate = async (id: string, action: string, reason?: string) => {
    await post("/admin/projects/" + id, {
      action,
      reason,
      expectedUpdatedAt: data?.projects.find((project) => project.id === id)
        ?.updatedAt,
    });
    await load();
    toast("Решение сохранено в журнале");
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!action) return;
    setBusy(true);
    try {
      if (action.type === "project")
        await moderate(action.id, action.action, reason);
      else if (action.type === "user")
        await post("/admin/users/" + action.id, {
          reason,
          blocked: !action.userBlocked,
          expectedBlocked: action.userBlocked,
          durationMinutes:
            action.userBlocked || banDuration === "permanent"
              ? null
              : Number(
                  banDuration === "custom" ? customBanMinutes : banDuration,
                ),
        });
      else if (action.type === "role")
        await put("/admin/users/" + action.id + "/role", {
          role: action.action,
          expectedRole: action.expectedRole,
          reason,
        });
      else if (action.type === "platformRole") {
        await put("/admin/users/" + action.id + "/platform-role", {
          role: action.action,
          expectedRole: action.expectedRole,
          reason,
        });
        if (action.id === session.user?.id) {
          await refresh();
          toast("Ваша роль изменена. Войдите заново.");
          setAction(undefined);
          return;
        }
      } else await post("/admin/reports/" + action.id, { reason });
      await load();
      setAction(undefined);
      toast("Изменения сохранены");
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const match = (value: string) =>
    value.toLowerCase().includes(search.toLowerCase());
  const isOwner = session.user?.role === "Owner";
  const activeOwners =
    data?.users.filter((user) => user.role === "Owner" && !user.blocked)
      .length || 0;
  const lastOwner = (user: AdminUser) =>
    user.role === "Owner" && !user.blocked && activeOwners <= 1;
  return (
    <div className="container admin-page">
      <div className="page-heading">
        <div>
          <span className="section-kicker">
            <Shield size={15} />
            КОМАНДА ANYBYTE
          </span>
          <h1>
            Порядок за кулисами<span className="blue-dot">.</span>
          </h1>
          <p>Прозрачная модерация, безопасное сообщество.</p>
        </div>
        <span className="tag">{adminRoleLabels[session.user?.role || ""]}</span>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      <div className="admin-stats">
        <div>
          <Clock size={20} />
          <strong>
            {data?.projects.filter((p) => p.review === "pending").length ?? "—"}
          </strong>
          <span>Ждут проверки</span>
        </div>
        <div>
          <Flag size={20} />
          <strong>
            {data?.reports.filter((r) => r.status === "open").length ?? "—"}
          </strong>
          <span>Открытых жалоб</span>
        </div>
        <div>
          <HelpCircle size={20} />
          <strong>
            {data?.support.filter((c) => c.status === "open").length ?? "—"}
          </strong>
          <span>Обращений</span>
        </div>
        <div>
          <UserRound size={20} />
          <strong>{data?.users.length ?? "—"}</strong>
          <span>Пользователей</span>
        </div>
      </div>
      <div className="workspace-tabs admin-tabs">
        {[
          ["pending", "На модерации"],
          ["projects", "Все проекты"],
          ["users", "Пользователи"],
          ["reports", "Жалобы"],
          ["support", "Поддержка"],
          ["logs", "Журнал действий"],
        ].map(([key, label]) => (
          <button
            className={tab === key ? "active" : ""}
            key={key}
            onClick={() => {
              setTab(key);
              setSearch("");
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="admin-search">
        <Search size={18} />
        <input
          aria-label="Поиск в панели управления"
          placeholder="Поиск по текущему разделу"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {!data ? (
        <Loading />
      ) : (
        <div className="workspace-panel">
          {["pending", "projects"].includes(tab) ? (
            <>
              {data.projects.filter(
                (p) =>
                  (tab !== "pending" || p.review === "pending") &&
                  match(p.title + " " + p.seller.name),
              ).length === 0 ? (
                <Empty
                  title="Здесь всё в порядке"
                  description="Нет проектов, подходящих под условия."
                />
              ) : (
                data.projects
                  .filter(
                    (p) =>
                      (tab !== "pending" || p.review === "pending") &&
                      match(p.title + " " + p.seller.name),
                  )
                  .map((p) => (
                    <div className="admin-project-row" key={p.id}>
                      <div className="table-cover">
                        <ProductArt kind={p.cover} />
                      </div>
                      <div className="admin-project-info">
                        <Link to={"/projects/" + p.id}>
                          <h3>
                            {p.title}
                            <ArrowUpRight size={14} />
                          </h3>
                        </Link>
                        <p>
                          {p.seller.name} · {money(p.price)} ·{" "}
                          {p.source === "zip"
                            ? "ZIP · ручная проверка"
                            : p.source === "demo"
                              ? "Демо-источник"
                              : "GitHub"}
                        </p>
                        <Status status={p.status} />
                        {p.reviewReason && <small>{p.reviewReason}</small>}
                        {p.source === "zip" && (
                          <a
                            className="text-link"
                            href={"/api/projects/" + p.id + "/archive"}
                          >
                            <Download size={13} />
                            Скачать ZIP для проверки
                          </a>
                        )}
                      </div>
                      <div className="admin-row-actions">
                        {p.review === "pending" && (
                          <>
                            <Button
                              variant="small"
                              onClick={() =>
                                void moderate(p.id, "approve").catch((e) =>
                                  toast(e.message),
                                )
                              }
                            >
                              <Check size={15} />
                              Одобрить
                            </Button>
                            <Button
                              variant="small secondary"
                              onClick={() =>
                                open(
                                  "project",
                                  p.id,
                                  "reject",
                                  "Отклонить «" + p.title + "»",
                                )
                              }
                            >
                              Отклонить
                            </Button>
                          </>
                        )}
                        {p.status === "selling" && (
                          <button
                            className="icon-button"
                            aria-label={"Скрыть " + p.title}
                            onClick={() =>
                              open(
                                "project",
                                p.id,
                                "hide",
                                "Скрыть «" + p.title + "»",
                              )
                            }
                          >
                            <EyeOff size={17} />
                          </button>
                        )}
                        {["Owner", "Admin"].includes(
                          session.user?.role || "",
                        ) && (
                          <button
                            className="icon-button danger"
                            aria-label={"Удалить " + p.title}
                            onClick={() =>
                              open(
                                "project",
                                p.id,
                                "delete",
                                "Удалить «" + p.title + "»",
                              )
                            }
                          >
                            <Trash2 size={17} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
              )}
            </>
          ) : tab === "users" ? (
            <div className="admin-users">
              {data.users
                .filter((u) =>
                  match(
                    u.name +
                      " " +
                      u.email +
                      " " +
                      (adminRoleLabels[u.role] || u.role),
                  ),
                )
                .map((u) => (
                  <div key={u.id}>
                    <Avatar name={u.name} />
                    <div>
                      <strong>{u.name}</strong>
                      <small>{u.email}</small>
                    </div>
                    <span className="tag">
                      {adminRoleLabels[u.role] || u.role}
                    </span>
                    <span className={u.blocked ? "danger" : "muted"}>
                      {u.blocked ? "Заблокирован" : "Активен"}
                      {u.blocked && (
                        <>
                          <small>
                            {u.ban?.until
                              ? `До ${banDate(u.ban.until)}`
                              : "Бессрочно"}
                          </small>
                          <small className="ban-reason">{u.ban?.reason}</small>
                        </>
                      )}
                    </span>
                    {(isOwner ||
                      (session.user?.role === "Admin" &&
                        !["Owner", "Admin"].includes(u.role))) && (
                      <div className="admin-user-actions">
                        {isOwner ? (
                          <Button
                            variant="small secondary"
                            disabled={
                              busy ||
                              lastOwner(u) ||
                              (u.blocked && u.role === "User")
                            }
                            title={
                              lastOwner(u)
                                ? "Сначала назначьте другого владельца"
                                : u.blocked && u.role === "User"
                                  ? "Сначала разблокируйте пользователя"
                                  : undefined
                            }
                            onClick={() =>
                              open(
                                "platformRole",
                                u.id,
                                u.blocked || ["Owner", "Admin"].includes(u.role)
                                  ? "User"
                                  : "Admin",
                                "Изменить роль пользователя",
                              )
                            }
                          >
                            <Shield size={14} />
                            Изменить роль
                          </Button>
                        ) : (
                          <Button
                            variant="small secondary"
                            disabled={
                              busy || (u.blocked && u.role !== "Moderator")
                            }
                            title={
                              u.blocked && u.role !== "Moderator"
                                ? "Сначала разблокируйте пользователя"
                                : undefined
                            }
                            onClick={() =>
                              open(
                                "role",
                                u.id,
                                u.role === "Moderator" ? "User" : "Moderator",
                                u.role === "Moderator"
                                  ? "Снять роль модератора"
                                  : "Назначить модератором",
                              )
                            }
                          >
                            <Shield size={14} />
                            {u.role === "Moderator"
                              ? "Снять роль модератора"
                              : "Назначить модератором"}
                          </Button>
                        )}
                        {u.id !== session.user?.id && (
                          <Button
                            variant="small secondary"
                            disabled={busy || lastOwner(u)}
                            title={
                              lastOwner(u)
                                ? "Нельзя заблокировать последнего владельца"
                                : undefined
                            }
                            onClick={() =>
                              open(
                                "user",
                                u.id,
                                "block",
                                u.blocked
                                  ? "Разблокировать пользователя"
                                  : "Заблокировать пользователя",
                              )
                            }
                          >
                            <Ban size={14} />
                            {u.blocked ? "Разблокировать" : "Заблокировать"}
                          </Button>
                        )}
                        {lastOwner(u) && (
                          <small>Последний активный владелец</small>
                        )}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          ) : tab === "reports" ? (
            <>
              {data.reports.filter((r) => match(r.reason)).length ? (
                data.reports
                  .filter((r) => match(r.reason))
                  .map((r) => (
                    <div className="report-admin-card" key={r.id}>
                      <div>
                        <span className="tag">
                          {r.status === "open" ? "Открыта" : "Рассмотрена"}
                        </span>
                        <small>{date(r.createdAt)}</small>
                      </div>
                      <h3>{r.reason}</h3>
                      {r.projectId && (
                        <Link
                          className="text-link"
                          to={"/projects/" + r.projectId}
                        >
                          Открыть объявление <ArrowUpRight size={14} />
                        </Link>
                      )}
                      {r.reportedMessage && (
                        <>
                          <small>Сообщение, на которое пожаловались</small>
                          <blockquote>{r.reportedMessage}</blockquote>
                          <p className="hint">
                            Доступ к остальной личной переписке не
                            предоставляется.
                          </p>
                        </>
                      )}
                      {r.resolution ? (
                        <p>Решение: {r.resolution}</p>
                      ) : (
                        <Button
                          variant="small secondary"
                          onClick={() =>
                            open(
                              "report",
                              r.id,
                              "resolve",
                              "Рассмотреть жалобу",
                            )
                          }
                        >
                          Добавить решение
                        </Button>
                      )}
                    </div>
                  ))
              ) : (
                <Empty title="Жалоб пока нет" />
              )}
            </>
          ) : tab === "support" ? (
            <>
              {data.support.filter((c) => match(c.subject)).length ? (
                data.support
                  .filter((c) => match(c.subject))
                  .map((c) => (
                    <div className="support-row" key={c.id}>
                      <span className="support-icon">
                        <HelpCircle size={23} />
                      </span>
                      <div>
                        <h3>{c.subject}</h3>
                        <p>
                          {data.users.find((u) => u.id === c.buyerId)?.name} ·{" "}
                          {date(c.updatedAt)} ·{" "}
                          {c.status === "closed" ? "Закрыто" : "Открыто"}
                        </p>
                      </div>
                      <Link
                        className="button small secondary"
                        to={"/messages/" + c.id}
                      >
                        Открыть <ArrowUpRight size={14} />
                      </Link>
                      {c.status === "open" && (
                        <button
                          className="text-button"
                          onClick={async () => {
                            try {
                              await post("/admin/support/" + c.id + "/close");
                              await load();
                              toast("Обращение закрыто");
                            } catch (e) {
                              toast((e as Error).message);
                            }
                          }}
                        >
                          Закрыть
                        </button>
                      )}
                    </div>
                  ))
              ) : (
                <Empty title="Нет обращений в поддержку" />
              )}
            </>
          ) : (
            <>
              {data.logs.filter((l) =>
                match(
                  (adminLogLabels[l.action] || l.action) +
                    " " +
                    l.reason +
                    " " +
                    l.target,
                ),
              ).length ? (
                <div className="admin-log-list">
                  {data.logs
                    .filter((l) =>
                      match(
                        (adminLogLabels[l.action] || l.action) +
                          " " +
                          l.reason +
                          " " +
                          l.target,
                      ),
                    )
                    .map((l) => (
                      <div key={l.id}>
                        <Shield size={16} />
                        <div>
                          <strong>
                            {adminLogLabels[l.action] || l.action}
                          </strong>
                          <span>{l.reason || "Без комментария"}</span>
                          <code>{l.target}</code>
                        </div>
                        <small>
                          {data.users.find((u) => u.id === l.actorId)?.name}
                          <br />
                          {date(l.createdAt)}
                        </small>
                      </div>
                    ))}
                </div>
              ) : (
                <Empty
                  title="Журнал пока пуст"
                  description="Решения модераторов и администраторов сохраняются здесь."
                />
              )}
            </>
          )}
        </div>
      )}
      {action && (
        <Modal
          title={action.label}
          onClose={() => {
            if (!busy) setAction(undefined);
          }}
        >
          <form className="form-stack" onSubmit={submit}>
            {action.type === "user" && (
              <>
                <p>
                  Пользователь: <strong>{action.userName}</strong>.{" "}
                  {action.userBlocked
                    ? "Решение сохранится в журнале."
                    : "Причина будет видна пользователю после входа."}
                </p>
                {!action.userBlocked && (
                  <>
                    <label>
                      Срок блокировки
                      <select
                        value={banDuration}
                        disabled={busy}
                        onChange={(e) => setBanDuration(e.target.value)}
                      >
                        <option value="60">1 час</option>
                        <option value="1440">1 день</option>
                        <option value="10080">7 дней</option>
                        <option value="43200">30 дней</option>
                        <option value="custom">Другой срок</option>
                        <option value="permanent">Бессрочно</option>
                      </select>
                    </label>
                    {banDuration === "custom" && (
                      <label>
                        Срок в минутах (от 1 минуты до 365 дней)
                        <input
                          type="number"
                          required
                          min={1}
                          max={525600}
                          step={1}
                          value={customBanMinutes}
                          disabled={busy}
                          onChange={(e) => setCustomBanMinutes(e.target.value)}
                        />
                      </label>
                    )}
                    <p className="muted">
                      {banDuration === "permanent"
                        ? "Блокировка действует до ручного снятия."
                        : "Срок отсчитывается сервером после сохранения. Доступ восстановится автоматически."}
                    </p>
                  </>
                )}
              </>
            )}
            {(action.type === "role" || action.type === "platformRole") && (
              <div className="notice">
                <p>
                  Пользователь: <strong>{action.userName}</strong>. Новая роль:{" "}
                  <strong>{adminRoleLabels[action.action]}</strong>.
                  {action.action === "Moderator" &&
                    " Будет доступна модерация объявлений, жалоб и обращений в поддержку."}{" "}
                  {action.action === "Admin" &&
                    " Будет доступно управление модераторами, блокировками пользователей и удалением объявлений. "}
                  {action.action === "Owner" &&
                    " Владелец получает управление администраторами и другими владельцами платформы. "}
                  Изменение и причина сохранятся в журнале. Пользователю
                  потребуется повторный вход.
                </p>
              </div>
            )}
            {action.type === "platformRole" && (
              <label>
                Новая роль
                <select
                  value={action.action}
                  onChange={(e) =>
                    setAction((current) =>
                      current
                        ? { ...current, action: e.target.value }
                        : current,
                    )
                  }
                  disabled={busy}
                >
                  {Object.entries(adminRoleLabels)
                    .filter(
                      ([role]) =>
                        role !== action.expectedRole &&
                        (!action.userBlocked || role === "User"),
                    )
                    .map(([role, label]) => (
                      <option key={role} value={role}>
                        {label}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {action.action === "delete" && (
              <div className="notice">
                Объявление будет удалено из каталога, исходный ZIP удалится с
                сервера. Диалоги и журнал действий сохранятся.
              </div>
            )}
            <label>
              {action.type === "role" || action.type === "platformRole"
                ? "Причина изменения роли"
                : "Причина или решение"}
              <textarea
                required
                minLength={3}
                maxLength={2000}
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Объясните решение пользователю"
              />
            </label>
            <Button type="submit" disabled={busy}>
              {busy ? "Сохраняем…" : "Сохранить решение"}
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
