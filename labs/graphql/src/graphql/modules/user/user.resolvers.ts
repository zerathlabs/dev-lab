import type { User } from "@dev-lab/db";
import type { GraphQLContext } from "../../context.js";
import { userService } from "./user.service.js";

export const userResolvers = {
  Query: {
    me: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      if (!ctx.currentUser)
        return null;
      return userService.findById(ctx.currentUser.userId);
    },

    users: async () => {
      return userService.findMany();
    },

    user: async (_: unknown, { id }: { id: number }, ctx: GraphQLContext) => {
      return ctx.loaders.userLoader.load(id);
    },
  },

  User: {
    createdAt: (user: User) => {
      return user.created_at ? new Date(user.created_at).toISOString() : new Date().toISOString();
    },

    posts: async (user: User) => {
      return userService.findUserPosts(user.id);
    },
  },
};
