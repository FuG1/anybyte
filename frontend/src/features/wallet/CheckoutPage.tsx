import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useApp } from "../../app/AppContext";
import { api, post } from "../../shared/api/client";
import { Button } from "../../shared/ui/Button";
import { Empty, ErrorBox, Loading } from "../../shared/ui/Feedback";
import { transferLabels, useOperationKey, walletMoney } from "./WalletShared";
import type { WalletDeal, WalletQuote } from "./types";

export function CheckoutPage() {
  const { projectId } = useParams();
  const { session } = useApp();
  const nav = useNavigate();
  const [quote, setQuote] = useState<WalletQuote>(),
    [error, setError] = useState("");
  const [busy, setBusy] = useState(false),
    [agreed, setAgreed] = useState(false),
    [revision, setRevision] = useState(0);
  const operation = useOperationKey();
  useEffect(() => {
    if (!session.walletEnabled) return;
    const controller = new AbortController();
    setQuote(undefined);
    setAgreed(false);
    api<WalletQuote>("/wallet/quote/" + projectId, {
      signal: controller.signal,
    })
      .then((q) => {
        setQuote(q);
        setError("");
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [projectId, session.walletEnabled, revision]);
  if (!session.walletEnabled)
    return (
      <div className="container">
        <Empty title="Тестовый кошелёк пока не включён" />
      </div>
    );
  return (
    <div className="container wallet-page wallet-narrow">
      <Link className="text-link" to={"/projects/" + projectId}>
        ← К проекту
      </Link>
      <h1>Тестовая оплата</h1>
      {error && <ErrorBox>{error}</ErrorBox>}
      {!quote ? (
        !error && <Loading />
      ) : (
        <section className="wallet-section">
          <h2>{quote.projectTitle}</h2>
          <p>Продавец: {quote.sellerName}</p>
          <div className="wallet-row">
            <span>
              {quote.negotiated ? "Цена согласована в чате" : "Цена объявления"}
            </span>
            <strong>{walletMoney(quote.amount)}</strong>
          </div>
          <div className="wallet-row">
            <span>Доступно в кошельке</span>
            <strong>{walletMoney(quote.available)}</strong>
          </div>
          <p>{transferLabels[quote.transferMode]}</p>
          <ol className="wallet-steps">
            <li>Деньги резервируются, проект снимается с продажи.</li>
            <li>{quote.transferMode === "archive-instant" ? "В кабинете появится кнопка «Скачать ZIP»." : "Продавец передаёт проект и описывает результат в сделке."}</li>
            <li>
              Вы проверяете получение и подтверждаете его. Только после этого
              продавец получает тестовые деньги.
            </li>
          </ol>
          {quote.available < quote.amount ? (
            <div className="notice">
              <p>Не хватает {walletMoney(quote.amount - quote.available)}.</p>
              <Link
                className="button"
                to="/wallet"
                state={{ returnTo: "/wallet/checkout/" + projectId }}
              >
                Пополнить тестовый баланс
              </Link>
            </div>
          ) : (
            <>
              <label className="wallet-check">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  disabled={busy}
                />
                Я понимаю, что это тестовая сделка без реальной оплаты.
              </label>
              <Button
                disabled={busy || !agreed}
                onClick={async () => {
                  if (busy) return;
                  setBusy(true);
                  setError("");
                  try {
                    const deal = await post<WalletDeal>(
                      "/wallet/checkout/" + projectId,
                      {
                        requestId: operation.key(
                          projectId + ":" + quote.amount,
                        ),
                        expectedAmount: quote.amount,
                      },
                    );
                    operation.clear();
                    nav("/wallet/deals/" + deal.id, { replace: true });
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy
                  ? "Резервируем…"
                  : "Зарезервировать " + walletMoney(quote.amount)}
              </Button>
            </>
          )}
        </section>
      )}
      {error && (
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => setRevision((v) => v + 1)}
        >
          Обновить условия оплаты
        </Button>
      )}
    </div>
  );
}
