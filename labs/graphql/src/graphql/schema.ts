import { createSchema } from "graphql-yoga";
import { authResolvers } from "./modules/auth/auth.resolvers.js";
import { authTypeDefs } from "./modules/auth/auth.types.js";
import { categoryResolvers } from "./modules/category/category.resolvers.js";
import { categoryTypeDefs } from "./modules/category/category.types.js";
import { postResolvers } from "./modules/post/post.resolvers.js";
import { postTypeDefs } from "./modules/post/post.types.js";
import { userResolvers } from "./modules/user/user.resolvers.js";
import { userTypeDefs } from "./modules/user/user.types.js";

const rootTypeDefs = /* GraphQL */ `
  type Query {
    _empty: String
  }

  type Mutation {
    _empty: String
  }
`;

export const schema = createSchema({
  typeDefs: [
    rootTypeDefs,
    authTypeDefs,
    userTypeDefs,
    postTypeDefs,
    categoryTypeDefs,
  ],
  resolvers: [
    authResolvers,
    userResolvers,
    postResolvers,
    categoryResolvers,
  ],
});
