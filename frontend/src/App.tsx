import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  HubConnectionBuilder,
  HttpTransportType,
  LogLevel,
} from "@microsoft/signalr";
import {
  ArrowUpRight,
  Plus,
  Heart,
  MessageSquare,
  Bell,
  ChevronDown,
  Menu,
  X,
  LogOut,
  UserRound,
  LayoutDashboard,
  Shield,
  ArrowRight,
  Github,
  CheckCircle2,
  HelpCircle,
} from "lucide-react";
import { api, post, setCsrf } from "./api";
import type { Session, Project, Notification } from "./types";
import { Avatar, Brand, Button, Modal, ErrorBox, Empty } from "./components";
import { Home, Catalog, HowItWorks } from "./Catalog";
import { ProjectPage } from "./pages/projects/ProjectPage";
import { Editor } from "./pages/projects/Editor";
import { GitHubResultPage } from "./GitHubConnection";
import { BanScreen } from "./BanScreen";
import { Dashboard } from "./pages/workspace/Dashboard";
import {
  ProfilePage,
  PublicProfile,
} from "./pages/workspace/Profiles";
import { Messages } from "./pages/workspace/Messages";
import { AdminPage } from "./pages/workspace/Admin";

type Context = {
  session: Session;
  refresh: () => Promise<Session | undefined>;
  version: number;
  favorites: string[];
  toggleFavorite: (p: Project) => void;
  toast: (message: string) => void;
  auth: (action?: () => void) => void;
  run: (action: () => void) => void;
};
const AppContext = createContext<Context>(null!);
export const useApp = () => useContext(AppContext);
const initial: Session = {
  user: null,
  csrf: "",
  demo: false,
  githubConfigured: false,
  aiConfigured: false,
};
export default function App() {
  const [session, setSession] = useState<Session>(initial),
    [favorites, setFavorites] = useState<string[]>([]),
    [version, setVersion] = useState(0),
    [authOpen, setAuthOpen] = useState(false),
    [toastText, setToastText] = useState(""),
    [sessionError, setSessionError] = useState(""),
    [cookiesVisible, setCookiesVisible] = useState(
      () => localStorage.getItem("anybyte-cookie-consent") !== "accepted",
    );
  const pending = useRef<(() => void) | undefined>(undefined);
  const location = useLocation();
  const refresh = useCallback(async () => {
    try {
      const s = await api<Session>("/session");
      setCsrf(s.csrf);
      setSession(s);
      setSessionError("");
      setVersion((v) => v + 1);
      setFavorites(
        s.user && !s.user.blocked ? await api<string[]>("/favorites") : [],
      );
      return s;
    } catch (e) {
      setSessionError((e as Error).message);
    }
  }, []);
  const syncSession = useCallback(async () => {
    try {
      const s = await api<Session>("/session");
      setCsrf(s.csrf);
      setSession(s);
      setSessionError("");
    } catch {
      /* Keep the current session during a temporary network failure. */
    }
  }, []);
  useEffect(() => {
    const visible = () => {
      if (document.visibilityState === "visible") void syncSession();
    };
    window.addEventListener("anybyte:account-banned", syncSession);
    window.addEventListener("focus", visible);
    document.addEventListener("visibilitychange", visible);
    const timer = session.user ? setInterval(visible, 15000) : undefined;
    return () => {
      window.removeEventListener("anybyte:account-banned", syncSession);
      window.removeEventListener("focus", visible);
      document.removeEventListener("visibilitychange", visible);
      clearInterval(timer);
    };
  }, [session.user?.id, syncSession]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);
  useEffect(() => {
    if (!toastText) return;
    const timer = setTimeout(() => setToastText(""), 4500);
    return () => clearTimeout(timer);
  }, [toastText]);
  useEffect(() => {
    if (!session.user || session.user.blocked) return;
    const conn = new HubConnectionBuilder()
      .withUrl("/hubs/chat", {
        transport: HttpTransportType.WebSockets,
        skipNegotiation: true,
      })
      .withAutomaticReconnect([0, 1500, 4000, 10000, 30000])
      .configureLogging(LogLevel.Error)
      .build();
    conn.on("refresh", () => {
      setVersion((v) => v + 1);
      void syncSession();
    });
    conn.onreconnected(() => setVersion((v) => v + 1));
    let stopped = false;
    const start = async () => {
      try {
        await conn.start();
      } catch {
        if (!stopped)
          setTimeout(() => {
            if (!stopped) void start();
          }, 5000);
      }
    };
    void start();
    return () => {
      stopped = true;
      void conn.stop();
    };
  }, [session.user?.id, session.user?.blocked, syncSession]);
  const toast = useCallback((text: string) => setToastText(text), []);
  const auth = useCallback((action?: () => void) => {
    pending.current = action;
    setAuthOpen(true);
  }, []);
  const run = (action: () => void) => {
    if (session.user) action();
    else auth(action);
  };
  const toggleFavorite = (p: Project) =>
    run(async () => {
      try {
        const result = await post("/projects/" + p.id + "/favorite");
        setFavorites((f) =>
          result.favorite ? [...f, p.id] : f.filter((id) => id !== p.id),
        );
        toast(
          result.favorite
            ? "Проект добавлен в избранное"
            : "Проект убран из избранного",
        );
      } catch (e) {
        toast((e as Error).message);
      }
    });
  return (
    <AppContext.Provider
      value={{
        session,
        refresh,
        version,
        favorites,
        toggleFavorite,
        toast,
        auth,
        run,
      }}
    >
      <a className="skip-link" href="#main">
        К содержимому
      </a>
      {session.user?.blocked ? (
        <header className="ban-header container">
          <Brand />
        </header>
      ) : (
        <Header />
      )}
      {sessionError && (
        <div className="connection-error">
          Сервер недоступен: {sessionError}. Проверьте запуск API и{" "}
          <button onClick={() => void refresh()}>повторите подключение</button>.
        </div>
      )}
      <main id="main">
        {session.user?.blocked ? (
          <BanScreen
            user={session.user}
            refresh={refresh}
            logout={async () => {
              await post("/auth/logout");
              await refresh();
            }}
          />
        ) : (
          <Routes key={session.user?.id || "guest"}>
            <Route path="/" element={<Home />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/favorites" element={<Catalog favoritesOnly />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/github/result" element={<GitHubResultPage />} />
            <Route
              path="/projects/new"
              element={
                <Protected>
                  <Editor />
                </Protected>
              }
            />
            <Route
              path="/projects/:id/edit"
              element={
                <Protected>
                  <Editor />
                </Protected>
              }
            />
            <Route path="/projects/:id" element={<ProjectPage />} />
            <Route
              path="/dashboard"
              element={
                <Protected>
                  <Dashboard />
                </Protected>
              }
            />
            <Route
              path="/profile"
              element={
                <Protected>
                  <ProfilePage />
                </Protected>
              }
            />
            <Route path="/users/:id" element={<PublicProfile />} />
            <Route
              path="/messages/:id?"
              element={
                <Protected>
                  <Messages />
                </Protected>
              }
            />
            <Route
              path="/admin"
              element={
                <Protected>
                  <AdminPage />
                </Protected>
              }
            />
            <Route
              path="*"
              element={
                <div className="container">
                  <Empty
                    title="Эта страница потерялась"
                    description="А следующий хороший проект — ещё нет."
                  >
                    <Link className="button" to="/catalog">
                      В каталог <ArrowRight size={16} />
                    </Link>
                  </Empty>
                </div>
              }
            />
          </Routes>
        )}
      </main>
      {!session.user?.blocked && <Footer />}
      {cookiesVisible && (
        <CookieNotice
          onAccept={() => {
            localStorage.setItem("anybyte-cookie-consent", "accepted");
            setCookiesVisible(false);
          }}
        />
      )}
      {authOpen && (
        <AuthModal
          onClose={() => {
            setAuthOpen(false);
            pending.current = undefined;
          }}
          onSuccess={async () => {
            const updated = await refresh();
            setAuthOpen(false);
            if (updated?.user && !updated.user.blocked) pending.current?.();
            pending.current = undefined;
          }}
        />
      )}
      {toastText && (
        <div className="toast" role="status">
          <CheckCircle2 size={18} />
          {toastText}
          <button onClick={() => setToastText("")} aria-label="Закрыть">
            <X size={15} />
          </button>
        </div>
      )}
    </AppContext.Provider>
  );
}
function CookieNotice({ onAccept }: { onAccept: () => void }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  return (
    <aside
      className={"cookie-notice " + (detailsOpen ? "details-open" : "")}
      role="dialog"
      aria-label="Настройки файлов cookie"
      aria-describedby="cookie-notice-description"
    >
      <div className="cookie-notice-copy">
        <strong>
          <CookieAnimatedText text="Ваши настройки — под вашим контролем." />
        </strong>
        <p id="cookie-notice-description">
          <CookieAnimatedText text="Мы используем обязательные cookie, чтобы работали вход, сессия и ваши настройки. Необязательные cookie сейчас не включены." />
        </p>
        <button
          className="cookie-details-toggle"
          type="button"
          aria-expanded={detailsOpen}
          onClick={() => setDetailsOpen((open) => !open)}
        >
          <CookieAnimatedText
            text={detailsOpen ? "Скрыть детали" : "Подробнее о cookie"}
          />
        </button>
        {detailsOpen && (
          <div className="cookie-details">
            <div>
              <b><CookieAnimatedText text="Обязательные" /></b>
              <span><CookieAnimatedText text="Всегда включены: вход, безопасность и сохранение настроек." /></span>
            </div>
            <div>
              <b><CookieAnimatedText text="Аналитические и рекламные" /></b>
              <span><CookieAnimatedText text="Не используются, поэтому отдельно разрешать их не нужно." /></span>
            </div>
          </div>
        )}
      </div>
      <div className="cookie-notice-actions">
        <button className="cookie-secondary-button" onClick={onAccept}>
          <CookieAnimatedText text="Только необходимые" />
        </button>
        <button className="button small" onClick={onAccept}>
          <CookieAnimatedText text="Принять все" />
        </button>
      </div>
    </aside>
  );
}
function CookieAnimatedText({ text }: { text: string }) {
  return (
    <span className="cookie-animated-text" aria-label={text}>
      {Array.from(text).map((character, index) => (
        <span
          className="cookie-animated-character"
          key={`${character}-${index}`}
          aria-hidden="true"
          style={{ animationDelay: `${index * 12}ms` }}
        >
          {character === " " ? "\u00a0" : character}
        </span>
      ))}
    </span>
  );
}
function Header() {
  const { session, refresh, version, favorites, auth, toast } = useApp();
  const [menu, setMenu] = useState(false),
    [dropdown, setDropdown] = useState(false),
    [notifications, setNotifications] = useState(false),
    [activity, setActivity] = useState<{
      unread: number;
      notifications: Notification[];
    }>({ unread: 0, notifications: []     });
  const notificationsRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const loc = useLocation();
  const nav = useNavigate();
  useEffect(() => {
    setMenu(false);
    setDropdown(false);
    setNotifications(false);
  }, [loc.pathname]);
  useEffect(() => {
    if (!notifications) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node)
      ) {
        setNotifications(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [notifications]);
  useEffect(() => {
    if (!dropdown) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target as Node)
      ) {
        setDropdown(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [dropdown]);
  useEffect(() => {
    if (!session.user) {
      setActivity({ unread: 0, notifications: [] });
      return;
    }
    api("/activity")
      .then(setActivity)
      .catch(() => {});
  }, [session.user?.id, version]);
  const logout = async () => {
    try {
      await post("/auth/logout");
      await refresh();
      setDropdown(false);
      nav("/");
    } catch (e) {
      toast((e as Error).message);
    }
  };
  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <Link to="/" className="logo-link" aria-label="Anybyte — на главную">
            <Brand />
          </Link>
          <nav className="desktop-nav" aria-label="Основная навигация">
            <NavLink to="/catalog">Каталог проектов</NavLink>
            <NavLink to="/how-it-works">Как это работает</NavLink>
          </nav>
          <div className="header-actions">
            <Link
              to="/favorites"
              className="icon-button desktop-action"
              aria-label={`Избранное: ${favorites.length}`}
            >
              <Heart size={20} />
              {favorites.length > 0 && <span className="dot" />}
            </Link>
            {session.user ? (
              <>
                <Link
                  to="/messages"
                  className="icon-button desktop-action"
                  aria-label="Сообщения"
                >
                  <MessageSquare size={20} />
                  {activity.unread > 0 && (
                    <span className="notification-count">
                      {activity.unread}
                    </span>
                  )}
                </Link>
                <div className="dropdown-wrap" ref={notificationsRef}>
                  <button
                    className="icon-button desktop-action"
                    onClick={() => {
                      setNotifications(!notifications);
                      if (!notifications)
                        void post("/notifications/read").then(() =>
                          setActivity((a) => ({
                            ...a,
                            notifications: a.notifications.map((n) => ({
                              ...n,
                              read: true,
                            })),
                          })),
                        );
                    }}
                    aria-label="Уведомления"
                  >
                    <Bell size={20} />
                    {activity.notifications.some((n) => !n.read) && (
                      <span className="dot" />
                    )}
                  </button>
                  {notifications && (
                    <div className="dropdown notifications">
                      <strong>Уведомления</strong>
                      {activity.notifications.length ? (
                        activity.notifications.slice(0, 8).map((n) => (
                          <Link key={n.id} to={n.link}>
                            {n.text}
                          </Link>
                        ))
                      ) : (
                        <p>Пока всё спокойно</p>
                      )}
                    </div>
                  )}
                </div>
                <div className="dropdown-wrap" ref={accountRef}>
                  <button
                    className="account-button"
                    onClick={() => setDropdown(!dropdown)}
                    aria-label="Меню аккаунта"
                    aria-expanded={dropdown}
                  >
                    <Avatar name={session.user.name} />
                    <ChevronDown size={13} />
                  </button>
                  {dropdown && (
                    <div className="dropdown account-menu">
                      <strong>{session.user.name}</strong>
                      <Link to="/dashboard">
                        <LayoutDashboard size={16} />
                        Мои проекты
                      </Link>
                      <Link to="/profile">
                        <UserRound size={16} />
                        Профиль
                      </Link>
                      <Link to="/messages">
                        <MessageSquare size={16} />
                        Сообщения
                      </Link>
                      {["Owner", "Admin", "Moderator"].includes(
                        session.user.role || "",
                      ) && (
                        <Link to="/admin">
                          <Shield size={16} />
                          Модерация
                        </Link>
                      )}
                      <button onClick={() => void logout()}>
                        <LogOut size={16} />
                        Выйти
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <button
                className="login-button desktop-action"
                onClick={() => auth()}
              >
                Войти
              </button>
            )}
            <Link to="/projects/new" className="button header-publish">
              <Plus size={17} />
              <span>Продать проект</span>
            </Link>
            <button
              className="icon-button mobile-menu-toggle"
              onClick={() => setMenu(!menu)}
              aria-label="Открыть меню"
              aria-expanded={menu}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {menu && (
          <nav className="mobile-nav">
            <NavLink to="/catalog">Каталог проектов</NavLink>
            <NavLink to="/how-it-works">Как это работает</NavLink>
            <NavLink to="/favorites">Избранное</NavLink>
            <NavLink to="/messages">Сообщения</NavLink>
            {session.user ? (
              <>
                <NavLink to="/dashboard">Мои проекты</NavLink>
                <NavLink to="/profile">Профиль</NavLink>
                {["Owner", "Admin", "Moderator"].includes(
                  session.user.role || "",
                ) && <NavLink to="/admin">Модерация</NavLink>}
                <button onClick={() => void logout()}>Выйти</button>
              </>
            ) : (
              <button onClick={() => auth()}>Войти</button>
            )}
          </nav>
        )}
      </header>
    </>
  );
}
export function Protected({ children }: { children: ReactNode }) {
  const { session, auth } = useApp();
  return session.user ? (
    <>{children}</>
  ) : (
    <div className="container auth-required">
      <Empty
        title="Здесь начинается ваша история"
        description="Войдите, чтобы публиковать проекты, общаться с продавцами и сохранять интересное."
      >
        <Button onClick={() => auth()}>
          Войти в аккаунт <ArrowRight size={16} />
        </Button>
      </Empty>
    </div>
  );
}
function AuthModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => Promise<void>;
}) {
  const { session } = useApp();
  const [tab, setTab] = useState("login"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await post("/auth/" + (tab === "login" ? "login" : "register"), {
        email,
        password,
        name,
      });
      await onSuccess();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const demo = async (persona: string) => {
    setBusy(true);
    setError("");
    try {
      await post("/auth/demo/" + persona);
      await onSuccess();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title={tab === "login" ? "Рады видеть вас снова" : "Начните новую главу"}
      onClose={onClose}
    >
      <p className="muted">Хорошие проекты находят своих людей.</p>
      <div className="segmented">
        <button
          className={tab === "login" ? "active" : ""}
          onClick={() => setTab("login")}
        >
          Вход
        </button>
        <button
          className={tab === "register" ? "active" : ""}
          onClick={() => setTab("register")}
        >
          Регистрация
        </button>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      <form className="form-stack" onSubmit={submit}>
        {tab === "register" && (
          <label>
            Ваше имя
            <input
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              placeholder="Александр Морозов"
            />
          </label>
        )}
        <label>
          Email
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </label>
        <label>
          Пароль
          <input
            required
            type="password"
            minLength={tab === "register" ? 10 : 1}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={tab === "login" ? "current-password" : "new-password"}
            placeholder={
              tab === "register" ? "Не менее 10 символов" : "Ваш пароль"
            }
          />
        </label>
        <Button type="submit" disabled={busy}>
          {busy ? "Подождите…" : tab === "login" ? "Войти" : "Создать аккаунт"}
          <ArrowRight size={16} />
        </Button>
      </form>
      <div className="auth-divider">для продавцов</div>
      {session.githubConfigured ? (
        <a className="button secondary full-width" href="/api/github/start">
          <Github size={18} />
          Войти через GitHub
        </a>
      ) : (
        <p className="hint">
          <Github size={16} />
          GitHub подключается ключами приложения на сервере. Для покупки он не
          требуется.
        </p>
      )}
      {session.demo && (
        <div className="demo-auth">
          <strong>Попробовать без регистрации</strong>
          <p>Демонстрационные аккаунты</p>
          <div>
            {[
              ["buyer", "Покупатель"],
              ["seller", "Продавец"],
              ["moderator", "Модератор"],
              ["admin", "Администратор"],
            ].map(([role, label]) => (
              <button
                disabled={busy}
                key={role}
                onClick={() => void demo(role)}
              >
                {label}
                <ArrowUpRight size={14} />
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
function Footer() {
  const { session, run, toast } = useApp();
  const nav = useNavigate();
  const support = () =>
    run(async () => {
      try {
        const c = await post("/conversations", {
          subject: "Вопрос по платформе",
        });
        nav("/messages/" + c.id);
      } catch (e) {
        toast((e as Error).message);
      }
    });
  return (
    <footer className="footer">
      <div className="container footer-top">
        <div>
          <Link to="/">
            <Brand />
          </Link>
          <p>
            У каждой идеи есть будущее.
            <br />У каждого байта — значение.
          </p>
        </div>
        <div className="footer-links">
          <Link to="/catalog">Каталог</Link>
          <Link to="/projects/new">Продать проект</Link>
          <Link to="/how-it-works">Как это работает</Link>
          <button onClick={support}>
            <HelpCircle size={15} />
            Поддержка
          </button>
        </div>
        <div className="footer-note">
          <span>Сделано для тех, кто создаёт.</span>
          <p>
            MVP: обсуждение и согласование цены.
            <br />
            Оплата и передача прав — вне платформы.
          </p>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} anybyte</span>
        <span>
          Код с продолжением{" "}
          <span className="footer-asterisk">✳</span>
        </span>
      </div>
    </footer>
  );
}
