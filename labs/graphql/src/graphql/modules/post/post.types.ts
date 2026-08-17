export const postTypeDefs = /* GraphQL */ `
  type Post {
    id: Int!
    title: String!
    content: String!
    published: Boolean!
    createdAt: String!
    author: User!
    category: Category
  }

  extend type Query {
    posts(limit: Int, offset: Int, publishedOnly: Boolean): [Post!]!
    post(id: Int!): Post
  }

  extend type Mutation {
    createPost(title: String!, content: String!, categoryId: Int, published: Boolean): Post!
    publishPost(id: Int!, published: Boolean!): Post!
    deletePost(id: Int!): Boolean!
  }
`;
