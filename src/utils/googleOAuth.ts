export interface GoogleVerifiedProfile {
  sub: string;
  email: string;
  name: string;
  picture: string;
  emailVerified: boolean;
}

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleClientError {
  type: string;
  message?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: GoogleTokenResponse) => void;
            error_callback?: (error: GoogleClientError) => void;
          }) => GoogleTokenClient;
        };
      };
    };
  }
}

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
let gsiLoadPromise: Promise<void> | null = null;

/** Preloads Google Identity Services client SDK so click gestures can open OAuth popup immediately. */
export const loadGoogleIdentityScript = (): Promise<void> => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Trình duyệt không hỗ trợ Google Sign-In'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GSI_SCRIPT_SRC}"]`,
    );
    const script = existing || document.createElement('script');

    let finished = false;
    const finishOk = () => {
      if (finished) return;
      finished = true;
      window.clearInterval(pollTimer);
      window.clearTimeout(timeoutTimer);
      resolve();
    };
    const finishErr = (msg: string) => {
      if (finished) return;
      finished = true;
      window.clearInterval(pollTimer);
      window.clearTimeout(timeoutTimer);
      gsiLoadPromise = null;
      reject(new Error(msg));
    };

    const pollTimer = window.setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        finishOk();
      }
    }, 80);

    const timeoutTimer = window.setTimeout(() => {
      if (window.google?.accounts?.oauth2) {
        finishOk();
      } else {
        finishErr('Không thể kết nối Google Identity Services. Kiểm tra mạng hoặc trình chặn quảng cáo.');
      }
    }, 9000);

    script.addEventListener('load', () => {
      if (window.google?.accounts?.oauth2) {
        finishOk();
      }
    });
    script.addEventListener('error', () => {
      finishErr('Không tải được thư viện đăng nhập Google.');
    });

    if (!existing) {
      script.src = GSI_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });

  return gsiLoadPromise;
};

/** Derives an internal CyberSoft credential tied to a verified Google email. */
export const deriveGoogleCredential = (email: string): string => {
  const normalized = email.trim().toLowerCase();
  let hash = 5381;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 33) ^ normalized.charCodeAt(i);
  }
  return `Ggl#${Math.abs(hash).toString(36)}9aZ!`;
};

const fetchGoogleUserInfo = async (accessToken: string): Promise<GoogleVerifiedProfile> => {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    throw new Error('Không thể lấy thông tin hồ sơ từ Google.');
  }
  const data = (await response.json()) as {
    sub?: string;
    email?: string;
    name?: string;
    picture?: string;
    email_verified?: boolean;
  };
  if (!data.email) {
    throw new Error('Google không trả về địa chỉ email hợp lệ.');
  }
  return {
    sub: data.sub || '',
    email: data.email.trim().toLowerCase(),
    name: data.name?.trim() || data.email.split('@')[0],
    picture: data.picture || '',
    emailVerified: Boolean(data.email_verified),
  };
};

export class GoogleOAuthCancelledError extends Error {
  constructor(message = 'Bạn đã đóng cửa sổ đăng nhập Google') {
    super(message);
    this.name = 'GoogleOAuthCancelledError';
  }
}

/** Opens real Google OAuth 2.0 popup (accounts.google.com) and returns verified Google profile info. */
export const requestGoogleUserProfile = async (
  clientId: string,
): Promise<GoogleVerifiedProfile> => {
  const cleanClientId = clientId.trim();
  if (!cleanClientId) {
    throw new Error('Chưa cấu hình VITE_GOOGLE_CLIENT_ID.');
  }

  // Only await if SDK hasn't finished preloading yet, preserving synchronous click gesture when ready
  if (!window.google?.accounts?.oauth2) {
    await loadGoogleIdentityScript();
  }

  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google OAuth SDK chưa sẵn sàng. Vui lòng thử lại.');
  }

  return new Promise<GoogleVerifiedProfile>((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: cleanClientId,
      scope: 'openid email profile',
      callback: (tokenResponse) => {
        if (tokenResponse.error || !tokenResponse.access_token) {
          if (tokenResponse.error === 'access_denied') {
            reject(new GoogleOAuthCancelledError('Bạn đã từ chối cấp quyền đăng nhập Google.'));
            return;
          }
          reject(
            new Error(
              tokenResponse.error_description ||
                tokenResponse.error ||
                'Đăng nhập Google thất bại.',
            ),
          );
          return;
        }

        void fetchGoogleUserInfo(tokenResponse.access_token)
          .then(resolve)
          .catch((err) =>
            reject(
              err instanceof Error ? err : new Error('Không thể đọc thông tin tài khoản Google.'),
            ),
          );
      },
      error_callback: (err) => {
        if (err.type === 'popup_closed') {
          reject(new GoogleOAuthCancelledError());
        } else if (err.type === 'popup_failed_to_open') {
          reject(
            new Error(
              'Trình duyệt đã chặn popup đăng nhập Google. Hãy bật cho phép popup rồi thử lại.',
            ),
          );
        } else {
          reject(new Error(err.message || 'Không thể mở cửa sổ đăng nhập Google.'));
        }
      },
    });

    tokenClient.requestAccessToken({ prompt: 'select_account' });
  });
};
