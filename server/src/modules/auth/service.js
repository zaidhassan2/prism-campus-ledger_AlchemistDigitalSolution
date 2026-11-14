import { supabaseAuth } from "../../config/supabase.js";
import { AppError } from "../../utils/appError.js";

export const authService = {
  login: async ({ email, password }) => {
    const cleanEmail = email.trim().toLowerCase();

    // Authenticate exclusively via Supabase Auth
    try {
      const { data, error } = await supabaseAuth.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data?.session || !data?.user) {
        throw AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
      }

      const u = data.user;
      const profile = {
        id: u.id,
        name:
          u.user_metadata?.name ||
          cleanEmail
            .split("@")[0]
            .replace(".", " ")
            .replace(/\b\w/g, (c) => c.toUpperCase()),
        email: u.email || cleanEmail,
        role: u.user_metadata?.role || "Accounts Officer",
        avatar: u.user_metadata?.avatar,
      };

      return {
        sessionToken: data.session.access_token,
        user: profile,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
    }
  },

  logout: async (token) => {
    if (token) {
      try {
        await supabaseAuth.auth.signOut();
      } catch {
        // Ignore sign-out errors
      }
    }
    return { message: "Signed out successfully" };
  },

  getMe: async (user) => {
    if (!user) throw AppError.unauthorized();
    return {
      id: user.id,
      name:
        user.user_metadata?.name ||
        (user.email ? user.email.split("@")[0].replace(".", " ") : "Teacher"),
      email: user.email,
      role: user.user_metadata?.role || "Accounts Officer",
      avatar: user.user_metadata?.avatar,
    };
  },

  changePassword: async (user, { currentPassword, newPassword }) => {
    if (!user) throw AppError.unauthorized();

    // Verify current password with Supabase re-auth
    const { error: signInError } = await supabaseAuth.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });

    if (signInError) {
      throw AppError.badRequest(
        "The current password you entered is incorrect.",
        null,
        "INVALID_PASSWORD",
      );
    }

    const { error: updateError } = await supabaseAuth.auth.updateUser({
      password: newPassword,
    });

    if (updateError) {
      throw new AppError(updateError.message, 400, "PASSWORD_UPDATE_FAILED");
    }

    return { message: "Password updated successfully" };
  },

  forgotPassword: async (email) => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      await supabaseAuth.auth.resetPasswordForEmail(cleanEmail);
    } catch {
      // Ignore reset password errors
    }
    return { message: `Password reset instructions have been sent to ${cleanEmail}` };
  },
};
