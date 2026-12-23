import { useEffect, useState } from "react";
import {
  type NewPeer,
  type Peer,
  createPeer,
  deletePeer,
  formatError,
  isAppError,
  listPeers,
  updatePeer,
} from "../lib/api";
import {
  Field,
  V5_BTN_PRIMARY,
  V5_BTN_SECONDARY,
  V5_INPUT_CLASS,
} from "../components/Field";
import { Modal } from "../components/Modal";
import { Section } from "../components/ds/Section";
import { SourceNote } from "../components/ds/SourceNote";
import { useI18n } from "../lib/i18n";

interface DraftPeer {
  id?: string;
  name: string;
  ae_title: string;
  host: string;
  port: number;
}

const EMPTY_DRAFT: DraftPeer = {
  name: "",
  ae_title: "",
  host: "",
  port: 11112,
};

export function PeersPage() {
  const { t, fmtInt } = useI18n();
  const [peers, setPeers] = useState<Peer[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [editing, setEditing] = useState<DraftPeer | null>(null);
  const [savingErr, setSavingErr] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setPeers(await listPeers());
    } catch (err) {
      setLoadError(formatError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const openAdd = () => {
    setEditing({ ...EMPTY_DRAFT });
    setFieldErrors({});
    setSavingErr(null);
  };

  const openEdit = (peer: Peer) => {
    setEditing({
      id: peer.id,
      name: peer.name,
      ae_title: peer.ae_title,
      host: peer.host,
      port: peer.port,
    });
    setFieldErrors({});
    setSavingErr(null);
  };

  const closeModal = () => {
    setEditing(null);
    setFieldErrors({});
    setSavingErr(null);
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    setFieldErrors({});
    setSavingErr(null);
    try {
      if (editing.id) {
        await updatePeer({
          id: editing.id,
          name: editing.name,
          ae_title: editing.ae_title,
          host: editing.host,
          port: editing.port,
        });
      } else {
        const newPeer: NewPeer = {
          name: editing.name,
          ae_title: editing.ae_title,
          host: editing.host,
          port: editing.port,
        };
        await createPeer(newPeer);
      }
      await refresh();
      closeModal();
    } catch (err: unknown) {
      if (isAppError(err) && err.kind === "Validation") {
        setFieldErrors({ [err.message.field]: err.message.reason });
      } else {
        setSavingErr(formatError(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (peer: Peer) => {
    if (confirmDeleteId !== peer.id) {
      setConfirmDeleteId(peer.id);
      window.setTimeout(() => {
        setConfirmDeleteId((cur) => (cur === peer.id ? null : cur));
      }, 4000);
      return;
    }
    setConfirmDeleteId(null);
    try {
      await deletePeer(peer.id);
      await refresh();
    } catch (err) {
      setLoadError(formatError(err));
    }
  };

  return (
    <div>
      <Section
        title={t.peers.title}
        right={
          <>
            <span className="num">{fmtInt(peers.length)}</span>
            <button type="button" onClick={openAdd} className={V5_BTN_PRIMARY}>
              {t.peers.addBtn}
            </button>
          </>
        }
      >
        <div className="px-[14px] pb-2">
          <SourceNote>{t.peers.subtitle}</SourceNote>
          {loadError && (
            <p
              className="mt-2 rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11.5px] text-bad"
              style={{ background: "var(--zone-bad)" }}
            >
              {loadError}
            </p>
          )}
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label={t.peers.title}
          className="overflow-x-auto"
        >
          <table className="v5-table">
            <thead>
              <tr>
                <th>{t.peers.cols.name}</th>
                <th>{t.peers.cols.ae}</th>
                <th>{t.peers.cols.host}</th>
                <th className="num w-24">{t.peers.cols.port}</th>
                <th className="text-right w-40">{t.peers.cols.actions}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-ink-faint">
                    {t.common.loading}
                  </td>
                </tr>
              ) : peers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-ink-faint">
                    {t.peers.empty}
                  </td>
                </tr>
              ) : (
                peers.map((peer) => (
                  <tr key={peer.id}>
                    <td className="text-ink">{peer.name}</td>
                    <td className="mono text-[11.5px] text-accent">
                      {peer.ae_title}
                    </td>
                    <td className="mono text-[11.5px] text-ink-soft">
                      {peer.host}
                    </td>
                    <td className="num">{peer.port}</td>
                    <td className="text-right">
                      <span className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(peer)}
                          className="cursor-pointer rounded-[3px] border border-line bg-transparent px-2 py-[1px] text-[10.5px] text-ink-muted hover:bg-hover hover:text-ink"
                        >
                          {t.common.edit}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(peer)}
                          className={`cursor-pointer rounded-[3px] border px-2 py-[1px] text-[10.5px] ${
                            confirmDeleteId === peer.id
                              ? "border-bad bg-bad font-semibold text-canvas"
                              : "border-line bg-transparent text-ink-muted hover:border-bad/60 hover:text-bad"
                          }`}
                        >
                          {confirmDeleteId === peer.id
                            ? t.common.confirmDelete
                            : t.common.delete}
                        </button>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Section>

      <Modal
        open={editing !== null}
        onClose={closeModal}
        title={editing?.id ? t.peers.modalEdit : t.peers.modalAdd}
        footer={
          <>
            <button type="button" onClick={closeModal} className={V5_BTN_SECONDARY}>
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className={V5_BTN_PRIMARY}
            >
              {saving ? t.common.saving : t.common.save}
            </button>
          </>
        }
      >
        {editing && (
          <div className="space-y-3">
            <Field
              label={t.peers.fields.name}
              error={fieldErrors.name}
              hint={t.peers.fields.nameHint}
            >
              <input
                type="text"
                autoFocus
                className={V5_INPUT_CLASS}
                value={editing.name}
                spellCheck={false}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />
            </Field>
            <Field
              label={t.peers.fields.ae}
              error={fieldErrors.ae_title}
              hint={t.peers.fields.aeHint}
            >
              <input
                type="text"
                className={`${V5_INPUT_CLASS} mono`}
                maxLength={16}
                spellCheck={false}
                value={editing.ae_title}
                onChange={(e) =>
                  setEditing({ ...editing, ae_title: e.target.value })
                }
              />
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Field
                  label={t.peers.fields.host}
                  error={fieldErrors.host}
                  hint={t.peers.fields.hostHint}
                >
                  <input
                    type="text"
                    className={`${V5_INPUT_CLASS} mono`}
                    spellCheck={false}
                    value={editing.host}
                    onChange={(e) =>
                      setEditing({ ...editing, host: e.target.value })
                    }
                  />
                </Field>
              </div>
              <Field
                label={t.peers.fields.port}
                error={fieldErrors.port}
                hint={t.peers.fields.portHint}
              >
                <input
                  type="number"
                  className={`${V5_INPUT_CLASS} num`}
                  min={1}
                  max={65535}
                  value={editing.port}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      port: Number.parseInt(e.target.value, 10) || 0,
                    })
                  }
                />
              </Field>
            </div>
            {savingErr && (
              <p
                className="rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11.5px] text-bad"
                style={{ background: "var(--zone-bad)" }}
              >
                {savingErr}
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
