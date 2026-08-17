export const userTypeDefs = /* GraphQL */ `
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

  extend type Query {
    me: User
    users: [User!]!
    user(id: Int!): User
  }
`;
