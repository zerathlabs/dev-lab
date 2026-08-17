import { pgDb } from "@dev-lab/db";

export const userService = {
  async findById(id: number) {
    return pgDb
      .selectFrom("users")
      .selectAll()
      .where("id", "=", id)
      .executeTakeFirst();
  },

  async findMany() {
    return pgDb
      .selectFrom("users")
      .selectAll()
      .orderBy("id", "asc")
      .execute();
  },

  async findUserPosts(userId: number) {
    return pgDb
      .selectFrom("posts")
      .selectAll()
      .where("author_id", "=", userId)
      .execute();
  },
};
