import { supabase } from "@/lib/supabase";
import { toast } from "@/components/ui/use-toast";
import { getAppUrl } from "@/utils/appUrl";
import type { Session } from "@supabase/supabase-js";
import { getNaverLoginUrl } from "@/utils/naverAuth";

export type SocialProvider = "google" | "kakao" | "naver";

export const checkEmailAvailability = async (email: string) => {
  const trimmedEmail = email.trim().replace(/\n/g, '');
  
  if (!trimmedEmail) {
    toast({
      title: "이메일을 입력해주세요",
      variant: "destructive",
    });
    return null;
  }

  try {
    const { data, error } = await supabase.functions.invoke('check-availability', {
      body: { type: 'email', value: trimmedEmail }
    });

    if (error) throw error;

    toast({
      title: data.message,
      variant: data.available ? "default" : "destructive",
    });
    
    return data.available;
  } catch (error) {
    console.error("Email check error:", error);
    toast({
      title: "이메일 확인 중 오류가 발생했습니다",
      variant: "destructive",
    });
    return null;
  }
};

export const checkUsernameAvailability = async (username: string) => {
  const trimmedUsername = username.trim().replace(/\n/g, '');
  
  if (!trimmedUsername) {
    toast({
      title: "닉네임을 입력해주세요",
      variant: "destructive",
    });
    return null;
  }

  try {
    const { data, error } = await supabase.functions.invoke('check-availability', {
      body: { type: 'username', value: trimmedUsername }
    });

    if (error) throw error;

    toast({
      title: data.message,
      variant: data.available ? "default" : "destructive",
    });
    
    return data.available;
  } catch (error) {
    console.error("Username check error:", error);
    toast({
      title: "닉네임 확인 중 오류가 발생했습니다",
      variant: "destructive",
    });
    return null;
  }
};

export const validateSignUpForm = async (
  passwordMatch: boolean, 
  password: string, 
  isEmailAvailable: boolean | null,
  isUsernameAvailable: boolean | null,
  height: string,
  weight: string,
  accountType: string,
) => {
  if (!passwordMatch) {
    throw new Error("비밀번호가 일치하지 않습니다.");
  }

  if (password.length < 6) {
    throw new Error("비밀번호는 최소 6자 이상이어야 합니다.");
  }

  if (!isEmailAvailable) {
    throw new Error("이메일 중복 확인이 필요합니다.");
  }
  
  if (!isUsernameAvailable) {
    throw new Error("닉네임 중복 확인이 필요합니다.");
  }

  if (!accountType) {
    throw new Error("판매자 또는 구매자를 선택해주세요.");
  }

  if (accountType === "seller") {
    if (!height) {
      throw new Error("키를 입력해주세요.");
    }

    if (!weight) {
      throw new Error("몸무게를 입력해주세요.");
    }
  }
};

type SessionTokens = Pick<Session, "access_token" | "refresh_token">;

export type AuthMessage =
  | { type: "SESSION_DATA"; data: SessionTokens }
  | { type: "SOCIAL_LOGIN_ERROR"; data?: { message?: string } }
  | { type: "SOCIAL_LOGIN_SUCCESS" | "PROFILE_INCOMPLETE"; data?: unknown };

// Get social login URL for popup window
export const getSocialLoginUrl = async (provider: 'google' | 'kakao'): Promise<string> => {
  try {
    // Use the proper Supabase URL format for social authentication
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: getAppUrl("/auth/callback"),
        skipBrowserRedirect: true, // This is the key change to prevent automatic redirection
        queryParams: provider === 'google' ? {
          access_type: 'offline',
          prompt: 'consent',
        } : undefined
      }
    });
    
    if (error) throw error;
    
    if (!data.url) {
      throw new Error("소셜 로그인 URL을 가져오는데 실패했습니다.");
    }
    
    return data.url;
  } catch (error) {
    console.error("Error getting social login URL:", error);
    throw error;
  }
};

// Helper function to open a social login popup
export const openSocialLoginPopup = async (provider: SocialProvider): Promise<Window | null> => {
  try {
    const url = provider === 'naver' ? await getNaverLoginUrl() : await getSocialLoginUrl(provider);
    console.log("Opening social login popup with URL:", url);
    
    const width = 600;
    const height = 600;
    const left = window.innerWidth / 2 - width / 2;
    const top = window.innerHeight / 2 - height / 2;
    
    return window.open(
      url,
      `${provider}Auth`,
      `width=${width},height=${height},left=${left},top=${top}`
    );
  } catch (error) {
    console.error("Error opening social login popup:", error);
    toast({
      title: "소셜 로그인 오류",
      description: error instanceof Error && error.message ? error.message : "로그인 창을 열 수 없습니다. 잠시 후 다시 시도해주세요.",
      variant: "destructive",
    });
    return null;
  }
};

// Post a message to the parent window
export const sendMessageToParentWindow = (message: AuthMessage) => {
  if (window.opener) {
    try {
      // Try to send message to the same origin first (most secure)
      window.opener.postMessage(message, window.location.origin);
      console.log("Sent message to parent on same origin");
    } catch (e) {
      console.warn("Failed to send message to parent on same origin:", e);
      
      try {
        // Fallback: try with wildcard origin (less secure but works cross-domain)
        window.opener.postMessage(message, "*");
        console.log("Sent message to parent with wildcard origin");
      } catch (e2) {
        console.error("Failed to send message to parent with wildcard origin:", e2);
      }
    }
  } else {
    console.warn("No opener window found to send message to");
  }
};

// Store session data in localStorage for the main window to use
export const storeSessionData = (session: SessionTokens) => {
  try {
    localStorage.setItem('tempSessionData', JSON.stringify(session));
    console.log("Session data stored in localStorage");
  } catch (e) {
    console.error("Failed to store session data in localStorage:", e);
  }
};

// Check if user profile is complete
export const isProfileComplete = (profile: {
  phone_number?: string | null;
  height?: number | null;
  weight?: number | null;
} | null | undefined): boolean => {
  return !(!profile || 
    !profile.phone_number || 
    profile.height === null || 
    profile.weight === null);
};

// Function to refresh session in main window after social login
export const refreshSessionAfterSocialLogin = async (): Promise<boolean> => {
  try {
    // First check if we have temp session data in localStorage
    const tempSessionData = localStorage.getItem('tempSessionData');
    
    if (tempSessionData) {
      console.log("Found stored session data, attempting to set session");
      const sessionData = JSON.parse(tempSessionData);
      
      const { error } = await supabase.auth.setSession({
        access_token: sessionData.access_token,
        refresh_token: sessionData.refresh_token
      });
      
      // Clear the temp session data regardless of outcome
      localStorage.removeItem('tempSessionData');
      
      if (error) {
        console.error("Error setting session from stored data:", error);
        return false;
      }
      
      console.log("Successfully set session from stored data");
      return true;
    }
    
    // If no temp session data, try to get the current session
    const { data, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error("Error getting session:", error);
      return false;
    }
    
    return !!data.session;
  } catch (error) {
    console.error("Error refreshing session:", error);
    return false;
  }
};

// New helper function to check iframe context
export const isInIframe = (): boolean => {
  try {
    return window.self !== window.top;
  } catch (e) {
    // If we can't access parent, we're likely in an iframe with different origin
    return true;
  }
};

// New helper to create a shared key for cross-domain auth
export const getSharedAuthKey = (): string => {
  // Create a key if it doesn't exist
  let key = localStorage.getItem('sharedAuthKey');
  if (!key) {
    key = `auth_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    localStorage.setItem('sharedAuthKey', key);
  }
  return key;
};
