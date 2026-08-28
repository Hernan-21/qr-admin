const AUTH_KEY = 'qr_admin_session_v1';
const PASS_KEY = 'qr_admin_pass_v1';
const DEFAULT_PASS = 'admin123';

class AuthService {
  private getSavedPassword(): string {
    return localStorage.getItem(PASS_KEY) || DEFAULT_PASS;
  }

  public isAuthenticated(): boolean {
    const session = sessionStorage.getItem(AUTH_KEY);
    if (!session) return false;
    try {
      const data = JSON.parse(session);
      // Validar expiración (24 horas)
      if (Date.now() - data.timestamp > 86400000) {
        this.logout();
        return false;
      }
      return data.authenticated === true;
    } catch {
      return false;
    }
  }

  public login(password: string): boolean {
    const currentPass = this.getSavedPassword();
    if (password.trim() === currentPass) {
      sessionStorage.setItem(
        AUTH_KEY,
        JSON.stringify({
          authenticated: true,
          timestamp: Date.now(),
        })
      );
      return true;
    }
    return false;
  }

  public logout(): void {
    sessionStorage.removeItem(AUTH_KEY);
  }

  public changePassword(oldPass: string, newPass: string): { success: boolean; error?: string } {
    if (!this.login(oldPass)) {
      return { success: false, error: 'La contraseña actual es incorrecta.' };
    }

    if (!newPass || newPass.trim().length < 4) {
      return { success: false, error: 'La nueva contraseña debe tener al menos 4 caracteres.' };
    }

    localStorage.setItem(PASS_KEY, newPass.trim());
    return { success: true };
  }
}

export const authService = new AuthService();
