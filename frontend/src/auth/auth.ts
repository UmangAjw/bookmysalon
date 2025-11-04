import { Amplify } from "aws-amplify";
import {
  signIn,
  signOut,
  fetchAuthSession,
  getCurrentUser,
} from "aws-amplify/auth";
import { amplifyConfig } from "./amplifyConfig";

Amplify.configure(amplifyConfig);

// Sign in user
export async function login(username: string, password: string) {
  try {
    const user = await signIn({ username, password });
    return user;
  } catch (error) {
    console.error("Login failed:", error);
    throw error;
  }
}

// Sign out user
export async function logout() {
  await signOut();
}

// Get current authenticated user
export async function getCurrentAuthenticatedUser() {
  try {
    const user = await getCurrentUser();
    return user;
  } catch {
    return null;
  }
}

// Get JWT token (useful for calling secured APIs)
export async function getAccessToken() {
  try {
    const session = await fetchAuthSession();
    return session.tokens?.accessToken?.toString() ?? null;
  } catch {
    return null;
  }
}
