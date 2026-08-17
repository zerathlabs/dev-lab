import type { Category, Post, User } from "@dev-lab/db";
import type { GraphQLContext } from "./context.js";
import { createSchema } from "graphql-yoga";
import { signJwt } from "../auth/jwt.js";

const typeDefs = /* GraphQL */ `
  enum Role {
    USER
    ADMIN
  }

  type User {
    id: Int!
    name: String!
    email: String!
    role: Role!
    createdAt: String!
    posts: [Post!]!
  }

  type Category {
    id: Int!
    name: String!
    slug: String!
    posts: [Post!]!
  }

  type Post {
    id: Int!
    title: String!
    content: String!
    published: Boolean!
    createdAt: String!
    author: User!
    category: Category
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Query {
    me: User
    users: [User!]!
    user(id: Int!): User
    posts(limit: Int, offset: Int, publishedOnly: Boolean): [Post!]!
    post(id: Int!): Post
    categories: [Category!]!
  }

  type Mutation {
    register(name: String!, email: String!, password: String!): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    createPost(title: String!, content: String!, categoryId: Int, published: Boolean): Post!
    publishPost(id: Int!, published: Boolean!): Post!
    deletePost(id: Int!): Boolean!
  }
`;

const resolvers = {
  Query: {
    me: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      if (!ctx.currentUser)
        return null;
      return ctx.db.selectFrom("users").selectAll().where("id", "=", ctx.currentUser.userId).executeTakeFirst();
    },

    users: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      return ctx.db.selectFrom("users").selectAll().orderBy("id", "asc").execute();
    },

    user: async (_: unknown, { id }: { id: number }, ctx: GraphQLContext) => {
      return ctx.loaders.userLoader.load(id);
    },

    posts: async (
      _: unknown,
      { limit = 20, offset = 0, publishedOnly = false }: { limit?: number; offset?: number; publishedOnly?: boolean },
      ctx: GraphQLContext,
    ) => {
      let query = ctx.db.selectFrom("posts").selectAll().orderBy("id", "desc").limit(limit).offset(offset);
      if (publishedOnly) {
        query = query.where("published", "=", true);
      }
      return query.execute();
    },

    post: async (_: unknown, { id }: { id: number }, ctx: GraphQLContext) => {
      return ctx.db.selectFrom("posts").selectAll().where("id", "=", id).executeTakeFirst();
    },

    categories: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      return ctx.db.selectFrom("categories").selectAll().orderBy("name", "asc").execute();
    },
  },

  Mutation: {
    register: async (
      _: unknown,
      { name, email, password }: { name: string; email: string; password: string },
      ctx: GraphQLContext,
    ) => {
      const password_hash = `hash_${password}`;
      const user = await ctx.db
        .insertInto("users")
        .values({
          name,
          email,
          password_hash,
          role: "USER",
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      const token = await signJwt({ userId: user.id, email: user.email, role: user.role });
      return { token, user };
    },

    login: async (
      _: unknown,
      { email, password }: { email: string; password: string },
      ctx: GraphQLContext,
    ) => {
      const user = await ctx.db.selectFrom("users").selectAll().where("email", "=", email).executeTakeFirst();
      if (!user || user.password_hash !== `hash_${password}`) {
        throw new Error("Invalid email or password.");
      }

      const token = await signJwt({ userId: user.id, email: user.email, role: user.role });
      return { token, user };
    },

    createPost: async (
      _: unknown,
      { title, content, categoryId, published = false }: { title: string; content: string; categoryId?: number; published?: boolean },
      ctx: GraphQLContext,
    ) => {
      const user = ctx.requireAuth();
      return ctx.db
        .insertInto("posts")
        .values({
          title,
          content,
          published,
          author_id: user.userId,
          category_id: categoryId || null,
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    },

    publishPost: async (
      _: unknown,
      { id, published }: { id: number; published: boolean },
      ctx: GraphQLContext,
    ) => {
      ctx.requireAuth();
      return ctx.db
        .updateTable("posts")
        .set({ published })
        .where("id", "=", id)
        .returningAll()
        .executeTakeFirstOrThrow();
    },

    deletePost: async (_: unknown, { id }: { id: number }, ctx: GraphQLContext) => {
      ctx.requireAuth();
      const res = await ctx.db.deleteFrom("posts").where("id", "=", id).executeTakeFirst();
      return Number(res.numDeletedRows || 0) > 0;
    },
  },

  Post: {
    createdAt: (post: Post) => post.created_at ? new Date(post.created_at).toISOString() : new Date().toISOString(),
    author: async (post: Post, _: unknown, ctx: GraphQLContext) => {
      const author = await ctx.loaders.userLoader.load(post.author_id);
      if (!author) {
        throw new Error(`Author not found for post ${post.id}`);
      }
      return author;
    },
    category: async (post: Post, _: unknown, ctx: GraphQLContext) => {
      if (!post.category_id)
        return null;
      return ctx.db.selectFrom("categories").selectAll().where("id", "=", post.category_id).executeTakeFirst();
    },
  },

  User: {
    createdAt: (user: User) => user.created_at ? new Date(user.created_at).toISOString() : new Date().toISOString(),
    posts: async (user: User, _: unknown, ctx: GraphQLContext) => {
      return ctx.db.selectFrom("posts").selectAll().where("author_id", "=", user.id).execute();
    },
  },

  Category: {
    posts: async (cat: Category, _: unknown, ctx: GraphQLContext) => {
      return ctx.db.selectFrom("posts").selectAll().where("category_id", "=", cat.id).execute();
    },
  },
};

export const schema = createSchema({
  typeDefs,
  resolvers,
});
