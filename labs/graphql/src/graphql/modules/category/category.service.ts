import { pgDb } from "@dev-lab/db";

export const categoryService = {
  async findAll() {
    return pgDb
      .selectFrom("categories")
      .selectAll()
      .orderBy("name", "asc")
      .execute();
  },

  async findCategoryPosts(categoryId: number) {
    return pgDb
      .selectFrom("posts")
      .selectAll()
      .where("category_id", "=", categoryId)
      .execute();
  },
};
