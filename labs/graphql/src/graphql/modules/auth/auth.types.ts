export const authTypeDefs = /* GraphQL */ `
  type AuthPayload {
    token: String!
    user: User!
  }

  extend type Mutation {
    register(name: String!, email: String!, password: String!): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
  }
`;
