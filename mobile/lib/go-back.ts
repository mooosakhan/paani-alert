import { router } from "expo-router";

// Link ya khabar se seedha khuli screen par peeche kuch nahi hota
export const goBack = (to: "/home" | "/sign-in" | "/jobs" | "/welcome" | "/ask" = "/home") => (router.canGoBack() ? router.back() : router.replace(to));
