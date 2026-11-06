import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Wallet } from "lucide-react";
import { useApp } from "../../app/AppContext";
import { api, post } from "../../shared/api/client";
import { Button } from "../../shared/ui/Button";
import { Empty, ErrorBox, Loading } from "../../shared/ui/Feedback";
import {
  walletMoney,
  withdrawalLabels,
  DealRow,
  WalletPager,
  useOperationKey,
} from "./WalletShared";
import type { WalletData } from "./types";

const entryLabels: Record<string, string> = {
  "top-up": "Тестовое пополнение",
  "purchase-reserve": "Оплата: деньги в резерве",
  "purchase-completed": "Получение проекта подтверждено",
  sale: "Выручка от продажи",
  "purchase-refund": "Возврат по сделке",
  "withdrawal-reserve": "Заявка на вывод: деньги в резерве",
  "withdrawal-completed": "Тестовый вывод выполнен",
  "withdrawal-refund": "Возврат по заявке на вывод",
};

function MoneyForm({
  kind,
  available,
  onSuccess,
}: {
  kind: "top-up" | "withdrawals";
  available: number;
  onSuccess: () => void;
}) {
  const { toast } = useApp();
  const [amount, setAmount] = useState(kind === "top-up" ? "100000" : "");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const operation = useOperationKey();
  const topUp = kind === "top-up";
  return (
    <form
      className="wallet-money-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const value = Number(amount);
        setBusy(true);
        setError("");
        try {
          await post("/wallet/" + kind, {
            amount: value,
            requestId: operation.key(String(value)),
          });
          operation.clear();
          if (!topUp) setAmount("");
          toast(
            topUp
              ? "Тестовый баланс пополнен"
              : "Заявка создана. Сумма зарезервирована до решения администратора.",
          );
          onSuccess();
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>{topUp ? "Пополнить баланс" : "Вывести тестовые средства"}</h2>
      <p className="muted">
        {topUp
          ? "До 1 000 000 ₽ за раз. Без карты и списаний."
          : "Заявку обработает администратор. Реального перевода не будет."}
      </p>
      <label>
        {topUp ? "Сумма пополнения, ₽" : "Сумма вывода, ₽"}
        <input
          type="number"
          inputMode="decimal"
          min="0.01"
          max={topUp ? 1000000 : available}
          step="0.01"
          required
          value={amount}
          disabled={busy}
          onChange={(e) => setAmount(e.target.value)}
        />
      </label>
      {error && <ErrorBox>{error}</ErrorBox>}
      <Button
        disabled={busy || (!topUp && available <= 0)}
        type="submit"
        variant={topUp ? "" : "secondary"}
      >
        {busy
          ? "Обрабатываем…"
          : topUp
            ? "Добавить тестовые деньги"
            : "Создать заявку на вывод"}
      </Button>
    </form>
  );
}

export function WalletPage() {
  const { session, version, toast } = useApp();
  const [data, setData] = useState<WalletData>(),
    [error, setError] = useState("");
  const [page, setPage] = useState(1),
    [revision, setRevision] = useState(0),
    [busy, setBusy] = useState("");
  const location = useLocation();
  const returnTo =
    typeof location.state?.returnTo === "string" &&
    /^\/wallet\/checkout\/[a-f0-9-]+$/.test(location.state.returnTo)
      ? (location.state.returnTo as string)
      : null;
  useEffect(() => {
    if (!session.walletEnabled) return;
    const controller = new AbortController();
    api<WalletData>("/wallet?page=" + page, { signal: controller.signal })
      .then((value) => {
        setData(value);
        setError("");
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [session.walletEnabled, session.user?.id, version, revision, page]);
  if (!session.walletEnabled)
    return (
      <div className="container">
        <Empty title="Тестовый кошелёк пока не включён" />
      </div>
    );
  return (
    <div className="container wallet-page">
      <div className="page-heading">
        <div>
          <span className="section-kicker">БАЛАНС И СДЕЛКИ</span>
          <h1>
            <Wallet size={30} /> Кошелёк<span className="blue-dot">.</span>
          </h1>
        </div>
        {["Owner", "Admin"].includes(session.user?.role || "") && (
          <Link className="button secondary" to="/wallet/admin">
            Заявки и сделки
          </Link>
        )}
      </div>
      {returnTo && (
        <Link className="button secondary" to={returnTo}>
          Вернуться к оплате проекта →
        </Link>
      )}
      {error && <ErrorBox>{error}</ErrorBox>}
      {!data ? (
        !error && <Loading />
      ) : (
        <>
          <div className="wallet-balances">
            <section>
              <span>Доступно</span>
              <strong>{walletMoney(data.balance.available)}</strong>
              <small>Можно оплатить проект или запросить вывод</small>
            </section>
            <section>
              <span>В резерве</span>
              <strong>{walletMoney(data.balance.reserved)}</strong>
              <small>Оплаты до подтверждения и заявки на вывод</small>
            </section>
          </div>
          <div className="wallet-grid">
            <MoneyForm
              kind="top-up"
              available={data.balance.available}
              onSuccess={() => {
                setPage(1);
                setRevision((v) => v + 1);
              }}
            />
            <MoneyForm
              kind="withdrawals"
              available={data.balance.available}
              onSuccess={() => {
                setPage(1);
                setRevision((v) => v + 1);
              }}
            />
          </div>
          <section className="wallet-section">
            <h2>Мои покупки и продажи</h2>
            {data.deals.length ? (
              data.deals.map((d) => (
                <DealRow key={d.id} deal={d} userId={session.user?.id} />
              ))
            ) : (
              <p className="muted">
                На этой странице пока нет сделок. Начните с{" "}
                <Link to="/catalog">каталога проектов</Link>.
              </p>
            )}
          </section>
          <section className="wallet-section">
            <h2>Заявки на вывод</h2>
            {data.withdrawals.length ? (
              data.withdrawals.map((w) => (
                <div className="wallet-row" key={w.id}>
                  <div>
                    <strong>{walletMoney(w.amount)}</strong>
                    <small>
                      {withdrawalLabels[w.status]} ·{" "}
                      {new Date(w.createdAt).toLocaleDateString("ru-RU")}
                    </small>
                    {w.resolution && <p>{w.resolution}</p>}
                  </div>
                  {w.status === "pending" && (
                    <Button
                      disabled={!!busy}
                      variant="secondary"
                      onClick={async () => {
                        setBusy(w.id);
                        try {
                          await post("/wallet/withdrawals/" + w.id, {
                            action: "cancel",
                          });
                          setRevision((v) => v + 1);
                          toast("Заявка отменена, деньги возвращены");
                        } catch (e) {
                          toast((e as Error).message);
                        } finally {
                          setBusy("");
                        }
                      }}
                    >
                      Отменить заявку
                    </Button>
                  )}
                </div>
              ))
            ) : (
              <p className="muted">Заявок на этой странице нет.</p>
            )}
          </section>
          <section className="wallet-section">
            <h2>История операций</h2>
            {data.entries.length ? (
              data.entries.map((entry) => (
                <div className="wallet-row" key={entry.id}>
                  <div>
                    <strong>{entryLabels[entry.kind] || entry.kind}</strong>
                    <small>
                      {new Date(entry.createdAt).toLocaleString("ru-RU")}
                    </small>
                    <small>
                      После операции: доступно{" "}
                      {walletMoney(entry.availableAfter)}, в резерве{" "}
                      {walletMoney(entry.reservedAfter)}
                    </small>
                  </div>
                  <div className="wallet-entry-amount">
                    <b>
                      {entry.availableChange > 0 ? "+" : ""}
                      {walletMoney(entry.availableChange)}
                    </b>
                    {entry.reservedChange !== 0 && (
                      <small>
                        Резерв: {entry.reservedChange > 0 ? "+" : ""}
                        {walletMoney(entry.reservedChange)}
                      </small>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="muted">Операций на этой странице нет.</p>
            )}
          </section>
          <WalletPager page={page} more={data.hasMore} onChange={setPage} />
        </>
      )}
    </div>
  );
}
