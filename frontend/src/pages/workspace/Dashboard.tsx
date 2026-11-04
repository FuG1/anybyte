import { useEffect, useState, useRef } from "react";
import { CodeAuditDetails } from "../../CodeAuditDetails";
import { banDate } from "../../BanScreen";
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
import { api, post, put } from "../../api";
import { GitHubConnection } from "../../GitHubConnection";
import { useApp } from "../../App";
import type {
  Project,
  Audit,
  Report,
  Notification,
  User,
  Chat,
  Message,
} from "../../types";
import { money, date, statusLabels } from "../../types";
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
} from "../../components";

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

