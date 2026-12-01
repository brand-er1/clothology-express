import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import {
  LAB_CONSENT_DOCUMENTS, type LabApplicationInput, type LabConsentKey,
} from "../../supabase/functions/_shared/labApplication";

export type LabSubmitResult = { applicationNo: string; createdAt: string; duplicate: boolean };

export class LabSubmitError extends Error {
  constructor(message: string, readonly code: string, readonly fields?: Partial<Record<keyof LabApplicationInput, string>>) {
    super(message);
    this.name = "LabSubmitError";
  }
}

/**
 * 신청서 제출. 같은 submissionKey 로 다시 보내면 서버가 새로 저장하지 않고 기존 접수 번호를 돌려준다
 * (응답을 못 받은 채 다시 누르거나 네트워크가 끊겼다 재시도해도 한 건만 접수된다).
 */
export async function submitLabApplication(params: {
  submissionKey: string;
  input: LabApplicationInput;
  consents: Partial<Record<LabConsentKey, boolean>>;
}): Promise<LabSubmitResult> {
  const body = {
    ...params.input,
    submissionKey: params.submissionKey,
    consents: LAB_CONSENT_DOCUMENTS.map((doc) => ({ key: doc.key, version: doc.version, agreed: Boolean(params.consents[doc.key]) })),
  };

  const { data, error } = await supabase.functions.invoke("submit-lab-application", { body });

  if (error) {
    if (error instanceof FunctionsHttpError) {
      const body = await error.context.json().catch(() => null) as { error?: string; code?: string; fields?: Record<string, string> } | null;
      throw new LabSubmitError(body?.error ?? "신청을 저장하지 못했습니다. 잠시 후 다시 시도해주세요.", body?.code ?? "HTTP", body?.fields);
    }
    if (error instanceof FunctionsFetchError || error instanceof FunctionsRelayError) {
      throw new LabSubmitError("네트워크 연결이 불안정해 신청을 보내지 못했습니다. 연결을 확인한 뒤 다시 눌러주세요. 같은 신청서는 한 번만 접수됩니다.", "NETWORK");
    }
    throw new LabSubmitError("신청을 저장하지 못했습니다. 잠시 후 다시 시도해주세요.", "UNKNOWN");
  }

  const result = data as { ok?: boolean; applicationNo?: string; createdAt?: string; duplicate?: boolean } | null;
  if (!result?.ok || !result.applicationNo) throw new LabSubmitError("신청 결과를 확인하지 못했습니다. 잠시 후 다시 시도해주세요.", "UNKNOWN");
  return { applicationNo: result.applicationNo, createdAt: result.createdAt ?? new Date().toISOString(), duplicate: Boolean(result.duplicate) };
}
