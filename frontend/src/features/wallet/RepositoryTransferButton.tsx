import { useState } from "react";
import { api, post } from "../../shared/api/client";
import { Button } from "../../shared/ui/Button";
import { ErrorBox } from "../../shared/ui/Feedback";
import { Modal } from "../../shared/ui/Modal";
import type { WalletDeal } from "./types";

type TransferTarget = { repositoryId: number; repository: string; recipientId: string; recipient: string };

export function RepositoryTransferButton({ dealId, onUpdate }: { dealId: string; onUpdate: (deal: WalletDeal) => void }) {
  const [target, setTarget] = useState<TransferTarget>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = "/wallet/deals/" + dealId;
  async function open() {
    setError("");
    setBusy(true);
    try { setTarget(await api<TransferTarget>(path + "/repository-transfer")); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function send() {
    if (!target || busy) return;
    setBusy(true);
    setError("");
    try {
      onUpdate(await post<WalletDeal>(path + "/repository-transfer", target));
      setTarget(undefined);
    } catch (e) {
      setError((e as Error).message);
      setTarget(undefined);
      try { onUpdate(await api<WalletDeal>(path)); } catch { /* Keep the original transfer error. */ }
    } finally { setBusy(false); }
  }
  return <div>
    <Button disabled={busy} onClick={() => void open()}>Передать репозиторий GitHub</Button>
    {error && <ErrorBox>{error}</ErrorBox>}
    {target && <Modal title="Передать репозиторий GitHub?" onClose={() => { if (!busy) setTarget(undefined); }}>
      <p>Репозиторий <strong>{target.repository}</strong> перейдёт аккаунту <strong>@{target.recipient}</strong> после принятия приглашения. Это передача настоящего репозитория за тестовые рубли.</p>
      <Button disabled={busy} onClick={() => void send()}>{busy ? "Отправляем…" : "Отправить запрос в GitHub"}</Button>
    </Modal>}
  </div>;
}
