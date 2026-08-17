import { authService } from "./auth.service.js";

export const authResolvers = {
  Mutation: {
    register: async (
      _: unknown,
      args: { name: string; email: string; password: string },
    ) => {
      return authService.register(args);
    },

    login: async (
      _: unknown,
      args: { email: string; password: string },
    ) => {
      return authService.login(args);
    },
  },
};
