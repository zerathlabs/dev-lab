export const categoryTypeDefs = /* GraphQL */ `
  type Category {
    id: Int!
    name: String!
    slug: String!
    posts: [Post!]!
  }

  extend type Query {
    categories: [Category!]!
  }
`;
