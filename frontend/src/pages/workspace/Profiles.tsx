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

