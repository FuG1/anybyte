import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../app/AppContext";
import { api, post } from "../../shared/api/client";
import { Button } from "../../shared/ui/Button";
import { Empty, ErrorBox, Loading } from "../../shared/ui/Feedback";
import { Modal } from "../../shared/ui/Modal";
import {
  DealRow,
  WalletPager,
  walletMoney,
} from "./WalletShared";
import type { WalletAdminData, Withdrawal } from "./types";

export function WalletAdminPage() {
  const { session, version, toast } = useApp();
  const [data, setData] = useState<WalletAdminData>(),
    [error, setError] = useState("");
  const [page, setPage] = useState(1),
    [revision, setRevision] = useState(0),
    [busy, setBusy] = useState(false),
    [note, setNote] = useState("");
  const [action, setAction] = useState<{
    withdrawal: Withdrawal;
    kind: "complete" | "reject";
  }>();
  const allowed =
    session.walletEnabled &&
    ["Owner", "Admin"].includes(session.user?.role || "");
  useEffect(() => {
    if (!allowed) return;
    const controller = new AbortController();
    api<WalletAdminData>("/wallet/admin?page=" + page, {
      signal: controller.signal,
    })
      .then((value) => {
        setData(value);
        setError("");
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [allowed, version, page, revision]);
  if (!allowed)
    return (
      <div className="container">
        <Empty title="Раздел доступен администратору при включённом тестовом кошельке" />
      </div>
    );
  return (
    <div className="container wallet-page">
      <Link className="text-link" to="/wallet">
        ← В кошелёк
      </Link>
      <h1>Заявки и тестовые сделки</h1>
      {error && <ErrorBox>{error}</ErrorBox>}
      {!data ? (
        !error && <Loading />
      ) : (
        <>
          <section className="wallet-section">
            <h2>Ожидают тестового вывода</h2>
            {data.withdrawals.length ? (
              data.withdrawals.map((w) => (
                <div className="wallet-row" key={w.id}>
                  <div>
                    <strong>{walletMoney(w.amount)}</strong>
                    <small>
                      {new Date(w.createdAt).toLocaleString("ru-RU")}
                    </small>
                    <Link className="text-link" to={"/users/" + w.userId}>
                      Профиль заявителя
                    </Link>
                    <small>Заявка {w.id}</small>
                  </div>
                  <div className="wallet-actions">
                    <Button
                      onClick={() => {
                        setAction({ withdrawal: w, kind: "complete" });
                        setNote("");
                      }}
                    >
                      Выполнить тестовый вывод
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setAction({ withdrawal: w, kind: "reject" });
                        setNote("");
                      }}
                    >
                      Отклонить
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <p className="muted">На этой странице нет ожидающих заявок.</p>
            )}
          </section>
          <section className="wallet-section">
            <h2>Сделки с деньгами в резерве</h2>
            <p className="muted">
              При необходимости откройте сделку и оформите возврат с указанием
              причины.
            </p>
            {data.deals.length ? (
              data.deals.map((d) => <DealRow key={d.id} deal={d} />)
            ) : (
              <p className="muted">На этой странице нет активных сделок.</p>
            )}
          </section>
          <WalletPager page={page} more={data.hasMore} onChange={setPage} />
        </>
      )}
      {action && (
        <Modal
          title={
            action.kind === "complete"
              ? "Выполнить тестовый вывод?"
              : "Отклонить заявку?"
          }
          onClose={() => {
            if (!busy) setAction(undefined);
          }}
        >
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              setBusy(true);
              setError("");
              try {
                await post("/wallet/withdrawals/" + action.withdrawal.id, {
                  action: action.kind,
                  note,
                });
                setAction(undefined);
                setRevision((v) => v + 1);
                toast("Заявка обработана");
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              {walletMoney(action.withdrawal.amount)}{" "}
              {action.kind === "complete"
                ? "будет списано из резерва. Перевода в банк не будет."
                : "вернётся на доступный баланс заявителя."}
            </p>
            <label>
              Комментарий администратора
              <textarea
                required
                minLength={3}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            {error && <ErrorBox>{error}</ErrorBox>}
            <Button type="submit" disabled={busy}>
              {busy ? "Обрабатываем…" : "Подтвердить"}
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
