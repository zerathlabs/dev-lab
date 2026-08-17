import type { Post } from "@dev-lab/db";
import type { GraphQLContext } from "../../context.js";
import { postService } from "./post.service.js";

export const postResolvers = {
  Query: {
    posts: async (
      _: unknown,
      args: { limit?: number; offset?: number; publishedOnly?: boolean },
    ) => {
      return postService.findMany(args);
    },

    post: async (_: unknown, { id }: { id: number }) => {
      return postService.findById(id);
    },
  },

  Mutation: {
    createPost: async (
      _: unknown,
      args: { title: string; content: string; categoryId?: number; published?: boolean },
      ctx: GraphQLContext,
    ) => {
      const user = ctx.requireAuth();
      return postService.create({
        ...args,
        authorId: user.userId,
      });
    },

    publishPost: async (
      _: unknown,
      { id, published }: { id: number; published: boolean },
      ctx: GraphQLContext,
    ) => {
      ctx.requireAuth();
      return postService.setPublishStatus(id, published);
    },

    deletePost: async (
      _: unknown,
      { id }: { id: number },
      ctx: GraphQLContext,
    ) => {
      ctx.requireAuth();
      return postService.delete(id);
    },
  },

  Post: {
    createdAt: (post: Post) => {
      return post.created_at ? new Date(post.created_at).toISOString() : new Date().toISOString();
    },

    author: async (post: Post, _: unknown, ctx: GraphQLContext) => {
      const author = await ctx.loaders.userLoader.load(post.author_id);
      if (!author) {
        throw new Error(`Author not found for post ${post.id}`);
      }
      return author;
    },

    category: async (post: Post) => {
      if (!post.category_id)
        return null;
      return postService.findPostCategory(post.category_id);
    },
  },
};
