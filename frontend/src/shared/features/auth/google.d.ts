export {};

declare global {
  interface GoogleCredentialResponse {
    readonly credential?: string;
    readonly select_by?: string;
  }

  interface GoogleIdConfiguration {
    readonly client_id: string;
    readonly callback: (response: GoogleCredentialResponse) => void;
    readonly auto_select?: boolean;
    readonly cancel_on_tap_outside?: boolean;
    readonly ux_mode?: 'popup' | 'redirect';
  }

  interface GoogleButtonOptions {
    readonly type?: 'standard' | 'icon';
    readonly theme?: 'outline' | 'filled_blue' | 'filled_black';
    readonly size?: 'large' | 'medium' | 'small';
    readonly text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
    readonly shape?: 'rectangular' | 'pill' | 'circle' | 'square';
    readonly logo_alignment?: 'left' | 'center';
    readonly width?: number;
  }

  interface GoogleAccountsId {
    initialize(config: GoogleIdConfiguration): void;
    renderButton(parent: HTMLElement, options: GoogleButtonOptions): void;
    disableAutoSelect(): void;
    cancel(): void;
  }

  interface Window {
    google?: {
      accounts: {
        id: GoogleAccountsId;
      };
    };
  }
}
