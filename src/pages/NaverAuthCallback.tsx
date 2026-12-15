import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/use-toast";
import { completeNaverLogin } from "@/utils/naverAuth";
import { sendMessageToParentWindow } from "@/utils/authUtils";

/**
 * 네이버 로그인 콜백. 세션을 만든 뒤 /auth/callback 으로 넘겨
 * 카카오 · 구글과 같은 경로(팝업 → 본 창 알림, 프로필 확인, 회원 유형별 첫 화면)를 탄다.
 */
const NaverAuthCallback = () => {
  const navigate = useNavigate();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    const naverError = params.get("error_description") || params.get("error");

    const fail = (message: string) => {
      if (window.opener) {
        sendMessageToParentWindow({ type: "SOCIAL_LOGIN_ERROR", data: { message } });
        window.close();
        return;
      }
      toast({ title: "네이버 로그인 오류", description: message, variant: "destructive" });
      navigate("/auth", { replace: true });
    };

    if (naverError || !code || !state) {
      fail(naverError ? "네이버 로그인이 취소되었습니다." : "네이버 인증 정보가 없습니다. 다시 시도해주세요.");
      return;
    }

    completeNaverLogin(code, state)
      .then(() => navigate("/auth/callback", { replace: true }))
      .catch((error: unknown) => fail(error instanceof Error ? error.message : "네이버 로그인에 실패했습니다."));
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="animate-pulse text-lg">네이버 로그인 처리 중...</p>
    </div>
  );
};

export default NaverAuthCallback;
