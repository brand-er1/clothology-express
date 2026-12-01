import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  LAB_CONSENT_DOCUMENTS, LAB_CONSENT_VERSION, LAB_PRIVACY_NOTICE, type LabConsentKey,
} from "../../../supabase/functions/_shared/labApplication";

export type LabConsentState = Partial<Record<LabConsentKey, boolean>>;

export const emptyLabConsents = (): LabConsentState => Object.fromEntries(LAB_CONSENT_DOCUMENTS.map((doc) => [doc.key, false]));

const Box = ({ checked, id, onChange, label, disabled, invalid }: { checked: boolean; id: string; onChange: (next: boolean) => void; label: string; disabled?: boolean; invalid?: boolean }) => (
  <span className="relative mt-0.5 flex h-6 w-6 shrink-0">
    <input
      id={id}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange(event.target.checked)}
      className="peer absolute inset-0 h-6 w-6 cursor-pointer appearance-none rounded-[2px] border border-black/30 bg-white transition checked:border-brand checked:bg-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed"
      aria-label={label}
      aria-invalid={invalid || undefined}
    />
    <Check className="pointer-events-none absolute inset-0 m-auto h-4 w-4 text-white opacity-0 peer-checked:opacity-100" strokeWidth={3} />
  </span>
);

const PrivacyDetails = () => (
  <dl className="mt-3 divide-y divide-black/[0.07] border-y border-black/[0.07] text-[13px] leading-6">
    {[
      ["수집 항목", LAB_PRIVACY_NOTICE.items],
      ["이용 목적", LAB_PRIVACY_NOTICE.purpose],
      ["보유 및 이용 기간", LAB_PRIVACY_NOTICE.retention],
      ["동의 거부 권리 및 불이익", LAB_PRIVACY_NOTICE.refusal],
    ].map(([term, description]) => (
      <div key={term} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
        <dt className="font-semibold text-[#211b1c]">{term}</dt>
        <dd className="text-stone-600">{description}</dd>
      </div>
    ))}
  </dl>
);

type Props = { value: LabConsentState; onChange: (next: LabConsentState) => void; disabled?: boolean; showErrors?: boolean };

/** 신청서 동의: [필수] 개인정보 수집 및 이용 동의. 촬영 동의는 선정 후 촬영 전에 개별 동의서로 받는다. */
export const LabConsentPanel = ({ value, onChange, disabled, showErrors }: Props) => {
  const baseId = useId();
  const [open, setOpen] = useState(false);

  return (
    <div>
      <ul className="divide-y divide-black/[0.08] border-y border-black/[0.08]">
        {LAB_CONSENT_DOCUMENTS.map((doc) => {
          const id = `${baseId}-${doc.key}`;
          const missing = showErrors && doc.required && !value[doc.key];
          return (
            <li key={doc.key} className="py-4">
              <div className="flex items-start gap-3">
                <Box id={id} checked={Boolean(value[doc.key])} onChange={(next) => onChange({ ...value, [doc.key]: next })}
                  label={`${doc.required ? "[필수]" : "[선택]"} ${doc.title}`} disabled={disabled} invalid={missing} />
                <div className="min-w-0 flex-1">
                  <label htmlFor={id} className="cursor-pointer text-[14.5px] font-semibold leading-6 text-[#211b1c]">
                    <span className={cn("mr-1.5", doc.required ? "text-brand" : "text-stone-500")}>{doc.required ? "[필수]" : "[선택]"}</span>
                    {doc.title}
                  </label>
                  <p className="mt-1 text-[13px] leading-6 text-stone-600">{doc.body}</p>
                  {doc.key === "privacy" && (
                    <>
                      <button
                        type="button"
                        onClick={() => setOpen((current) => !current)}
                        className="mt-1 inline-flex min-h-[36px] items-center gap-1 text-[12.5px] font-semibold text-stone-500 hover:text-brand"
                        aria-expanded={open}
                      >
                        개인정보 처리 안내
                        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
                      </button>
                      {open && <PrivacyDetails />}
                    </>
                  )}
                  {missing && <p className="mt-1.5 text-[12.5px] font-medium text-rose-700">필수 동의 항목입니다.</p>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11.5px] text-stone-400">동의 문구 버전 {LAB_CONSENT_VERSION}</p>
    </div>
  );
};
