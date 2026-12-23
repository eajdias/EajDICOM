import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Loader2, UploadCloud } from "lucide-react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import type { UnlistenFn } from "@tauri-apps/api/event";
import {
  type DicomElement,
  type DicomFileProperties,
  formatError,
  readDicomFile,
} from "../lib/api";
import { V5_INPUT_CLASS } from "../components/Field";
import { Section } from "../components/ds/Section";
import { SourceNote } from "../components/ds/SourceNote";
import { useI18n } from "../lib/i18n";

const KB = 1024;
const MB = 1024 * KB;

function humanBytes(n: number): string {
  if (n >= MB) return `${(n / MB).toFixed(1)} MB`;
  if (n >= KB) return `${(n / KB).toFixed(0)} KB`;
  return `${n} B`;
}

function countElements(elements: DicomElement[]): number {
  return elements.reduce(
    (sum, el) =>
      sum +
      1 +
      (el.items
        ? el.items.reduce((m, item) => m + countElements(item.elements), 0)
        : 0),
    0,
  );
}

function filterElement(el: DicomElement, needle: string): DicomElement | null {
  const selfMatch =
    el.tag.toLowerCase().includes(needle) ||
    el.name.toLowerCase().includes(needle) ||
    el.value.toLowerCase().includes(needle);

  if (!el.items) {
    return selfMatch ? el : null;
  }
  if (selfMatch) {
    return el;
  }

  const items = el.items
    .map((item) => ({
      elements: item.elements
        .map((child) => filterElement(child, needle))
        .filter((x): x is DicomElement => x !== null),
    }))
    .filter((item) => item.elements.length > 0);

  return items.length > 0 ? { ...el, items } : null;
}

export function InspectPage() {
  const { t, fmtInt } = useI18n();
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [props, setProps] = useState<DicomFileProperties | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    let unlisten: UnlistenFn | undefined;
    let cancelled = false;

    getCurrentWebview()
      .onDragDropEvent((event) => {
        const payload = event.payload;
        if (payload.type === "enter" || payload.type === "over") {
          setDragging(true);
        } else if (payload.type === "leave") {
          setDragging(false);
        } else if (payload.type === "drop") {
          setDragging(false);
          const [first] = payload.paths;
          if (first) {
            void inspect(first);
          }
        }
      })
      .then((fn) => {
        if (cancelled) fn();
        else unlisten = fn;
      })
      .catch((err) => setError(formatError(err)));

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  async function inspect(path: string) {
    setLoading(true);
    setError(null);
    try {
      setProps(await readDicomFile(path));
    } catch (err) {
      setProps(null);
      setError(formatError(err));
    } finally {
      setLoading(false);
    }
  }

  const needle = filter.trim().toLowerCase();

  const visibleElements = useMemo(() => {
    if (!props) return [];
    if (!needle) return props.elements;
    return props.elements
      .map((el) => filterElement(el, needle))
      .filter((x): x is DicomElement => x !== null);
  }, [props, needle]);

  const totalCount = props ? countElements(props.elements) : 0;
  const visibleCount = countElements(visibleElements);

  return (
    <div>
      <Section title={t.inspect.title}>
        <div className="space-y-3 px-[14px] pb-3">
          <SourceNote>{t.inspect.subtitle}</SourceNote>

          <div
            className={`flex items-center justify-center gap-2.5 rounded-[3px] border border-dashed px-4 py-6 text-center ${
              dragging
                ? "border-accent text-accent"
                : "border-line-strong bg-surface text-ink-muted"
            }`}
            style={dragging ? { background: "var(--zone-accent)" } : undefined}
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin text-accent" />
            ) : (
              <UploadCloud className="size-4 text-accent" />
            )}
            <span className="text-[12px]">
              {loading ? t.inspect.dropReading : t.inspect.dropIdle}
            </span>
          </div>

          {error && (
            <div
              className="rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11.5px] text-bad"
              style={{ background: "var(--zone-bad)" }}
            >
              {error}
            </div>
          )}
        </div>
      </Section>

      {props && (
        <>
          <Section
            title={`${t.inspect.metaTitle} · ${props.file_name}`}
            right={<span className="num">{humanBytes(props.size_bytes)}</span>}
          >
            <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-1 px-[14px] pb-3 text-[11.5px] sm:grid-cols-2">
              <MetaRow label={t.inspect.meta.path} value={props.file_path} mono />
              <MetaRow
                label={t.inspect.meta.count}
                value={fmtInt(props.element_count)}
                mono
              />
              <MetaRow
                label={t.inspect.meta.ts}
                value={props.transfer_syntax_uid}
                mono
              />
              <MetaRow
                label={t.inspect.meta.sopClass}
                value={props.media_storage_sop_class_uid}
                mono
              />
              <MetaRow
                label={t.inspect.meta.sopInst}
                value={props.media_storage_sop_instance_uid}
                mono
              />
            </dl>
          </Section>

          <Section
            title="Data Elements"
            right={
              <span className="num">
                {t.inspect.elementsCount(fmtInt(visibleCount), fmtInt(totalCount))}
              </span>
            }
          >
            <div className="px-[14px] pb-2">
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={t.inspect.filterPlaceholder}
                className={`${V5_INPUT_CLASS} max-w-md`}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="v5-table">
                <thead>
                  <tr>
                    <th className="w-28">{t.inspect.cols.tag}</th>
                    <th>{t.inspect.cols.name}</th>
                    <th className="w-14">{t.inspect.cols.vr}</th>
                    <th className="num w-20">{t.inspect.cols.len}</th>
                    <th>{t.inspect.cols.value}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleElements.map((el, i) => (
                    <ElementRows
                      key={`${el.tag}-${i}`}
                      element={el}
                      depth={0}
                      rowKey={`${el.tag}-${i}`}
                      expandAll={needle.length > 0}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}

function ElementRows({
  element,
  depth,
  rowKey,
  expandAll,
}: {
  element: DicomElement;
  depth: number;
  rowKey: string;
  expandAll: boolean;
}) {
  const [open, setOpen] = useState(false);
  const isSequence = Boolean(element.items);
  const expanded = expandAll || open;
  const indent = { paddingLeft: `${depth * 14 + 10}px` };

  return (
    <>
      <tr>
        <td className="mono whitespace-nowrap text-[11px] text-accent">
          {element.tag}
        </td>
        <td className="text-ink" style={indent}>
          {isSequence ? (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              disabled={expandAll}
              className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-left text-ink hover:text-accent disabled:cursor-default"
            >
              {expanded ? (
                <ChevronDown className="size-3.5 shrink-0 text-accent" />
              ) : (
                <ChevronRight className="size-3.5 shrink-0 text-ink-faint" />
              )}
              {element.name}
            </button>
          ) : (
            element.name
          )}
        </td>
        <td className="mono text-[11px] text-ink-muted">{element.vr}</td>
        <td className="num text-[11px]">{element.length ?? "—"}</td>
        <td className="mono break-all text-[11px] text-ink-soft">
          {element.value}
        </td>
      </tr>

      {isSequence &&
        expanded &&
        element.items!.map((item, itemIndex) => (
          <ItemRows
            key={`${rowKey}-item${itemIndex}`}
            item={item}
            itemIndex={itemIndex}
            depth={depth}
            rowKey={`${rowKey}-item${itemIndex}`}
            expandAll={expandAll}
          />
        ))}
    </>
  );
}

function ItemRows({
  item,
  itemIndex,
  depth,
  rowKey,
  expandAll,
}: {
  item: { elements: DicomElement[] };
  itemIndex: number;
  depth: number;
  rowKey: string;
  expandAll: boolean;
}) {
  const { t } = useI18n();
  return (
    <>
      <tr className="bg-surface">
        <td />
        <td
          colSpan={4}
          className="text-[10px] font-semibold tracking-[0.08em] uppercase text-ink-faint"
          style={{ paddingLeft: `${(depth + 1) * 14 + 10}px` }}
        >
          {t.inspect.itemLabel(itemIndex + 1)}
        </td>
      </tr>
      {item.elements.map((child, i) => (
        <ElementRows
          key={`${rowKey}-${child.tag}-${i}`}
          element={child}
          depth={depth + 2}
          rowKey={`${rowKey}-${child.tag}-${i}`}
          expandAll={expandAll}
        />
      ))}
    </>
  );
}

function MetaRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 text-ink-faint">{label}:</dt>
      <dd
        className={`m-0 min-w-0 break-all text-ink-soft ${
          mono ? "mono text-[11px]" : ""
        }`}
      >
        {value || "—"}
      </dd>
    </div>
  );
}
