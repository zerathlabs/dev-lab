import { pgDb } from "@dev-lab/db";

export const postService = {
  async findMany(options: { limit?: number; offset?: number; publishedOnly?: boolean } = {}) {
    const { limit = 20, offset = 0, publishedOnly = false } = options;
    let query = pgDb
      .selectFrom("posts")
      .selectAll()
      .orderBy("id", "desc")
      .limit(limit)
      .offset(offset);

    if (publishedOnly) {
      query = query.where("published", "=", true);
    }

    return query.execute();
  },

  async findById(id: number) {
    return pgDb
      .selectFrom("posts")
      .selectAll()
      .where("id", "=", id)
      .executeTakeFirst();
  },

  async create(data: {
    title: string;
    content: string;
    authorId: number;
    categoryId?: number;
    published?: boolean;
  }) {
    return pgDb
      .insertInto("posts")
      .values({
        title: data.title,
        content: data.content,
        published: data.published ?? false,
        author_id: data.authorId,
        category_id: data.categoryId || null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  },

  async setPublishStatus(id: number, published: boolean) {
    return pgDb
      .updateTable("posts")
      .set({ published })
      .where("id", "=", id)
      .returningAll()
      .executeTakeFirstOrThrow();
  },

  async delete(id: number) {
    const res = await pgDb
      .deleteFrom("posts")
      .where("id", "=", id)
      .executeTakeFirst();

    return Number(res.numDeletedRows || 0) > 0;
  },

  async findPostCategory(categoryId: number) {
    return pgDb
      .selectFrom("categories")
      .selectAll()
      .where("id", "=", categoryId)
      .executeTakeFirst();
  },
};
