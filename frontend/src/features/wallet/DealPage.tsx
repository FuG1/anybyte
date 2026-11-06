import { RepositoryTransferButton } from "./RepositoryTransferButton";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useApp } from "../../app/AppContext";
import { api, post } from "../../shared/api/client";
import { Button } from "../../shared/ui/Button";
import { Empty, ErrorBox, Loading } from "../../shared/ui/Feedback";
import { Modal } from "../../shared/ui/Modal";
import { transferLabels, dealLabels, walletMoney } from "./WalletShared";
import type { WalletDeal } from "./types";

export function DealPage() {
  const { id } = useParams();
  const { session, version, toast } = useApp();
  const [deal, setDeal] = useState<WalletDeal>(),
    [error, setError] = useState("");
  const [busy, setBusy] = useState(false),
    [note, setNote] = useState(""),
    [action, setAction] = useState<"deliver" | "confirm" | "cancel">();
  useEffect(() => {
    if (!session.walletEnabled) return;
    const controller = new AbortController();
    api<WalletDeal>("/wallet/deals/" + id, { signal: controller.signal })
      .then((value) => {
        setDeal(value);
        setError("");
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [id, version, session.walletEnabled]);
  if (!session.walletEnabled)
    return (
      <div className="container">
        <Empty title="Тестовый кошелёк пока не включён" />
      </div>
    );
  const buyer = deal?.buyerId === session.user?.id;
  const seller = deal?.sellerId === session.user?.id;
  const admin = ["Owner", "Admin"].includes(session.user?.role || "");
  const open = (value: "deliver" | "confirm" | "cancel") => {
    setAction(value);
    setNote("");
    setError("");
  };
  if (deal && deal.id !== id) return <Loading />;
  return (
    <div className="container wallet-page wallet-narrow">
      <Link className="text-link" to="/wallet">
        ← В кошелёк
      </Link>
      <h1>Тестовая сделка</h1>
      {error && <ErrorBox>{error}</ErrorBox>}
      {!deal ? (
        !error && <Loading />
      ) : (
        <section className="wallet-section">
          <span className="tag">{dealLabels[deal.status]}</span>
          <h2>{deal.projectTitle}</h2>
          <div className="wallet-deal-amount">{walletMoney(deal.amount)}</div>
          <p className="muted">
            {buyer
              ? "Вы покупатель"
              : seller
                ? "Вы продавец"
                : "Просмотр администратора"}{" "}
            · {new Date(deal.createdAt).toLocaleString("ru-RU")}
          </p>
          <div className="wallet-actions">
            <Link className="text-link" to={"/projects/" + deal.projectId}>
              Открыть проект
            </Link>
            <Link
              className="text-link"
              to={"/users/" + (buyer ? deal.sellerId : deal.buyerId)}
            >
              Профиль {buyer ? "продавца" : "покупателя"}
            </Link>
            <Link className="text-link" to="/messages">
              Перейти в сообщения
            </Link>
          </div>
          {deal.status === "reserved" && (
            <p>
              {seller
                ? "Средства покупателя в резерве. Согласуйте передачу в чате и отметьте её выполнение."
                : "Средства в резерве. Дождитесь, пока продавец отметит передачу проекта. До этого вы можете отменить сделку."}
            </p>
          )}
          {deal.deliveryNote && (
            <div className="wallet-delivery">
              <h3>Передача проекта</h3>
              <p>{deal.deliveryNote}</p>
            </div>
          )}
          {deal.status === "delivered" && (
            <p>
              {buyer
                ? "Проверьте получение проекта. Подтверждение перечислит тестовые средства продавцу. Если есть проблема, обратитесь к продавцу или в поддержку: возврат может оформить продавец или администратор."
                : "Деньги остаются в резерве до подтверждения покупателем."}
            </p>
          )}
          {deal.status === "completed" && (
            <p>
              Покупатель подтвердил получение. Тестовые деньги зачислены
              продавцу, проект отмечен проданным.
            </p>
          )}
          {deal.resolution && <p>Причина возврата: {deal.resolution}</p>}
          <div className="wallet-actions">
            {seller && deal.status === "reserved" && ["github-request", "github-manual"].includes(deal.transferMode) && (
              <RepositoryTransferButton dealId={deal.id} onUpdate={setDeal} />
            )}
            {seller && deal.status === "reserved" && deal.transferMode !== "github-request" && (
              <Button onClick={() => open("deliver")}>
                Отметить передачу проекта
              </Button>
            )}
            {buyer && deal.status === "delivered" && (
              <Button onClick={() => open("confirm")}>
                Подтвердить получение
              </Button>
            )}
            {(deal.status === "reserved" ||
              (deal.status === "delivered" && (seller || admin))) && (
              <Button variant="secondary" onClick={() => open("cancel")}>
                Отменить и вернуть деньги
              </Button>
            )}
          </div>
          <p className="muted">
            {transferLabels[deal.transferMode]}
          </p>
          {buyer && ["archive", "archive-instant"].includes(deal.transferMode) && ["delivered", "completed"].includes(deal.status) && (
            <a className="button" href={"/api/projects/" + deal.projectId + "/archive"}>Скачать исходники (ZIP)</a>
          )}
          <p className="muted">Покупку можно открыть в разделе <Link to="/dashboard?tab=purchases">«Приобретённые проекты»</Link>.
          </p>
        </section>
      )}
      {action && deal && (
        <Modal
          title={
            action === "confirm"
              ? "Подтвердить получение проекта?"
              : action === "deliver"
                ? "Передача проекта"
                : "Возврат тестовых средств"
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
                const updated = await post<WalletDeal>("/wallet/deals/" + id, {
                  action,
                  note,
                });
                setDeal(updated);
                setAction(undefined);
                toast("Сделка обновлена");
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {action === "cancel" && deal.transferMode.startsWith("github") && deal.status === "delivered" && <p>Возврат касается тестовых средств. Проверьте получателя и отмените ожидающее приглашение в GitHub перед возвратом.</p>}
            {action === "confirm" ? (
              <p>
                Продавцу будет зачислено {walletMoney(deal.amount)} тестовых
                средств. Подтверждайте только после проверки получения проекта.
                Отменить завершённую сделку через этот интерфейс нельзя.
              </p>
            ) : (
              <label>
                {action === "deliver"
                  ? "Что передано и как это проверить"
                  : "Причина возврата"}
                <textarea
                  required
                  minLength={action === "deliver" ? 5 : 3}
                  maxLength={action === "deliver" ? 2000 : 500}
                  rows={4}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  disabled={busy}
                />
              </label>
            )}
            {error && <ErrorBox>{error}</ErrorBox>}
            <Button type="submit" disabled={busy}>
              {busy
                ? "Сохраняем…"
                : action === "confirm"
                  ? "Получено, перечислить тестовые средства"
                  : action === "deliver"
                    ? "Проект передан"
                    : "Оформить возврат"}
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
